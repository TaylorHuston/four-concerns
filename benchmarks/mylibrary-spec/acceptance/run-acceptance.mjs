#!/usr/bin/env node
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, realpathSync, rmSync } from 'node:fs'
import net from 'node:net'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const configPath = join(here, 'playwright.config.mjs')
const mockServerPath = join(here, 'mock-isbn-server.mjs')

function parseArgs(argv) {
  let appDir
  let grep
  let build = false
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--app') {
      appDir = argv[++i]
    } else if (arg === '--grep') {
      grep = argv[++i]
    } else if (arg === '--build') {
      build = true
    } else {
      throw new Error(`Unknown argument: ${arg}`)
    }
  }
  if (!appDir) {
    throw new Error('Usage: node run-acceptance.mjs --app <implementation-dir> [--grep <tag>] [--build]')
  }
  return { appDir: resolve(appDir), grep, build }
}

function getFreePort() {
  return new Promise((resolvePort, reject) => {
    const server = net.createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolvePort(port))
    })
  })
}

async function waitForHealth(url, timeoutMs = 15_000) {
  const deadline = Date.now() + timeoutMs
  let lastError = 'no response'
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/health`)
      if (res.status === 200) return
      lastError = `HTTP ${res.status}`
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(`Timed out waiting for ${url}/health (${lastError})`)
}

function resolveGlobalNodeModules() {
  try {
    const pwBin = execFileSync('which', ['playwright'], { encoding: 'utf8' }).trim()
    if (pwBin) {
      // .../node_modules/@playwright/test/cli.js -> .../node_modules
      const candidate = resolve(dirname(realpathSync(pwBin)), '../..')
      if (existsSync(join(candidate, '@playwright/test'))) return candidate
    }
  } catch {
    // Fall through to npm root -g
  }
  try {
    return execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
}

function runSync(command, args, options) {
  execFileSync(command, args, { stdio: 'inherit', ...options })
}

async function main() {
  const { appDir, grep, build } = parseArgs(process.argv.slice(2))
  if (!existsSync(join(appDir, 'package.json'))) {
    throw new Error(`No package.json found in ${appDir}`)
  }

  const scratchDir = mkdtempSync(join(tmpdir(), 'mylibrary-acceptance-db-'))
  const dbPath = join(scratchDir, 'acceptance.sqlite')
  const appEnv = {
    ...process.env,
    DATABASE_URL: `file:${dbPath}`,
    NODE_ENV: 'test',
  }

  let serverProcess
  let mockProcess
  try {
    const mockPort = await getFreePort()
    const mockUrl = `http://127.0.0.1:${mockPort}`
    mockProcess = spawn(process.execPath, [mockServerPath], {
      cwd: here,
      env: {
        ...process.env,
        HOST: '127.0.0.1',
        PORT: String(mockPort),
        MOCK_TIMEOUT_MS: process.env.MOCK_TIMEOUT_MS || '4000',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    await waitForHealth(mockUrl, 5_000)

    const envWithMock = {
      ...appEnv,
      ISBN_API_BASE_URL: mockUrl,
    }

    if (build || !existsSync(join(appDir, 'dist/server/index.js')) || !existsSync(join(appDir, 'dist/client/index.html'))) {
      runSync('npm', ['run', 'build'], { cwd: appDir, env: envWithMock })
    }
    runSync('npm', ['run', 'db:reset'], { cwd: appDir, env: envWithMock })

    const port = await getFreePort()
    const appUrl = `http://127.0.0.1:${port}`
    serverProcess = spawn('npm', ['start'], {
      cwd: appDir,
      env: { ...envWithMock, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    let serverLogs = ''
    serverProcess.stdout.on('data', (chunk) => {
      serverLogs += chunk.toString()
    })
    serverProcess.stderr.on('data', (chunk) => {
      serverLogs += chunk.toString()
    })

    try {
      await waitForHealth(appUrl)
    } catch (error) {
      console.error(serverLogs)
      throw error
    }

    const pwArgs = ['test', '-c', configPath]
    if (grep) pwArgs.push('--grep', grep)

    const globalModules = resolveGlobalNodeModules()
    const nodePath = [process.env.NODE_PATH, globalModules].filter(Boolean).join(delimiter)
    const result = spawn('playwright', pwArgs, {
      cwd: here,
      env: {
        ...process.env,
        APP_URL: appUrl,
        MOCK_ISBN_URL: mockUrl,
        ...(nodePath ? { NODE_PATH: nodePath } : {}),
      },
      stdio: 'inherit',
    })

    const exitCode = await new Promise((resolveCode) => {
      result.on('exit', (code) => resolveCode(code ?? 1))
    })
    process.exitCode = exitCode
  } finally {
    for (const proc of [serverProcess, mockProcess]) {
      if (proc && !proc.killed) {
        proc.kill('SIGTERM')
        await new Promise((resolveStop) => {
          const timer = setTimeout(() => {
            proc.kill('SIGKILL')
            resolveStop()
          }, 3000)
          proc.once('exit', () => {
            clearTimeout(timer)
            resolveStop()
          })
        })
      }
    }
    rmSync(scratchDir, { recursive: true, force: true })
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
