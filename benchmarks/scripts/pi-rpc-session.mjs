#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'

function printHelp() {
  console.log(`Usage:
  node benchmarks/scripts/pi-rpc-session.mjs --cwd <repo> (--prompt <text> | --prompt-file <file>) [options]

Options:
  --cwd <dir>           Working directory for the Pi session (default: cwd)
  --prompt <text>       Prompt text to send
  --prompt-file <path>  Read prompt text from a file (can be combined with --prompt prefix)
  --session <path|id>   Resume an existing Pi session in the same conversation
  --name <label>        Session display name (for new sessions)
  --provider <name>     Model provider (default: openai)
  --model <id>          Model ID (default: gpt-6.2-sol)
  --thinking <level>    Thinking level (default: medium)
  --pi-bin <path>       Path to pi executable (default: /Users/taylor/.local/bin/pi)
  --out <file>          Write full structured JSON result to file
  -h, --help            Show this help message
`)
}

function parseArgs(argv) {
  const opts = {
    cwd: process.cwd(),
    prompt: null,
    promptFile: null,
    session: null,
    name: null,
    provider: 'openai',
    model: 'gpt-6.2-sol',
    thinking: 'medium',
    piBin: process.env.PI_BIN || '/Users/taylor/.local/bin/pi',
    out: null,
    help: false,
  }

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '-h' || a === '--help') opts.help = true
    else if (a === '--cwd') opts.cwd = resolve(argv[++i])
    else if (a === '--prompt') opts.prompt = argv[++i]
    else if (a === '--prompt-file') opts.promptFile = resolve(argv[++i])
    else if (a === '--session') opts.session = argv[++i]
    else if (a === '--name') opts.name = argv[++i]
    else if (a === '--provider') opts.provider = argv[++i]
    else if (a === '--model') opts.model = argv[++i]
    else if (a === '--thinking') opts.thinking = argv[++i]
    else if (a === '--pi-bin') opts.piBin = argv[++i]
    else if (a === '--out') opts.out = resolve(argv[++i])
    else throw new Error(`Unknown option: ${a}`)
  }
  return opts
}

const opts = parseArgs(process.argv.slice(2))
if (opts.help) {
  printHelp()
  process.exit(0)
}

let message = ''
if (opts.prompt && opts.promptFile) {
  message = `${opts.prompt}\n\n${readFileSync(opts.promptFile, 'utf8')}`
} else if (opts.promptFile) {
  message = readFileSync(opts.promptFile, 'utf8')
} else if (opts.prompt) {
  message = opts.prompt
} else {
  throw new Error('Provide --prompt or --prompt-file (use --help for usage)')
}

const piArgs = ['--mode', 'rpc']
if (opts.session) {
  piArgs.push('--session', opts.session)
} else {
  if (opts.provider) piArgs.push('--provider', opts.provider)
  if (opts.model) piArgs.push('--model', opts.model)
  if (opts.thinking) piArgs.push('--thinking', opts.thinking)
  if (opts.name) piArgs.push('--name', opts.name)
}

const startedAt = Date.now()
const child = spawn(opts.piBin, piArgs, {
  cwd: opts.cwd,
  stdio: ['pipe', 'pipe', 'pipe'],
})

let stderr = ''
child.stderr.on('data', (chunk) => {
  stderr += chunk.toString()
})

let finalAssistantText = ''
let statsResult = null
let agentDone = false
let statsRequested = false
const toolCalls = []

function send(obj) {
  child.stdin.write(JSON.stringify(obj) + '\n')
}

const rl = createInterface({ input: child.stdout })
rl.on('line', (line) => {
  if (!line.trim()) return
  let ev
  try {
    ev = JSON.parse(line)
  } catch {
    return
  }

  if (ev.type === 'response') {
    if (ev.id === 'stats-1') {
      statsResult = ev.data ?? ev
      child.kill('SIGTERM')
    } else if (ev.id === 'prompt-1' && ev.success === false) {
      console.error('RPC prompt failed:', JSON.stringify(ev))
      child.kill('SIGTERM')
      process.exitCode = 1
    }
    return
  }

  if (ev.type === 'message_end' && ev.message?.role === 'assistant' && Array.isArray(ev.message.content)) {
    for (const c of ev.message.content) {
      if (c.type === 'toolCall' || c.type === 'tool_use') {
        toolCalls.push(c.name)
      }
    }
    const text = ev.message.content
      .filter((c) => c.type === 'text')
      .map((c) => c.text)
      .join('\n')
      .trim()
    if (text) finalAssistantText = text
  }

  if (ev.type === 'agent_end' && !statsRequested) {
    agentDone = true
    statsRequested = true
    send({ id: 'stats-1', type: 'get_session_stats' })
  }
})

send({ id: 'prompt-1', type: 'prompt', message })

child.on('exit', (code) => {
  if (!agentDone && code !== 0) {
    console.error('pi exited before agent_end. code=', code, 'stderr=', stderr)
    process.exit(code || 1)
  }
  const elapsedMs = Date.now() - startedAt
  const result = {
    cwd: opts.cwd,
    sessionFile: statsResult?.sessionFile ?? null,
    sessionId: statsResult?.sessionId ?? null,
    elapsedMs,
    toolCalls,
    stats: statsResult,
    finalText: finalAssistantText,
  }
  if (opts.out) {
    writeFileSync(opts.out, JSON.stringify(result, null, 2) + '\n', 'utf8')
  }
  const cost = typeof statsResult?.cost === 'number' ? `$${statsResult.cost.toFixed(3)}` : 'n/a'
  const turns = statsResult?.assistantMessages ?? 'n/a'
  console.log(
    `[pi-rpc] session=${result.sessionId ?? 'n/a'} | turns=${turns} | calls=${toolCalls.length} | cost=${cost} | elapsed=${(elapsedMs / 1000).toFixed(1)}s`,
  )
  if (result.sessionFile) console.log(`[pi-rpc] sessionFile=${result.sessionFile}`)
  console.log('\n' + finalAssistantText)
})
