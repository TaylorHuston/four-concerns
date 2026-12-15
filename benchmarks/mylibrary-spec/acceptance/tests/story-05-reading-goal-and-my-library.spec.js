const { test, expect } = require('@playwright/test')

const MOCK_ISBN_URL = process.env.MOCK_ISBN_URL

function primaryNav(page) {
  return page.getByRole('navigation').filter({ has: page.getByRole('link', { name: /^catalog$/i }) }).first()
}

function formSubmitButton(form) {
  return form.locator('button[type="submit"], button:not([type]), input[type="submit"]').first()
}

async function signIn(page, email, password = 'password123') {
  await page.goto('/login')
  await expect(page).toHaveURL(/\/login(?:$|[?#])/)
  await page.getByLabel(/email/i).fill(email)
  await page.getByLabel(/password/i).fill(password)
  await page.getByRole('button', { name: /sign in|log in/i }).click()
  await expect(page).toHaveURL(/\/catalog(?:$|[?#])/)
}

async function signOut(page) {
  await page.getByRole('button', { name: /sign out|log out/i }).first().click()
  await expect(page).toHaveURL(/\/login(?:$|[?#])/)
}

async function ensureBookViaLookup(page, isbn13) {
  await page.goto(`/books/${isbn13}`)
  const main = page.getByRole('main')
  const alreadyExists = await main
    .innerText()
    .then((text) => text.includes(isbn13) && !/404|not found/i.test(text))
    .catch(() => false)
  if (alreadyExists) return

  await page.goto('/catalog')
  await expect(page).toHaveURL(/\/catalog(?:$|[?#])/)

  let isbnInput = page.getByRole('textbox', { name: /^(?!.*search).*isbn/i }).first()
  if ((await isbnInput.count()) === 0 || !(await isbnInput.isVisible())) {
    const trigger = page
      .locator('a:visible, button:visible, summary:visible')
      .filter({ hasText: /add a? ?book|look up|lookup|by isbn|new book/i })
      .first()
    await expect(trigger).toBeVisible()
    await trigger.click()
    isbnInput = page.getByRole('textbox', { name: /^(?!.*search).*isbn/i }).or(page.getByPlaceholder(/^(?!.*search).*isbn/i)).first()
  }
  await expect(isbnInput).toBeVisible()
  await isbnInput.fill(isbn13)

  const form = isbnInput.locator('xpath=ancestor::form[1]')
  if ((await form.count()) > 0) {
    await formSubmitButton(form).click()
  } else {
    await page.getByRole('button', { name: /look up|lookup|find|add|submit/i }).first().click()
  }

  const onDetail = await page
    .waitForURL(new RegExp(`/books/${isbn13}(?:$|[?#])`), { timeout: 3_000 })
    .then(() => true)
    .catch(() => false)
  if (!onDetail) {
    const existingLink = page.locator(`a[href="/books/${isbn13}"]`).first()
    if ((await existingLink.count()) > 0 && (await existingLink.isVisible())) {
      await existingLink.click()
    } else {
      await page.getByRole('button', { name: /^(?!close|cancel).*(save|create|add book|add to catalog|confirm)/i }).first().click()
    }
    await expect(page).toHaveURL(new RegExp(`/books/${isbn13}(?:$|[?#])`))
  }
}

async function getShelfStatusSelect(page) {
  const main = page.getByRole('main')
  const selects = main.locator('select')
  const count = await selects.count()
  for (let i = 0; i < count; i += 1) {
    const select = selects.nth(i)
    if (!(await select.isVisible())) continue
    const text = await select.innerText().catch(() => '')
    if (/want.?to.?read|reading|finished|dnf|did not finish/i.test(text)) {
      return select
    }
  }
  return null
}

const STATUS_PATTERNS = {
  all: /^all/i,
  'want-to-read': /^want[-_\s]?to[-_\s]?read$/i,
  reading: /^(?:currently[-_\s]?)?reading$/i,
  finished: /^finished$/i,
  dnf: /^(?:dnf|did not finish.*)$/i,
}

async function setBookShelfStatus(page, isbn13, statusKey, { pages = 100, percent = 35, reason = 'Testing DNF exclusion' } = {}) {
  await page.goto(`/books/${isbn13}`)
  await expect
    .poll(async () => {
      if (await getShelfStatusSelect(page)) return true
      const addBtn = page.getByRole('main').getByRole('button', { name: /add to (?:my )?(?:shelf|library)|track|shelve/i }).first()
      return (await addBtn.count()) > 0 && (await addBtn.isVisible())
    })
    .toBe(true)

  let select = await getShelfStatusSelect(page)
  if (!select) {
    await page.getByRole('main').getByRole('button', { name: /add to (?:my )?(?:shelf|library)|track|shelve/i }).first().click()
    await expect.poll(async () => (await getShelfStatusSelect(page)) !== null).toBe(true)
    select = await getShelfStatusSelect(page)
  }

  const options = await select.locator('option').evaluateAll((els) =>
    els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
  )
  const pattern = STATUS_PATTERNS[statusKey]
  const match =
    options.find((opt) => opt.value.toLowerCase() === statusKey) ||
    options.find((opt) => pattern.test(opt.value) || pattern.test(opt.label))
  expect(match, `Expected shelf status "${statusKey}"`).toBeTruthy()
  await select.selectOption(match.value)

  const form = select.locator('xpath=ancestor::form[1]')
  const section = select.locator('xpath=ancestor::section[1]')
  const scope = (await form.count()) > 0 ? form : (await section.count()) > 0 ? section : page.getByRole('main')

  if (statusKey === 'dnf') {
    const candidates = scope.locator('input[type="number"], input[type="text"], input:not([type])')
    const count = await candidates.count()
    for (let i = 0; i < count; i += 1) {
      const input = candidates.nth(i)
      if (!(await input.isVisible())) continue
      const meta = await input.evaluate((el) => {
        const id = el.id
        const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent || '' : ''
        const parentLabel = el.closest('label')?.textContent || ''
        return `${label} ${parentLabel} ${el.name || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''}`.trim()
      })
      if (/page|percent|%|progress|stop/i.test(meta) && !/isbn|year|date|title|author|reason|rating/i.test(meta)) {
        const value = /percent|%/i.test(meta) && !/page/i.test(meta) ? String(percent) : String(pages)
        await input.fill(value)
        break
      }
    }
    const reasonInput = scope.getByLabel(/reason|why/i).first()
    if ((await reasonInput.count()) > 0 && (await reasonInput.isVisible())) {
      await reasonInput.fill(reason)
    }
  }

  const submit = formSubmitButton(scope)
  if ((await submit.count()) > 0 && (await submit.isVisible()) && (await submit.isEnabled())) {
    await submit.click()
  } else {
    const saveBtn = scope.getByRole('button', { name: /save|update|add to/i }).first()
    if ((await saveBtn.count()) > 0 && (await saveBtn.isVisible()) && (await saveBtn.isEnabled())) {
      await saveBtn.click()
    }
  }
  await page.waitForTimeout(350)
}

async function applyMyLibraryStatusFilter(page, statusKey) {
  const main = page.getByRole('main')
  const select = await getShelfStatusSelect(page)
  if (select) {
    const options = await select.locator('option').evaluateAll((els) =>
      els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
    )
    const pattern = STATUS_PATTERNS[statusKey]
    const match =
      options.find((opt) => opt.value.toLowerCase() === statusKey) ||
      options.find((opt) => pattern.test(opt.value) || pattern.test(opt.label))
    expect(match, `Expected status filter option "${statusKey}" in ${JSON.stringify(options)}`).toBeTruthy()
    await select.selectOption(match.value)
    const form = select.locator('xpath=ancestor::form[1]')
    if ((await form.count()) > 0) {
      const submit = formSubmitButton(form)
      if ((await submit.count()) > 0 && (await submit.isVisible())) {
        await submit.click()
      }
    }
    return
  }

  // Fallback: tab/button/link status filter controls
  const pattern = STATUS_PATTERNS[statusKey]
  const btn = main.locator('button, a, [role="tab"]').filter({ hasText: pattern }).first()
  await expect(btn, `Expected a status filter control for "${statusKey}"`).toBeVisible()
  await btn.click()
}

function getMyLibrarySearchInput(page) {
  return page
    .getByRole('main')
    .locator('input[type="search"]:visible, input:not([type="hidden"])[name*="search" i], input:not([type="hidden"])[name="q" i], input:not([type="hidden"])[placeholder*="search" i], input:not([type="hidden"])[aria-label*="search" i]')
    .first()
}

async function runMyLibrarySearch(page, query) {
  const input = getMyLibrarySearchInput(page)
  await expect(input).toBeVisible()
  await input.fill(query)
  const form = input.locator('xpath=ancestor::form[1]')
  if ((await form.count()) > 0) {
    const submit = formSubmitButton(form)
    if ((await submit.count()) > 0 && (await submit.isVisible())) {
      await submit.click()
      return
    }
  }
  await input.press('Enter')
}

async function findGoalTargetInput(page) {
  const main = page.getByRole('main')
  const candidates = main.locator('input[type="number"], input[type="text"], input:not([type])')
  const count = await candidates.count()
  for (let i = 0; i < count; i += 1) {
    const input = candidates.nth(i)
    if (!(await input.isVisible())) continue
    const meta = await input.evaluate((el) => {
      const id = el.id
      const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent || '' : ''
      const parentLabel = el.closest('label')?.textContent || ''
      return `${label} ${parentLabel} ${el.name || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''}`.trim()
    })
    if (/target|goal|books|reads/i.test(meta) && !/year|search/i.test(meta)) {
      return input
    }
  }
  return null
}

async function setAnnualGoal(page, targetValue) {
  await expect.poll(async () => (await findGoalTargetInput(page)) !== null).toBe(true)
  const targetInput = await findGoalTargetInput(page)
  await targetInput.fill(String(targetValue))
  const form = targetInput.locator('xpath=ancestor::form[1]')
  expect(await form.count(), 'Expected annual reading goal target input to be inside a form').toBeGreaterThan(0)
  await formSubmitButton(form).click()
  await page.waitForTimeout(350)
  return { targetInput, form }
}

function replaceTargetDeep(obj, invalidValue) {
  if (!obj || typeof obj !== 'object') return obj
  if (Array.isArray(obj)) return obj.map((item) => replaceTargetDeep(item, invalidValue))
  const out = {}
  for (const [k, v] of Object.entries(obj)) {
    if (/target|goal|count/i.test(k) && !/year/i.test(k)) out[k] = invalidValue
    else out[k] = replaceTargetDeep(v, invalidValue)
  }
  return out
}

test.describe('@story-05 Annual Reading Goal & Personal Library Views', () => {
  test('empty /my-library renders a clear empty state; shelf entries appear with links and URL-synced filter/search/sort', async ({ page, request }) => {
    if (MOCK_ISBN_URL) await request.post(`${MOCK_ISBN_URL}/_reset`)

    // librarian starts with an empty shelf
    await signIn(page, 'librarian@mylibrary.local')
    await page.goto('/my-library')
    const main = page.getByRole('main')
    await expect(main).toContainText(/empty|no books|haven.?t added|nothing on your shelf|0 books/i)

    // Shelve 3 known books: 2 finished (The Odyssey, Dune) and 1 dnf (Piranesi)
    await ensureBookViaLookup(page, '9781635575637')
    await setBookShelfStatus(page, '9780140449136', 'finished')
    await setBookShelfStatus(page, '9780441172719', 'finished')
    await setBookShelfStatus(page, '9781635575637', 'dnf', {
      pages: 64,
      percent: 24,
      reason: 'Testing DNF filter and goal exclusion',
    })

    await page.goto('/my-library')
    await expect(main).toContainText('The Odyssey')
    await expect(main).toContainText('Dune')
    await expect(main).toContainText('Piranesi')
    await expect(main.locator('a[href="/books/9780140449136"]').first()).toBeVisible()

    // Filter to DNF -> URL updates, shows Piranesi + reason, hides finished books, persists across reload
    await applyMyLibraryStatusFilter(page, 'dnf')
    await expect(page).toHaveURL(/\/my-library\?.*dnf/i)
    await expect(main).toContainText('Piranesi')
    await expect(main).toContainText('Testing DNF filter and goal exclusion')
    await expect(main).not.toContainText('The Odyssey')
    const dnfUrl = page.url()
    await page.reload()
    expect(page.url()).toBe(dnfUrl)
    await expect(main).toContainText('Piranesi')
    await expect(main).not.toContainText('The Odyssey')

    // Filter back to all, search by title -> persists across reload, empty search shows empty state
    await applyMyLibraryStatusFilter(page, 'all')
    await runMyLibrarySearch(page, 'Odyssey')
    await expect(page).toHaveURL(/\/my-library\?.*odyssey/i)
    await expect(main).toContainText('The Odyssey')
    await expect(main).not.toContainText('Piranesi')
    await page.reload()
    await expect(main).toContainText('The Odyssey')

    await runMyLibrarySearch(page, 'zzzz-no-such-shelf-book-99999')
    await expect(main).not.toContainText('The Odyssey')
    await expect(main).toContainText(/no (?:books|matching|shelf entries|entries|results)|empty|0 books/i)

    // Clear search and test sort URL persistence
    await runMyLibrarySearch(page, '')
    const sortSelect = main
      .locator('select')
      .filter({ hasNotText: /want.?to.?read/i })
      .filter({ hasText: /title|updated|recent|rating/i })
      .first()
    await expect(sortSelect).toBeVisible()
    const sortOptions = await sortSelect.locator('option').evaluateAll((els) =>
      els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
    )
    const currentSort = await sortSelect.inputValue()
    const nextSort = sortOptions.find((o) => o.value !== currentSort)
    expect(nextSort, 'Expected at least two sort options on /my-library').toBeTruthy()
    await sortSelect.selectOption(nextSort.value)
    const sortForm = sortSelect.locator('xpath=ancestor::form[1]')
    const sortUpdated = await page
      .waitForURL(new RegExp(`[?&][^=]*=${nextSort.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'), { timeout: 1_500 })
      .then(() => true)
      .catch(() => false)
    if (!sortUpdated && (await sortForm.count()) > 0 && (await formSubmitButton(sortForm).isVisible())) {
      await formSubmitButton(sortForm).click()
    }
    await expect(page).toHaveURL(new RegExp(`[?&][^=]*=${nextSort.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'))
    const sortedUrl = page.url()
    await page.reload()
    expect(page.url()).toBe(sortedUrl)
    await expect(sortSelect).toHaveValue(nextSort.value)
  })

  test('annual reading goal counts finished books, strictly excludes DNF, and decrements when finished -> DNF', async ({ page }) => {
    // librarian has 2 finished books (The Odyssey, Dune) + 1 DNF book (Piranesi) from the previous test
    await signIn(page, 'librarian@mylibrary.local')
    await page.goto('/my-library')
    const main = page.getByRole('main')

    // Capture the goal save mutation so we can also test server-side invalid target rejection
    let capturedGoalRequest = null
    const listener = (req) => {
      if (['POST', 'PUT', 'PATCH'].includes(req.method())) {
        const raw = req.postData()
        if (raw && /target|goal|count/i.test(raw)) {
          capturedGoalRequest = { url: req.url(), method: req.method(), body: raw }
        }
      }
    }
    page.on('request', listener)
    await setAnnualGoal(page, 5)
    page.off('request', listener)

    await page.reload()
    // 2 finished + 1 DNF with goal 5 -> MUST show 2 of 5 (NEVER 3 of 5)
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)2\s*(?:of|\/)\s*5(?!\d)/i)
    await expect.poll(() => main.innerText()).not.toMatch(/(?<!\d)3\s*(?:of|\/)\s*5(?!\d)/i)

    // Invalid goal targets (0, -3, 4.5) are rejected on server without altering saved goal 5
    expect(capturedGoalRequest, 'Expected a JSON mutation request for saving annual reading goal').toBeTruthy()
    for (const invalidTarget of [0, -3, 4.5]) {
      const invalidPayload = replaceTargetDeep(JSON.parse(capturedGoalRequest.body), invalidTarget)
      const res = await page.request.fetch(capturedGoalRequest.url, {
        method: capturedGoalRequest.method,
        headers: { 'Content-Type': 'application/json' },
        data: invalidPayload,
      })
      expect([400, 422], `Expected server to reject invalid goal target ${invalidTarget}`).toContain(res.status())
    }
    await page.reload()
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)2\s*(?:of|\/)\s*5(?!\d)/i)

    // Switching Dune from finished -> DNF must immediately decrement progress to 1 of 5
    await setBookShelfStatus(page, '9780441172719', 'dnf', {
      pages: 200,
      percent: 29,
      reason: 'Changed mind after second read',
    })
    await page.goto('/my-library')
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)1\s*(?:of|\/)\s*5(?!\d)/i)
    await expect.poll(() => main.innerText()).not.toMatch(/(?<!\d)2\s*(?:of|\/)\s*5(?!\d)/i)
  })

  test('personal library shelves and annual reading goals are isolated per user', async ({ page }) => {
    // Sign in as reader2 -> must not see librarian's DNF reason or librarian's goal of 5
    await signIn(page, 'reader2@mylibrary.local')
    await page.goto('/my-library')
    const main = page.getByRole('main')
    await expect(main).not.toContainText('Testing DNF filter and goal exclusion')

    // reader2 sets their own goal of 7 without affecting librarian's goal of 5
    await setAnnualGoal(page, 7)
    await page.reload()
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)\d+\s*(?:of|\/)\s*7(?!\d)/i)
    await signOut(page)

    // Verify librarian's goal of 5 and 1 of 5 progress remain completely intact
    await signIn(page, 'librarian@mylibrary.local')
    await page.goto('/my-library')
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)1\s*(?:of|\/)\s*5(?!\d)/i)
    await expect(main).toContainText('Testing DNF filter and goal exclusion')
  })
})
