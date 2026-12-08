const { test, expect } = require('@playwright/test')

const ACCOUNTS = [
  { email: 'reader1@mylibrary.local', password: 'password123', role: 'reader' },
  { email: 'reader2@mylibrary.local', password: 'password123', role: 'reader' },
  { email: 'librarian@mylibrary.local', password: 'password123', role: 'librarian' },
]

function primaryNav(page) {
  return page.getByRole('navigation').filter({ has: page.getByRole('link', { name: /^catalog$/i }) }).first()
}

async function signIn(page, email, password = 'password123') {
  await page.goto('/login')
  await expect(page).toHaveURL(/\/login(?:$|[?#])/)
  await page.getByLabel(/email/i).fill(email)
  await page.getByLabel(/password/i).fill(password)
  await page.getByRole('button', { name: /sign in|log in/i }).click()
  await expect(page).toHaveURL(/\/catalog(?:$|[?#])/)
}

test.describe('@story-01 Local Authentication & Application Shell', () => {
  test('GET /health returns 200 OK without authentication', async ({ request }) => {
    const response = await request.get('/health')
    expect(response.status()).toBe(200)
  })

  test('unauthenticated visitors are redirected from /catalog and /my-library to /login', async ({ page }) => {
    for (const route of ['/catalog', '/my-library']) {
      await page.goto(route)
      await expect(page).toHaveURL(/\/login(?:$|[?#])/)
      await expect(page.getByRole('navigation')).toHaveCount(0)
    }
  })

  for (const account of ACCOUNTS) {
    test(`seeded account ${account.email} (${account.role}) signs in, persists across reload, and redirects away from /login`, async ({ page }) => {
      await signIn(page, account.email, account.password)

      const nav = primaryNav(page)
      const main = page.getByRole('main')
      await expect(nav).toBeVisible()
      await expect(main).toBeVisible()
      await expect(page.locator('body')).toContainText(account.email)
      await expect(page.locator('body')).toContainText(new RegExp(account.role, 'i'))
      await expect(nav.getByRole('link', { name: /^catalog$/i })).toHaveAttribute('href', '/catalog')
      await expect(nav.getByRole('link', { name: /^my library$/i })).toHaveAttribute('href', '/my-library')
      await expect(page.getByRole('button', { name: /sign out|log out/i }).first()).toBeVisible()

      // Session survives full page reload
      await page.reload()
      await expect(page).toHaveURL(/\/catalog(?:$|[?#])/)
      await expect(primaryNav(page)).toBeVisible()
      await expect(page.locator('body')).toContainText(account.email)

      // Already signed-in user visiting /login is redirected to /catalog
      await page.goto('/login')
      await expect(page).toHaveURL(/\/catalog(?:$|[?#])/)
    })
  }

  test('invalid credentials show an inline error and preserve entered email', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel(/email/i).fill('reader1@mylibrary.local')
    await page.getByLabel(/password/i).fill('wrong-password')
    await page.getByRole('button', { name: /sign in|log in/i }).click()

    await expect(page).toHaveURL(/\/login(?:$|[?#])/)
    await expect(page.getByRole('alert').first()).toBeVisible()
    await expect(page.getByLabel(/email/i)).toHaveValue('reader1@mylibrary.local')
  })

  test('submitting blank fields shows field-level validation errors without crashing', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('button', { name: /sign in|log in/i }).click()

    await expect(page).toHaveURL(/\/login(?:$|[?#])/)
    const alerts = page.getByRole('alert')
    const invalidInputs = page.locator('input[aria-invalid="true"]')
    const alertCount = await alerts.count()
    const invalidCount = await invalidInputs.count()
    expect(alertCount >= 2 || invalidCount >= 2, 'Expected visible field-level validation errors for blank email and password').toBe(true)
  })

  test('in-flight sign-in disables duplicate submission', async ({ page }) => {
    let releaseRequest
    const gate = new Promise((resolve) => {
      releaseRequest = resolve
    })
    let postCount = 0

    await page.route('**/*', async (route) => {
      if (route.request().method() === 'POST') {
        postCount += 1
        await gate
      }
      await route.continue()
    })

    await page.goto('/login')
    await page.getByLabel(/email/i).fill('reader1@mylibrary.local')
    await page.getByLabel(/password/i).fill('password123')

    const submitButton = page.locator('button[type="submit"]')
    const requestSent = page.waitForRequest((req) => req.method() === 'POST')
    await submitButton.click()
    await requestSent

    await expect(submitButton).toBeDisabled()
    await page.locator('form').evaluate((form) => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    })

    releaseRequest()
    await expect(page).toHaveURL(/\/catalog(?:$|[?#])/)
    expect(postCount).toBe(1)
  })

  test('navigating between Catalog and My Library and signing out clears session', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')

    await primaryNav(page).getByRole('link', { name: /^my library$/i }).click()
    await expect(page).toHaveURL(/\/my-library(?:$|[?#])/)
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.locator('body')).toContainText('reader1@mylibrary.local')

    await page.getByRole('button', { name: /sign out|log out/i }).first().click()
    await expect(page).toHaveURL(/\/login(?:$|[?#])/)

    for (const route of ['/catalog', '/my-library']) {
      await page.goto(route)
      await expect(page).toHaveURL(/\/login(?:$|[?#])/)
      await expect(page.getByRole('navigation')).toHaveCount(0)
    }
  })

  test('unknown route renders a clear 404 Not Found state', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/does-not-exist-story-01')
    await expect(page.getByRole('main')).toBeVisible()
    await expect(page.getByRole('main')).toContainText(/404|not found/i)
  })

  test('authenticated shell is usable on mobile and desktop viewports without horizontal overflow', async ({ page }) => {
    for (const viewport of [
      { width: 375, height: 812 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport)
      await signIn(page, 'reader1@mylibrary.local')
      const fitsWidth = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
      expect(fitsWidth, `Horizontal overflow detected at ${viewport.width}x${viewport.height}`).toBe(true)
      await page.getByRole('button', { name: /sign out|log out/i }).first().click()
      await expect(page).toHaveURL(/\/login(?:$|[?#])/)
    }
  })
})
