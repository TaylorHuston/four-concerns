import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

function detectExecutablePath() {
  if (process.env.CHROMIUM_EXECUTABLE) return process.env.CHROMIUM_EXECUTABLE
  const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  if (process.platform === 'darwin' && existsSync(macChrome)) return macChrome
  return undefined
}

const executablePath = detectExecutablePath()

export default {
  testDir: './tests',
  outputDir: join(tmpdir(), 'mylibrary-acceptance-results'),
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 20_000,
  expect: {
    timeout: 5_000,
  },
  reporter: [['list']],
  use: {
    baseURL: process.env.APP_URL || 'http://127.0.0.1:3000',
    headless: true,
    launchOptions: executablePath ? { executablePath } : {},
    actionTimeout: 5_000,
    navigationTimeout: 10_000,
  },
}
