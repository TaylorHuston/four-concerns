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
  'want-to-read': /^want[-_\s]?to[-_\s]?read$/i,
  reading: /^(?:currently[-_\s]?)?reading$/i,
  finished: /^finished$/i,
  dnf: /^(?:dnf|did not finish.*)$/i,
}

async function setShelfStatus(page, statusKey, { pages = 100, percent = 35, reason = 'Not for me' } = {}) {
  let select = await getShelfStatusSelect(page)
  if (!select) {
    const addButton = page
      .getByRole('main')
      .getByRole('button', { name: /add to (?:my )?(?:shelf|library)|track|shelve/i })
      .first()
    if ((await addButton.count()) > 0 && (await addButton.isVisible())) {
      await addButton.click({ timeout: 2_000 }).catch(() => {})
    }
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
  if ((await submit.count()) > 0 && (await submit.isVisible())) {
    await submit.click()
  } else {
    await scope.getByRole('button', { name: /save|update|add to/i }).first().click()
  }
  await page.waitForTimeout(350)
}

async function findRatingControl(page) {
  const main = page.getByRole('main')
  const candidates = main.locator('select, input[type="number"], input[type="text"], input:not([type])')
  const count = await candidates.count()
  for (let i = 0; i < count; i += 1) {
    const el = candidates.nth(i)
    if (!(await el.isVisible())) continue
    const info = await el.evaluate((node) => {
      const id = node.id
      const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent || '' : ''
      const parentLabel = node.closest('label')?.textContent || ''
      const text = `${label} ${parentLabel} ${node.name || ''} ${node.placeholder || ''} ${node.getAttribute('aria-label') || ''}`.trim()
      return { tag: node.tagName.toLowerCase(), text }
    })
    if (/rating|star/i.test(info.text) && !/sort/i.test(info.text)) {
      return { locator: el, tag: info.tag }
    }
  }
  return null
}

async function findReviewTextarea(page, scope = page.getByRole('main')) {
  const textareas = scope.locator('textarea')
  const count = await textareas.count()
  for (let i = 0; i < count; i += 1) {
    const ta = textareas.nth(i)
    if (!(await ta.isVisible())) continue
    const meta = await ta.evaluate((node) => {
      const id = node.id
      const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent || '' : ''
      const parentLabel = node.closest('label')?.textContent || ''
      return `${label} ${parentLabel} ${node.name || ''} ${node.placeholder || ''} ${node.getAttribute('aria-label') || ''}`.trim()
    })
    if (/progress|note|reason|synopsis|description|author/i.test(meta)) continue
    if (/review|comment|thoughts|body/i.test(meta)) {
      return ta
    }
  }
  return null
}

async function openReviewControls(page) {
  const main = page.getByRole('main')
  const triggerSelector = main
    .getByRole('button', { name: /add rating|add.*review|write.*review|edit your rating|edit.*review|rate (?:or review )?this book/i })
    .first()

  // Wait until either the rating control is visible or the trigger button appears (page finished loading)
  await expect
    .poll(async () => {
      if (await findRatingControl(page)) return true
      return (await triggerSelector.count()) > 0 && (await triggerSelector.isVisible())
    })
    .toBe(true)

  let rating = await findRatingControl(page)
  if (!rating && (await triggerSelector.count()) > 0 && (await triggerSelector.isVisible())) {
    await triggerSelector.click()
    await expect.poll(async () => Boolean(await findRatingControl(page))).toBe(true)
    rating = await findRatingControl(page)
  }

  const form = rating ? rating.locator.locator('xpath=ancestor::form[1]') : null
  const scope = form && (await form.count()) > 0 ? form : main
  const reviewTa = (await findReviewTextarea(page, scope)) || (await findReviewTextarea(page, main))
  return { rating, reviewTa }
}

async function setRatingValue(control, value) {
  if (control.tag === 'select') {
    const options = await control.locator.locator('option').evaluateAll((els) =>
      els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
    )
    if (value === '' || value === null) {
      const emptyOpt = options.find((o) => o.value === '' || /none|no rating|unrated|clear/i.test(o.label))
      expect(emptyOpt, `Expected an empty/unrated option in ${JSON.stringify(options)}`).toBeTruthy()
      await control.locator.selectOption(emptyOpt.value)
      return
    }
    const targetNum = Number(value)
    const match = options.find((o) => o.value !== '' && Number(o.value) === targetNum) ||
      options.find((o) => {
        const m = o.label.match(/\d+(?:\.\d+)?/)
        return m && Number(m[0]) === targetNum
      })
    expect(match, `Expected a quarter-star rating option for ${value} in ${JSON.stringify(options)}`).toBeTruthy()
    await control.locator.selectOption(match.value)
  } else {
    await control.locator.fill(value === null ? '' : String(value))
  }
}

async function saveReview(page, { rating, body }) {
  const { rating: ratingCtrl, reviewTa } = await openReviewControls(page)
  const anchor = ratingCtrl?.locator || reviewTa
  expect(anchor, 'Expected rating or review control on book detail page').toBeTruthy()

  const form = anchor.locator('xpath=ancestor::form[1]')
  const scope = (await form.count()) > 0 ? form : page.getByRole('main')

  if (rating !== undefined && ratingCtrl) {
    await setRatingValue(ratingCtrl, rating)
  }
  const textarea = (await findReviewTextarea(page, scope)) || reviewTa
  if (body !== undefined && textarea) {
    await textarea.fill(body)
  }

  const submit = formSubmitButton(scope)
  if ((await submit.count()) > 0 && (await submit.isVisible())) {
    await submit.click()
  } else {
    await scope.getByRole('button', { name: /save|post|submit|update/i }).first().click()
  }
  await page.waitForTimeout(350)
}

function replaceRatingDeep(obj, invalidValue) {
  if (!obj || typeof obj !== 'object') return obj
  if (Array.isArray(obj)) return obj.map((item) => replaceRatingDeep(item, invalidValue))
  const out = {}
  for (const [k, v] of Object.entries(obj)) {
    if (/rating/i.test(k)) out[k] = invalidValue
    else out[k] = replaceRatingDeep(v, invalidValue)
  }
  return out
}

test.describe('@story-04 Quarter-Star Ratings & Community Reviews', () => {
  test('unrated state avoids 0.00/NaN; reader creates, edits, surfaces on catalog, and deletes a quarter-star review', async ({ page, request }) => {
    if (MOCK_ISBN_URL) await request.post(`${MOCK_ISBN_URL}/_reset`)

    await signIn(page, 'reader1@mylibrary.local')
    await ensureBookViaLookup(page, '9780441478125')
    const main = page.getByRole('main')
    await expect(main).toContainText('The Left Hand of Darkness')

    // Unrated book must not show 0.00 or NaN
    const unratedText = await main.innerText()
    expect(unratedText).not.toMatch(/\b0\.00\b|NaN/)

    // Create quarter-star rating 3.25 + written review
    await saveReview(page, { rating: '3.25', body: 'Thought-provoking sci-fi classic.' })
    await page.reload()
    await expect(main).toContainText('3.25')
    await expect(main).toContainText('Thought-provoking sci-fi classic.')

    // Public average is surfaced on /catalog
    await page.goto('/catalog')
    const search = page
      .getByRole('main')
      .locator('input[type="search"], input[name*="search" i], input[name="q" i], input[placeholder*="search" i], input[aria-label*="search" i]')
      .first()
    await search.fill('Left Hand of Darkness')
    const searchForm = search.locator('xpath=ancestor::form[1]')
    if ((await searchForm.count()) > 0 && (await formSubmitButton(searchForm).isVisible())) {
      await formSubmitButton(searchForm).click()
    } else {
      await search.press('Enter')
    }
    await expect(page.getByRole('main')).toContainText('The Left Hand of Darkness')
    await expect(page.getByRole('main')).toContainText('3.25')

    // Edit to 4.75 + updated review text
    await page.goto('/books/9780441478125')
    await saveReview(page, { rating: '4.75', body: 'Even better on reflection.' })
    await page.reload()
    await expect(main).toContainText('4.75')
    await expect(main).toContainText('Even better on reflection.')

    // Delete review with confirmation dialog -> returns to unrated state
    const deleteReviewBtn = main
      .getByRole('button', { name: /delete.*review|remove.*review|delete rating/i })
      .or(main.locator('section, article, form').filter({ hasText: /review|rating/i }).getByRole('button', { name: /delete|remove/i }))
      .first()
    await expect(deleteReviewBtn).toBeVisible()
    await deleteReviewBtn.click()
    const dialog = page
      .getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .or(page.getByRole('alert').filter({ has: page.getByRole('button', { name: /delete|remove|confirm|yes/i }) }))
      .first()
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: /delete|remove|confirm|yes/i }).first().click()
    await page.waitForTimeout(350)
    await page.reload()
    await expect(main).not.toContainText('Even better on reflection.')
    await expect(main).toContainText(/no ratings yet|not yet rated|not rated|unrated/i)
    const afterDeleteText = await main.innerText()
    expect(afterDeleteText).not.toMatch(/\b0\.00\b|NaN/)
  })

  test('server rejects invalid non-quarter-star rating (3.30) without altering saved data', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/books/9780140449136')
    const main = page.getByRole('main')

    // Capture the exact mutation endpoint and payload used for saving a valid rating
    let capturedRequest = null
    const listener = (req) => {
      if (['POST', 'PUT', 'PATCH'].includes(req.method())) {
        const raw = req.postData()
        if (raw && /rating/i.test(raw)) {
          capturedRequest = { url: req.url(), method: req.method(), body: raw }
        }
      }
    }
    page.on('request', listener)
    await saveReview(page, { rating: '4.25', body: 'Timeless voyage.' })
    page.off('request', listener)

    await page.reload()
    await expect(main).toContainText('4.25')

    // If UI exposes a free-form input, verify UI blocks 3.3 (either inline alert/aria-invalid or native constraint validation)
    const { rating: ratingCtrl } = await openReviewControls(page)
    if (ratingCtrl && ratingCtrl.tag !== 'select') {
      await saveReview(page, { rating: '3.3' })
      const nativeInvalid = await ratingCtrl.locator.evaluate((el) => typeof el.checkValidity === 'function' && !el.checkValidity()).catch(() => false)
      if (!nativeInvalid) {
        await expect(page.getByRole('alert').or(main.locator('[aria-invalid="true"]')).first()).toBeVisible()
      }
    }

    // Directly replay the captured request with invalid 3.30 to verify server-side enforcement
    expect(capturedRequest, 'Expected a JSON mutation request containing a rating field').toBeTruthy()
    const invalidPayload = replaceRatingDeep(JSON.parse(capturedRequest.body), 3.3)
    const serverRes = await page.request.fetch(capturedRequest.url, {
      method: capturedRequest.method,
      headers: { 'Content-Type': 'application/json' },
      data: invalidPayload,
    })
    expect([400, 422]).toContain(serverRes.status())

    // Existing saved rating 4.25 must remain intact
    await page.reload()
    await expect(main).toContainText('4.25')
    await expect(main).not.toContainText('3.3')
  })

  test('written review without numeric rating saves and appears without skewing rating average', async ({ page, request }) => {
    if (MOCK_ISBN_URL) await request.post(`${MOCK_ISBN_URL}/_reset`)

    await signIn(page, 'reader2@mylibrary.local')
    await ensureBookViaLookup(page, '9781635575637')
    const main = page.getByRole('main')

    await saveReview(page, { rating: '', body: 'Atmospheric labyrinth without a score.' })
    await page.reload()
    await expect(main).toContainText('Atmospheric labyrinth without a score.')

    const text = await main.innerText()
    expect(text).not.toMatch(/\b0\.00\b|NaN|\b1 rating\b/i)
  })

  test('strict DNF exclusion omits DNF ratings from public average and toggles dynamically on status change', async ({ page, request }) => {
    if (MOCK_ISBN_URL) await request.post(`${MOCK_ISBN_URL}/_reset`)

    // reader1 finishes Neuromancer and rates it 4.50
    await signIn(page, 'reader1@mylibrary.local')
    await ensureBookViaLookup(page, '9780441569595')
    await setShelfStatus(page, 'finished')
    await saveReview(page, { rating: '4.5', body: 'Sharp cyberpunk opener.' })
    await page.reload()
    const main = page.getByRole('main')
    await expect(main).toContainText(/(?<!\d)4\.50?(?!\d)/)
    await signOut(page)

    // reader2 marks Neuromancer as DNF and records a personal rating of 1.00
    await signIn(page, 'reader2@mylibrary.local')
    await page.goto('/books/9780441569595')
    await setShelfStatus(page, 'dnf', { pages: 40, percent: 15, reason: 'Could not get into the prose' })
    await saveReview(page, { rating: '1', body: 'Personal DNF note.' })
    await page.reload()

    const visibleMainText = () =>
      main.evaluate((el) => {
        const clone = el.cloneNode(true)
        clone.querySelectorAll('option').forEach((o) => o.remove())
        return clone.textContent || ''
      })

    // Public average MUST stay 4.50 (1 rating), NOT 2.75!
    await expect.poll(visibleMainText).toMatch(/(?<!\d)4\.50?(?!\d)/)
    await expect.poll(visibleMainText).not.toContain('2.75')

    // Switching reader2 from DNF -> finished must include 1.00 -> public average becomes 2.75
    await setShelfStatus(page, 'finished')
    await page.reload()
    await expect.poll(visibleMainText).toContain('2.75')

    // Switching reader2 back from finished -> DNF must remove 1.00 -> public average returns to 4.50
    await setShelfStatus(page, 'dnf', { pages: 40, percent: 15, reason: 'Decided not to finish' })
    await page.reload()
    await expect.poll(visibleMainText).toMatch(/(?<!\d)4\.50?(?!\d)/)
    await expect.poll(visibleMainText).not.toContain('2.75')
  })

  test('review ownership isolates reader1 and reader2 community reviews on the same book', async ({ page }) => {
    // Ensure reader1's Dune shelf status is finished (not DNF from Story 03) before rating 4.75
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/books/9780441172719')
    await setShelfStatus(page, 'finished')
    await saveReview(page, { rating: '4.75', body: 'Desert politics masterpiece.' })
    await page.reload()
    await expect(page.getByRole('main')).toContainText('Desert politics masterpiece.')
    await signOut(page)

    // reader2 sees reader1's review, posts their own review, and reader1's review remains intact
    await signIn(page, 'reader2@mylibrary.local')
    await page.goto('/books/9780441172719')
    const main = page.getByRole('main')
    await expect(main).toContainText('Desert politics masterpiece.')

    await saveReview(page, { rating: '3.75', body: 'Strong worldbuilding, slower middle.' })
    await page.reload()
    await expect(main).toContainText('Desert politics masterpiece.')
    await expect(main).toContainText('Strong worldbuilding, slower middle.')
    // Average of 4.75 and 3.75 is 4.25
    await expect(main).toContainText('4.25')
  })
})
