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
  const byLabel = main.getByLabel(/status|shelf/i).locator('xpath=self::select').first()
  if ((await byLabel.count()) > 0 && (await byLabel.isVisible())) return byLabel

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

async function openShelfControl(page) {
  const addButton = page
    .getByRole('main')
    .getByRole('button', { name: /add to (?:my )?(?:shelf|library)|track|shelve/i })
    .first()

  await expect
    .poll(async () => {
      if ((await getShelfStatusSelect(page)) !== null) return true
      return (await addButton.count()) > 0 && (await addButton.isVisible())
    })
    .toBe(true)

  let select = await getShelfStatusSelect(page)
  if (select) return select

  if ((await addButton.count()) > 0 && (await addButton.isVisible())) {
    await addButton.click()
  }

  await expect.poll(async () => (await getShelfStatusSelect(page)) !== null).toBe(true)
  select = await getShelfStatusSelect(page)
  return select
}

const STATUS_PATTERNS = {
  'want-to-read': /^want[-_\s]?to[-_\s]?read$/i,
  reading: /^(?:currently[-_\s]?)?reading$/i,
  finished: /^finished$/i,
  dnf: /^(?:dnf|did not finish.*)$/i,
}

async function selectShelfStatus(page, statusKey) {
  const select = await openShelfControl(page)
  const options = await select.locator('option').evaluateAll((els) =>
    els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
  )
  const pattern = STATUS_PATTERNS[statusKey]
  const match =
    options.find((opt) => opt.value.toLowerCase() === statusKey) ||
    options.find((opt) => pattern.test(opt.value) || pattern.test(opt.label))
  expect(match, `Expected a shelf status option matching "${statusKey}" in ${JSON.stringify(options)}`).toBeTruthy()
  await select.selectOption(match.value)
  return select
}

async function getShelfForm(page, statusSelect) {
  const form = statusSelect.locator('xpath=ancestor::form[1]')
  if ((await form.count()) > 0) return form
  return page.getByRole('main')
}

async function findProgressInput(scope) {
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
    if (/page|percent|%|progress|stop|position/i.test(meta) && !/isbn|year|date|title|author|reason/i.test(meta)) {
      return { input, meta }
    }
  }
  return null
}

async function ensureProgressScope(page, statusScope) {
  if (await findProgressInput(statusScope)) return statusScope
  await submitShelfForm(statusScope)
  const main = page.getByRole('main')
  await expect.poll(async () => Boolean(await findProgressInput(main)), { timeout: 5_000 }).toBe(true)
  const found = await findProgressInput(main)
  const form = found.input.locator('xpath=ancestor::form[1]')
  return (await form.count()) > 0 ? form : main
}

async function fillProgress(scope, { pages = 120, percent = 25, raw = null } = {}) {
  const found = await findProgressInput(scope)
  expect(found, 'Expected a visible progress (page or percent) input in shelf form').toBeTruthy()
  const value = raw !== null ? String(raw) : /percent|%/i.test(found.meta) && !/page/i.test(found.meta) ? String(percent) : String(pages)
  await found.input.fill(value)
  return value
}

async function clearProgress(scope) {
  const found = await findProgressInput(scope)
  if (found) await found.input.fill('')
}

async function findReasonInput(scope) {
  const byLabel = scope.getByLabel(/reason|why/i).first()
  if ((await byLabel.count()) > 0 && (await byLabel.isVisible())) return byLabel
  const textarea = scope.locator('textarea').first()
  if ((await textarea.count()) > 0 && (await textarea.isVisible())) return textarea
  return null
}

async function submitShelfForm(scope) {
  const submit = formSubmitButton(scope)
  if ((await submit.count()) > 0 && (await submit.isVisible())) {
    await submit.click()
    return
  }
  await scope.getByRole('button', { name: /save|update|add to (?:my )?(?:shelf|library)/i }).first().click()
}

async function waitForShelfSaved(page, expectedStatusPattern) {
  const main = page.getByRole('main')
  await expect
    .poll(async () => {
      const select = await getShelfStatusSelect(page)
      if (select) {
        const val = await select.inputValue().catch(() => '')
        if (expectedStatusPattern.test(val)) return true
      }
      const text = await main.innerText().catch(() => '')
      return expectedStatusPattern.test(text)
    })
    .toBe(true)
}

test.describe('@story-03 Personal Shelves & Reading Lifecycle', () => {
  test('reader adds book and transitions want-to-read -> reading (with bounds check) -> finished across reloads', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/books/9780140449136')
    const main = page.getByRole('main')
    await expect(main).toContainText('The Odyssey')

    // 1. Add as want-to-read
    let statusSelect = await selectShelfStatus(page, 'want-to-read')
    let scope = await getShelfForm(page, statusSelect)
    await submitShelfForm(scope)
    await page.waitForTimeout(300)
    await page.reload()
    await waitForShelfSaved(page, /want.?to.?read/i)

    // 2. Transition to reading with out-of-range progress -> rejected with validation error
    statusSelect = await selectShelfStatus(page, 'reading')
    scope = await getShelfForm(page, statusSelect)
    const progressScope = await ensureProgressScope(page, scope)
    await fillProgress(progressScope, { raw: 9999 })
    await submitShelfForm(progressScope)
    await expect(
      page.getByRole('alert').or(progressScope.locator('[aria-invalid="true"], input:invalid, textarea:invalid')).first(),
      'Expected inline validation error for out-of-range reading progress (9999)',
    ).toBeVisible()

    // 3. Valid reading progress saves and persists across reload
    const savedProgress = await fillProgress(progressScope, { pages: 120, percent: 25 })
    await submitShelfForm(progressScope)
    await page.waitForTimeout(300)
    await page.reload()
    await waitForShelfSaved(page, /reading/i)
    statusSelect = await openShelfControl(page)
    scope = await getShelfForm(page, statusSelect)
    const progressAfterReload = (await findProgressInput(scope)) || (await findProgressInput(main))
    const progressTextVisible = (await main.innerText()).includes(savedProgress)
    const progressInputMatches = progressAfterReload ? (await progressAfterReload.input.inputValue()) === savedProgress : false
    expect(progressTextVisible || progressInputMatches, `Expected reading progress "${savedProgress}" to persist across reload`).toBe(true)

    // 4. Transition to finished saves and persists across reload
    statusSelect = await selectShelfStatus(page, 'finished')
    scope = await getShelfForm(page, statusSelect)
    await submitShelfForm(scope)
    await page.waitForTimeout(300)
    await page.reload()
    await waitForShelfSaved(page, /finished/i)
  })

  test('strict DNF requires both stopping point and non-empty reason, preserves input on failure, and persists on success', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/books/9780441172719')
    const main = page.getByRole('main')
    await expect(main).toContainText('Dune')

    // Select DNF with blank stopping point and blank reason -> rejected
    let statusSelect = await selectShelfStatus(page, 'dnf')
    let scope = await getShelfForm(page, statusSelect)
    await clearProgress(scope)
    const reasonInput = await findReasonInput(scope)
    expect(reasonInput, 'Expected a visible DNF reason input').toBeTruthy()
    await reasonInput.fill('')
    await submitShelfForm(scope)
    await expect(
      page.getByRole('alert').or(scope.locator('[aria-invalid="true"], input:invalid, textarea:invalid')).first(),
      'Expected validation error when submitting DNF without stopping point and reason',
    ).toBeVisible()

    // Reason provided without stopping point -> still rejected, reason preserved
    await reasonInput.fill('Lost momentum in part two')
    await clearProgress(scope)
    await submitShelfForm(scope)
    await expect(
      page.getByRole('alert').or(scope.locator('[aria-invalid="true"], input:invalid, textarea:invalid')).first(),
      'Expected validation error when submitting DNF without stopping point',
    ).toBeVisible()
    await expect(reasonInput).toHaveValue('Lost momentum in part two')

    // Provide both stopping point and reason -> saves and persists across reload
    await fillProgress(scope, { pages: 150, percent: 25 })
    await submitShelfForm(scope)
    await page.waitForTimeout(300)
    await page.reload()
    await waitForShelfSaved(page, /dnf|did not finish/i)
    const afterReloadText = await main.innerText()
    const reloadedSelect = await openShelfControl(page)
    const reloadedScope = await getShelfForm(page, reloadedSelect)
    const reloadedReason = await findReasonInput(reloadedScope)
    const reasonPersisted =
      afterReloadText.includes('Lost momentum in part two') ||
      (reloadedReason ? (await reloadedReason.inputValue()) === 'Lost momentum in part two' : false)
    expect(reasonPersisted, 'Expected DNF reason to persist across reload').toBe(true)
  })

  test('switching from reading to DNF requires stopping point and reason before saving', async ({ page }) => {
    await signIn(page, 'reader2@mylibrary.local')
    await page.goto('/books/9780140449136')

    // First save as reading
    let statusSelect = await selectShelfStatus(page, 'reading')
    let scope = await getShelfForm(page, statusSelect)
    const readingScope = await ensureProgressScope(page, scope)
    await fillProgress(readingScope, { pages: 80, percent: 15 })
    await submitShelfForm(readingScope)
    await page.waitForTimeout(300)
    await page.reload()
    await waitForShelfSaved(page, /reading/i)

    // Switch to DNF with empty reason -> rejected
    statusSelect = await selectShelfStatus(page, 'dnf')
    scope = await getShelfForm(page, statusSelect)
    const reasonInput = await findReasonInput(scope)
    expect(reasonInput, 'Expected a visible DNF reason input when switching from reading to dnf').toBeTruthy()
    await reasonInput.fill('')
    await submitShelfForm(scope)
    await expect(
      page.getByRole('alert').or(scope.locator('[aria-invalid="true"], input:invalid, textarea:invalid')).first(),
      'Expected validation error when switching from reading to DNF without a reason',
    ).toBeVisible()

    // Provide reason + stopping point -> saves cleanly
    await fillProgress(scope, { pages: 80, percent: 15 })
    await reasonInput.fill('Paused for another series')
    await submitShelfForm(scope)
    await page.waitForTimeout(300)
    await page.reload()
    await waitForShelfSaved(page, /dnf|did not finish/i)
  })

  test('shelf entries are strictly isolated per user (reader1 vs reader2)', async ({ page, request }) => {
    if (MOCK_ISBN_URL) await request.post(`${MOCK_ISBN_URL}/_reset`)

    await signIn(page, 'reader1@mylibrary.local')
    await ensureBookViaLookup(page, '9780441569595')

    // reader1 shelves Neuromancer as DNF with a private note
    let statusSelect = await selectShelfStatus(page, 'dnf')
    let scope = await getShelfForm(page, statusSelect)
    await fillProgress(scope, { pages: 90, percent: 33 })
    const reasonInput = await findReasonInput(scope)
    expect(reasonInput).toBeTruthy()
    await reasonInput.fill('Reader1 private DNF note')
    await submitShelfForm(scope)
    await page.waitForTimeout(300)
    await signOut(page)

    // reader2 must not see reader1's shelf entry or note, and can independently shelve the book
    await signIn(page, 'reader2@mylibrary.local')
    await page.goto('/books/9780441569595')
    await expect(page.getByRole('main')).not.toContainText('Reader1 private DNF note')

    statusSelect = await selectShelfStatus(page, 'want-to-read')
    scope = await getShelfForm(page, statusSelect)
    await submitShelfForm(scope)
    await page.waitForTimeout(300)
    await signOut(page)

    // reader1's entry remains untouched
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/books/9780441569595')
    await waitForShelfSaved(page, /dnf|did not finish/i)
    const reloadedSelect = await openShelfControl(page)
    const reloadedScope = await getShelfForm(page, reloadedSelect)
    const reloadedReason = await findReasonInput(reloadedScope)
    const noteIntact =
      (await page.getByRole('main').innerText()).includes('Reader1 private DNF note') ||
      (reloadedReason ? (await reloadedReason.inputValue()) === 'Reader1 private DNF note' : false)
    expect(noteIntact, 'Expected reader1 shelf entry to remain untouched after reader2 shelved the same book').toBe(true)
  })

  test('protected catalog deletion rejects 409 while shelved and succeeds after reader removes from shelf', async ({ page, request }) => {
    if (MOCK_ISBN_URL) await request.post(`${MOCK_ISBN_URL}/_reset`)

    // reader1 adds The Left Hand of Darkness (9780441478125) to their shelf
    await signIn(page, 'reader1@mylibrary.local')
    await ensureBookViaLookup(page, '9780441478125')
    const statusSelect = await selectShelfStatus(page, 'want-to-read')
    const scope = await getShelfForm(page, statusSelect)
    await submitShelfForm(scope)
    await page.waitForTimeout(300)
    await page.reload()
    await waitForShelfSaved(page, /want.?to.?read/i)
    await signOut(page)

    // librarian tries to delete -> blocked with 409 conflict and book remains intact
    await signIn(page, 'librarian@mylibrary.local')
    await page.goto('/books/9780441478125')
    const main = page.getByRole('main')
    await expect(main).toContainText('The Left Hand of Darkness')

    const deleteResponsePromise = page
      .waitForResponse((res) => res.request().method() === 'DELETE', { timeout: 5_000 })
      .catch(() => null)
    await main.getByRole('button', { name: /delete/i }).first().click()
    const dialog = page
      .getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .or(page.getByRole('alert').filter({ has: page.getByRole('button', { name: /delete|confirm|yes/i }) }))
      .first()
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: /delete|confirm|yes/i }).first().click()

    const deleteResponse = await deleteResponsePromise
    if (deleteResponse) {
      expect(deleteResponse.status(), 'Expected 409 Conflict when deleting a book held on a reader shelf').toBe(409)
    }
    await expect(page.getByRole('alert').first()).toBeVisible()

    // Reloading confirms the book was NOT deleted
    await page.goto('/books/9780441478125')
    await expect(main).toContainText('The Left Hand of Darkness')
    await signOut(page)

    // reader1 removes the book from their shelf (with confirmation dialog)
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/books/9780441478125')
    await main.getByRole('button', { name: /remove/i }).first().click()
    const removeDialog = page
      .getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .or(page.getByRole('alert').filter({ has: page.getByRole('button', { name: /remove|confirm|yes|delete/i }) }))
      .first()
    await expect(removeDialog).toBeVisible()
    await removeDialog.getByRole('button', { name: /remove|confirm|yes|delete/i }).first().click()
    await page.waitForTimeout(300)
    await signOut(page)

    // librarian can now delete cleanly, and /books/9780441478125 returns 404
    await signIn(page, 'librarian@mylibrary.local')
    await page.goto('/books/9780441478125')
    await main.getByRole('button', { name: /delete/i }).first().click()
    const confirmDialog = page
      .getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .or(page.getByRole('alert').filter({ has: page.getByRole('button', { name: /delete|confirm|yes/i }) }))
      .first()
    await expect(confirmDialog).toBeVisible()
    await confirmDialog.getByRole('button', { name: /delete|confirm|yes/i }).first().click()

    await expect
      .poll(async () => {
        if (/\/catalog(?:$|[?#])/.test(page.url())) return true
        const text = await main.innerText().catch(() => '')
        return /deleted|removed/i.test(text)
      })
      .toBe(true)

    await page.goto('/books/9780441478125')
    await expect(main).toContainText(/404|not found/i)
  })
})
