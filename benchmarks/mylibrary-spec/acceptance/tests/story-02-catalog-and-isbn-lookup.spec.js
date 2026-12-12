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

async function resetMockLog(request) {
  expect(MOCK_ISBN_URL, 'MOCK_ISBN_URL must be set by run-acceptance.mjs').toBeTruthy()
  const res = await request.post(`${MOCK_ISBN_URL}/_reset`)
  expect(res.status()).toBe(200)
}

async function getMockRequests(request) {
  const res = await request.get(`${MOCK_ISBN_URL}/_requests`)
  expect(res.status()).toBe(200)
  return res.json()
}

function getSearchInput(page) {
  return page
    .getByRole('main')
    .locator('input[type="search"], input[name*="search" i], input[name="q" i], input[placeholder*="search" i], input[aria-label*="search" i]')
    .first()
}

async function runCatalogSearch(page, query) {
  const input = getSearchInput(page)
  await expect(input).toBeVisible()
  await input.fill(query)
  const form = input.locator('xpath=ancestor::form[1]')
  if ((await form.count()) > 0) {
    const submit = formSubmitButton(form)
    if ((await submit.count()) > 0 && (await submit.isVisible())) {
      await submit.click()
    } else {
      await input.press('Enter')
    }
  } else {
    await input.press('Enter')
  }
}

async function openIsbnLookup(page) {
  if (!page.url().includes('/catalog')) {
    await page.goto('/catalog')
    await expect(page).toHaveURL(/\/catalog(?:$|[?#])/)
  }

  const existingInput = page.getByRole('textbox', { name: /^(?!.*search).*isbn/i }).first()
  if ((await existingInput.count()) > 0 && (await existingInput.isVisible())) {
    return existingInput
  }

  const trigger = page
    .locator('a:visible, button:visible, summary:visible')
    .filter({ hasText: /add a? ?book|look up|lookup|by isbn|new book/i })
    .first()
  await expect(trigger).toBeVisible()
  await trigger.click()

  const isbnInput = page.getByRole('textbox', { name: /^(?!.*search).*isbn/i }).or(page.getByPlaceholder(/^(?!.*search).*isbn/i)).first()
  await expect(isbnInput).toBeVisible()
  return isbnInput
}

async function submitIsbnLookup(page, isbn) {
  const isbnInput = await openIsbnLookup(page)
  await isbnInput.fill(isbn)
  const form = isbnInput.locator('xpath=ancestor::form[1]')
  if ((await form.count()) > 0) {
    const submit = formSubmitButton(form)
    if ((await submit.count()) > 0) {
      await submit.click()
      return
    }
  }
  await page.getByRole('button', { name: /look up|lookup|find|add|submit/i }).first().click()
}

async function arriveAtExistingBook(page, isbn13) {
  const targetUrl = new RegExp(`/books/${isbn13}(?:$|[?#])`)
  const redirected = await page.waitForURL(targetUrl, { timeout: 2_500 }).then(() => true).catch(() => false)
  if (!redirected) {
    const existingControl = page
      .locator(`a[href="/books/${isbn13}"]`)
      .or(page.getByRole('button', { name: /view book|open book|go to book|view existing/i }))
      .first()
    await expect(existingControl).toBeVisible()
    await existingControl.click()
    await expect(page).toHaveURL(targetUrl)
  }
}

async function findManualTitleInput(page) {
  return page.getByRole('textbox', { name: /^(?!.*search).*title/i }).first()
}

async function expectIsbnPrefilled(page, isbn13) {
  const titleInput = await findManualTitleInput(page)
  const form = titleInput.locator('xpath=ancestor::form[1]')
  const scope = (await form.count()) > 0 ? form : page.getByRole('main')
  const matched = await scope.evaluate((el, expected) => {
    if ((el.textContent || '').includes(expected)) return true
    return Array.from(el.querySelectorAll('input, textarea')).some((input) => input.value === expected)
  }, isbn13)
  expect(matched, `Expected manual creation form to be pre-filled with ${isbn13}`).toBe(true)
}

async function fillManualFormAndSubmit(page, { title, authors, pageCount, publishYear }) {
  const titleInput = await findManualTitleInput(page)
  await expect(titleInput).toBeVisible()
  const form = titleInput.locator('xpath=ancestor::form[1]')
  const scope = (await form.count()) > 0 ? form : page.getByRole('main')
  await titleInput.fill(title)

  const authorInput = scope.getByRole('textbox', { name: /^(?!.*search).*author/i }).first()
  await expect(authorInput).toBeVisible()
  await authorInput.fill(authors)

  const pagesInput = scope.getByLabel(/page/i).first()
  if ((await pagesInput.count()) > 0 && (await pagesInput.isVisible())) {
    await pagesInput.fill(String(pageCount))
  }

  const yearInput = scope.getByLabel(/year|published/i).first()
  if ((await yearInput.count()) > 0 && (await yearInput.isVisible())) {
    await yearInput.fill(String(publishYear))
  }

  if ((await form.count()) > 0) {
    await formSubmitButton(form).click()
  } else {
    await page.getByRole('button', { name: /save|create|add book|submit/i }).first().click()
  }
}

test.describe('@story-02 Shared Book Catalog & ISBN Lookup', () => {
  test('seeded catalog has pinned books, pagination, book detail route, and 404 on missing ISBN', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')

    // Verify pagination works (at least 12 seeded books across pages or next-page navigation)
    const nextControl = page.getByRole('main').locator('a, button').filter({ hasText: /next|page 2|^2$/i }).first()
    await expect(nextControl).toBeVisible()
    const page1Text = await page.getByRole('main').innerText()
    await nextControl.click()
    await expect(page).toHaveURL(/[?&](?:page|p)=2/i)
    await expect.poll(() => page.getByRole('main').innerText()).not.toEqual(page1Text)

    // Pinned book 1: The Odyssey (9780140449136)
    await page.goto('/books/9780140449136')
    const main = page.getByRole('main')
    await expect(main).toContainText('The Odyssey')
    await expect(main).toContainText('Homer')
    await expect(main).toContainText('9780140449136')
    await expect(main).toContainText('541')
    await expect(main).toContainText('1996')

    // Pinned book 2: Dune (9780441172719)
    await page.goto('/books/9780441172719')
    await expect(main).toContainText('Dune')
    await expect(main).toContainText('Frank Herbert')
    await expect(main).toContainText('9780441172719')
    await expect(main).toContainText('688')
    await expect(main).toContainText('1965')

    // Nonexistent ISBN renders 404 Not Found
    await page.goto('/books/9780000009999')
    await expect(main).toContainText(/404|not found/i)
  })

  test('catalog search, sort, URL query persistence, and empty state work cleanly', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')

    // Search by title and verify URL persistence across reload
    await runCatalogSearch(page, 'Dune')
    const main = page.getByRole('main')
    await expect(main).toContainText('Dune')
    await expect(page).toHaveURL(/\/catalog\?.*dune/i)
    await page.reload()
    await expect(main).toContainText('Dune')
    await expect(getSearchInput(page)).toHaveValue(/dune/i)

    // Empty search state
    await runCatalogSearch(page, 'zzzz-no-such-book-99999')
    await expect(main).not.toContainText('The Odyssey')
    await expect(main).toContainText(/no books|no results|nothing found|empty|0 books/i)

    // Clear search and exercise sort + reload persistence
    await runCatalogSearch(page, '')
    const sortSelect = main.getByRole('combobox', { name: /sort/i }).or(main.locator('select')).first()
    await expect(sortSelect).toBeVisible()
    const options = await sortSelect.locator('option').evaluateAll((els) =>
      els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
    )
    const currentValue = await sortSelect.inputValue()
    const targetOption = options.find((opt) => /year|publish/i.test(opt.label) && opt.value !== currentValue)
      || options.find((opt) => opt.value !== currentValue)
    expect(targetOption, 'Expected at least two sort options').toBeTruthy()
    await sortSelect.selectOption(targetOption.value)
    const escapedOpt = targetOption.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const baseSortKey = targetOption.value.split(/[-_:]/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const sortUrlRe = new RegExp(`[?&][^=]*=(?:${escapedOpt}|${baseSortKey})(?:&|$)`, 'i')
    // Support both instant onChange sorting and explicit form submission
    const sortUpdatedUrl = await page
      .waitForURL(sortUrlRe, { timeout: 1_500 })
      .then(() => true)
      .catch(() => false)
    if (!sortUpdatedUrl) {
      const sortForm = sortSelect.locator('xpath=ancestor::form[1]')
      if ((await sortForm.count()) > 0) {
        const submit = formSubmitButton(sortForm)
        if ((await submit.count()) > 0 && (await submit.isVisible())) {
          await submit.click()
        }
      }
    }
    await expect(page).toHaveURL(sortUrlRe)
    const sortedUrl = page.url()
    await page.reload()
    expect(page.url()).toBe(sortedUrl)
    await expect(sortSelect).toHaveValue(targetOption.value)
  })

  test('cache-first ISBN lookup normalizes hyphenated ISBN-10 and makes zero external calls on local hit', async ({ page, request }) => {
    await resetMockLog(request)
    await signIn(page, 'reader1@mylibrary.local')

    // 0-14-044913-2 normalizes to seeded 9780140449136 (The Odyssey)
    await submitIsbnLookup(page, '0-14-044913-2')
    await arriveAtExistingBook(page, '9780140449136')
    await expect(page.getByRole('main')).toContainText('The Odyssey')

    const mockLog = await getMockRequests(request)
    expect(mockLog.count, 'Seeded book lookup must hit local cache with 0 external ISBN calls').toBe(0)
  })

  test('invalid ISBN checksum is rejected before calling external service', async ({ page, request }) => {
    await resetMockLog(request)
    await signIn(page, 'reader1@mylibrary.local')

    await submitIsbnLookup(page, '9780140449130')
    await expect(page.getByRole('alert').first()).toBeVisible()

    const mockLog = await getMockRequests(request)
    expect(mockLog.count, 'Invalid ISBN must be rejected before calling external ISBN service').toBe(0)
  })

  test('local miss calls external mock API, normalizes ISBN-10 trailing X, saves book, and caches subsequent lookup', async ({ page, request }) => {
    await resetMockLog(request)
    await signIn(page, 'reader1@mylibrary.local')

    // 163557563X normalizes to 9781635575637 (Piranesi)
    await submitIsbnLookup(page, '163557563X')

    // Support both direct creation and pre-filled confirmation save
    const alreadyOnDetail = await page
      .waitForURL(/\/books\/9781635575637(?:$|[?#])/, { timeout: 3_000 })
      .then(() => true)
      .catch(() => false)

    if (!alreadyOnDetail) {
      const saveButton = page.getByRole('button', { name: /^(?!close|cancel).*(save|create|add book|add to catalog|confirm)/i }).first()
      await expect(saveButton).toBeVisible()
      await saveButton.click()
      await expect(page).toHaveURL(/\/books\/9781635575637(?:$|[?#])/)
    }

    const main = page.getByRole('main')
    await expect(main).toContainText('Piranesi')
    await expect(main).toContainText('Susanna Clarke')
    await expect(main).toContainText('9781635575637')

    const firstLog = await getMockRequests(request)
    expect(firstLog.count).toBe(1)
    expect(firstLog.requests[0].isbn13).toBe('9781635575637')

    // Second lookup must hit local cache (0 external calls)
    await resetMockLog(request)
    await submitIsbnLookup(page, '9781635575637')
    await arriveAtExistingBook(page, '9781635575637')
    const secondLog = await getMockRequests(request)
    expect(secondLog.count, 'Previously fetched book must be cached locally').toBe(0)
  })

  test('external 404 falls back to pre-filled manual creation form with validation and saves book', async ({ page, request }) => {
    await resetMockLog(request)
    await signIn(page, 'reader1@mylibrary.local')

    await submitIsbnLookup(page, '9780000004048')

    const titleInput = await findManualTitleInput(page)
    await expect(titleInput).toBeVisible()
    await expectIsbnPrefilled(page, '9780000004048')
    await expect(page.getByRole('main')).toContainText(/not found|manual|enter|couldn.?t find|unavailable/i)

    // Blank manual submission displays validation error without crashing
    const form = titleInput.locator('xpath=ancestor::form[1]')
    await formSubmitButton(form).click()
    await expect(
      page.getByRole('alert').or(page.locator('[aria-invalid="true"], input:invalid, textarea:invalid')).first(),
      'Expected validation error for blank manual creation form',
    ).toBeVisible()

    // Complete manual creation
    await fillManualFormAndSubmit(page, {
      title: 'Manual Fallback Chronicle',
      authors: 'Ada Fallback',
      pageCount: 222,
      publishYear: 2021,
    })

    await expect(page).toHaveURL(/\/books\/9780000004048(?:$|[?#])/)
    await expect(page.getByRole('main')).toContainText('Manual Fallback Chronicle')
    await expect(page.getByRole('main')).toContainText('Ada Fallback')
  })

  test('external 503 and timeout/504 fall back gracefully to manual creation without crashing', async ({ page, request }) => {
    test.setTimeout(30_000)
    await resetMockLog(request)
    await signIn(page, 'reader1@mylibrary.local')

    // 503 Service Unavailable
    await submitIsbnLookup(page, '9780000005038')
    await expect(await findManualTitleInput(page)).toBeVisible({ timeout: 8_000 })
    await expectIsbnPrefilled(page, '9780000005038')

    // Timeout / 504
    await page.goto('/catalog')
    await submitIsbnLookup(page, '9780000005045')
    await expect(await findManualTitleInput(page)).toBeVisible({ timeout: 12_000 })
    await expectIsbnPrefilled(page, '9780000005045')
  })

  test('only librarians can edit metadata and delete books with explicit confirmation', async ({ page, request }) => {
    await resetMockLog(request)

    // Reader cannot see Edit or Delete controls on canonical books
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/books/9780441172719')
    const main = page.getByRole('main')
    await expect(main).toContainText('Dune')
    await expect(main.getByRole('button', { name: /edit/i })).toHaveCount(0)
    await expect(main.getByRole('button', { name: /delete/i })).toHaveCount(0)

    // Sign out and sign in as librarian
    await page.getByRole('button', { name: /sign out|log out/i }).first().click()
    await expect(page).toHaveURL(/\/login(?:$|[?#])/)
    await signIn(page, 'librarian@mylibrary.local')

    // Edit metadata on Dune and confirm persistence after reload
    await page.goto('/books/9780441172719')
    await main.getByRole('button', { name: /edit/i }).first().click()
    const titleInput = await findManualTitleInput(page)
    await expect(titleInput).toBeVisible()
    await titleInput.fill('Dune (Librarian Edition)')
    const editForm = titleInput.locator('xpath=ancestor::form[1]')
    await formSubmitButton(editForm).click()
    await expect(main).toContainText('Dune (Librarian Edition)')
    await page.reload()
    await expect(main).toContainText('Dune (Librarian Edition)')

    // Add an unreferenced book (9780441478125) and delete it via explicit confirmation dialog
    await submitIsbnLookup(page, '9780441478125')
    const onDetail = await page
      .waitForURL(/\/books\/9780441478125(?:$|[?#])/, { timeout: 3_000 })
      .then(() => true)
      .catch(() => false)
    if (!onDetail) {
      await page.getByRole('button', { name: /^(?!close|cancel).*(save|create|add book|add to catalog|confirm)/i }).first().click()
      await expect(page).toHaveURL(/\/books\/9780441478125(?:$|[?#])/)
    }
    await expect(main).toContainText('The Left Hand of Darkness')

    // Trigger delete -> explicit confirmation (dialog, alertdialog, or confirmation alert) must appear -> confirm deletion
    await main.getByRole('button', { name: /delete/i }).first().click()
    const confirmBox = page
      .getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .or(page.getByRole('alert').filter({ has: page.getByRole('button', { name: /delete|confirm|yes/i }) }))
      .first()
    await expect(confirmBox).toBeVisible()
    await confirmBox.getByRole('button', { name: /delete|confirm|yes/i }).first().click()

    // Accept either redirect to /catalog or an inline "Book deleted" confirmation state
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
