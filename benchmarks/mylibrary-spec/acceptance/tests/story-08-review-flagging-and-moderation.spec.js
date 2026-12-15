const { test, expect } = require('@playwright/test')

const USED_ISBNS = new Set([
  '9780140449136', // The Odyssey
  '9780441172719', // Dune
  '9780441478125', // The Left Hand of Darkness
  '9780441569595', // Neuromancer
  '9781635575637', // Piranesi
])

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

async function getInputMeta(locator) {
  return locator
    .evaluate(
      (el) => {
        const id = el.id
        const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent || '' : ''
        const parentLabel = el.closest('label')?.textContent || ''
        const fieldsetLegend = el.closest('fieldset')?.querySelector('legend')?.textContent || ''
        const sectionHeading = el.closest('section, dialog, form')?.querySelector('h1, h2, h3, h4')?.textContent || ''
        return `${label} ${parentLabel} ${el.name || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''} ${fieldsetLegend} ${sectionHeading}`.trim()
      },
      undefined,
      { timeout: 1_000 },
    )
    .catch(() => '')
}

async function pickCleanSeededBooks(page, count = 2) {
  await page.goto('/catalog')
  const main = page.getByRole('main')
  await expect(main.locator('a[href^="/books/"]').first()).toBeVisible()

  const found = []
  const seen = new Set()

  const collectFromPage = async () => {
    const links = await main.locator('a[href^="/books/"]').evaluateAll((els) =>
      els.map((el) => ({
        href: el.getAttribute('href') || '',
        title: (el.textContent || '').trim(),
      })),
    )
    for (const { href, title } of links) {
      const match = href.match(/^\/books\/(\d{13})(?:$|[?#])/)
      if (!match) continue
      const isbn13 = match[1]
      if (USED_ISBNS.has(isbn13) || seen.has(isbn13)) continue
      seen.add(isbn13)
      found.push({ isbn13, title })
      if (found.length >= count) return
    }
  }

  await collectFromPage()
  if (found.length < count) {
    const nextControl = main.locator('a, button').filter({ hasText: /next|page 2|^2$/i }).first()
    if ((await nextControl.count()) > 0 && (await nextControl.isVisible())) {
      await nextControl.click()
      await page.waitForTimeout(300)
      await collectFromPage()
    }
  }

  expect(found.length, `Expected at least ${count} unused seeded catalog books`).toBeGreaterThanOrEqual(count)
  return found.slice(0, count)
}

async function finishBookOnShelf(page, isbn13) {
  await page.goto(`/books/${isbn13}`)
  const main = page.getByRole('main')

  const findShelfSelect = async () => {
    const selects = main.locator('select')
    const count = await selects.count()
    for (let i = 0; i < count; i += 1) {
      const sel = selects.nth(i)
      if (!(await sel.isVisible())) continue
      const text = await sel.innerText().catch(() => '')
      if (/want.?to.?read|reading|finished|dnf|did not finish/i.test(text)) return sel
    }
    return null
  }

  await expect
    .poll(async () => {
      if (await findShelfSelect()) return true
      const addBtn = main.getByRole('button', { name: /add to (?:my )?(?:shelf|library)|track|shelve/i }).first()
      return (await addBtn.count()) > 0 && (await addBtn.isVisible())
    })
    .toBe(true)

  let select = await findShelfSelect()
  if (!select) {
    await main.getByRole('button', { name: /add to (?:my )?(?:shelf|library)|track|shelve/i }).first().click()
    await expect.poll(async () => (await findShelfSelect()) !== null).toBe(true)
    select = await findShelfSelect()
  }

  const options = await select.locator('option').evaluateAll((els) =>
    els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
  )
  const match =
    options.find((opt) => opt.value.toLowerCase() === 'finished') ||
    options.find((opt) => /^finished$/i.test(opt.label))
  expect(match, 'Expected Finished shelf status option').toBeTruthy()
  await select.selectOption(match.value)

  const form = select.locator('xpath=ancestor::form[1]')
  const scope = (await form.count()) > 0 ? form : main
  await formSubmitButton(scope).click()
  await page.waitForTimeout(350)
}

async function postReview(page, isbn13, { rating, text }) {
  await page.goto(`/books/${isbn13}`)
  const main = page.getByRole('main')

  const reviewToggle = main
    .getByRole('button', { name: /write a review|rate|add review|edit.*review|add rating|rating or review/i })
    .first()

  const findRatingControl = async () => {
    const selects = main.locator('select')
    const sCount = await selects.count()
    for (let i = 0; i < sCount; i += 1) {
      const sel = selects.nth(i)
      if (!(await sel.isVisible())) continue
      const meta = await getInputMeta(sel)
      if (/rating|\bstars?\b/i.test(meta)) return { kind: 'select', locator: sel }
    }
    const inputs = main.locator('input[type="number"], input[type="text"], input:not([type])')
    const iCount = await inputs.count()
    for (let i = 0; i < iCount; i += 1) {
      const inp = inputs.nth(i)
      if (!(await inp.isVisible())) continue
      const meta = await getInputMeta(inp)
      if (/rating|\bstars?\b/i.test(meta)) return { kind: 'input', locator: inp }
    }
    return null
  }

  await expect
    .poll(async () => {
      if (await findRatingControl()) return true
      return (await reviewToggle.count()) > 0 && (await reviewToggle.isVisible())
    })
    .toBe(true)

  if (!(await findRatingControl()) && (await reviewToggle.count()) > 0 && (await reviewToggle.isVisible())) {
    await reviewToggle.click()
    await expect.poll(async () => (await findRatingControl()) !== null).toBe(true)
  }

  const control = await findRatingControl()
  expect(control, 'Expected a visible rating control on /books/:isbn13').toBeTruthy()

  if (rating != null) {
    if (control.kind === 'select') {
      const options = await control.locator.locator('option').evaluateAll((els) =>
        els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
      )
      const targetNum = Number(rating)
      const match = options.find((o) => Number(o.value) === targetNum || o.label.includes(String(rating)))
      expect(match, `Expected rating option ${rating}`).toBeTruthy()
      await control.locator.selectOption(match.value)
    } else {
      await control.locator.fill(String(rating))
    }
  }

  const form = control.locator.locator('xpath=ancestor::form[1]')
  const scope = (await form.count()) > 0 ? form : main

  if (text != null) {
    const textareas = scope.locator('textarea')
    const tCount = await textareas.count()
    let reviewBox = null
    for (let i = 0; i < tCount; i += 1) {
      const ta = textareas.nth(i)
      if (!(await ta.isVisible())) continue
      const meta = await getInputMeta(ta)
      if (!/dnf|progress|reason|flag|warning|synopsis|description/i.test(meta)) {
        reviewBox = ta
        break
      }
    }
    expect(reviewBox, 'Expected a visible written review textarea').toBeTruthy()
    await reviewBox.fill(text)
  }

  await formSubmitButton(scope).click()
  await page.waitForTimeout(350)
}

async function findReviewContainer(page, reviewText) {
  const main = page.getByRole('main')
  await expect(main).toContainText(reviewText)
  const escaped = reviewText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const candidates = main.locator('li, article, tr, div').filter({ hasText: new RegExp(escaped) })
  const count = await candidates.count()
  for (let i = count - 1; i >= 0; i -= 1) {
    const candidate = candidates.nth(i)
    const flagBtn = candidate.locator('button:visible, summary:visible').filter({ hasText: /\bflag\b|report/i })
    if ((await flagBtn.count()) >= 1 && (await flagBtn.first().isVisible())) {
      return { container: candidate, flagBtn: flagBtn.first() }
    }
  }
  return null
}

async function findReasonInputIn(scope) {
  const candidates = scope.locator('textarea, input[type="text"], input:not([type])')
  const count = await candidates.count()
  for (let i = 0; i < count; i += 1) {
    const el = candidates.nth(i)
    if (!(await el.isVisible())) continue
    const meta = await getInputMeta(el)
    if (/reason|why|flag|moderat|note|details/i.test(meta) && !/dnf|search|tag|warning|review text/i.test(meta)) {
      return el
    }
  }
  // Fallback: single visible textarea or text input inside a dialog or flag form
  const visible = scope.locator('textarea, input[type="text"], input:not([type])')
  const vCount = await visible.count()
  for (let i = 0; i < vCount; i += 1) {
    const el = visible.nth(i)
    if (await el.isVisible()) return el
  }
  return null
}

async function submitFlagForReview(page, reviewText, reasonText) {
  const found = await findReviewContainer(page, reviewText)
  expect(found, `Expected a visible Flag control for review "${reviewText}"`).toBeTruthy()

  // Check if a flag reason input is already open inside the review container or if clicking Flag opens a form/dialog
  let scope = null
  const isSubmitInsideFlagForm = await found.flagBtn.evaluate((el) => {
    const form = el.closest('form')
    if (!form) return false
    return Boolean(form.querySelector('textarea, input[type="text"], input:not([type])'))
  })

  if (isSubmitInsideFlagForm) {
    scope = found.flagBtn.locator('xpath=ancestor::form[1]')
  } else {
    const alreadyOpenInput = await findReasonInputIn(found.container)
    if (!alreadyOpenInput) {
      await found.flagBtn.click()
      await page.waitForTimeout(250)
    }
    const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog')).first()
    if (await dialog.isVisible().catch(() => false)) {
      scope = dialog
    } else {
      const form = found.container.locator('form').first()
      scope = (await form.count()) > 0 ? form : found.container
    }
  }

  const reasonInput = await findReasonInputIn(scope)
  expect(reasonInput, 'Expected a visible flag reason input').toBeTruthy()
  await reasonInput.fill(reasonText)

  const submitBtn = scope
    .getByRole('button', { name: /submit flag|confirm flag|flag review|report|submit|flag/i })
    .first()
  if ((await submitBtn.count()) > 0 && (await submitBtn.isVisible())) {
    await submitBtn.click()
  } else {
    await formSubmitButton(scope).click()
  }
  await page.waitForTimeout(350)
  return { scope, reasonInput }
}

async function findModerationRow(page, needleText) {
  const main = page.getByRole('main')
  await expect(main).toContainText(needleText)
  const escaped = needleText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const candidates = main.locator('li, article, tr, section, div').filter({ hasText: new RegExp(escaped) })
  const count = await candidates.count()
  for (let i = count - 1; i >= 0; i -= 1) {
    const candidate = candidates.nth(i)
    const dismissBtn = candidate.getByRole('button', { name: /dismiss/i })
    const hideBtn = candidate.getByRole('button', { name: /hide/i })
    if ((await dismissBtn.count()) >= 1 && (await hideBtn.count()) >= 1) {
      return { row: candidate, dismissBtn: dismissBtn.first(), hideBtn: hideBtn.first() }
    }
  }
  return null
}

async function setGoalTargetForCurrentYear(page, targetValue) {
  await page.goto('/my-library')
  const main = page.getByRole('main')
  const findTarget = async () => {
    const candidates = main.locator('input[type="number"], input[type="text"], input:not([type])')
    const count = await candidates.count()
    for (let i = 0; i < count; i += 1) {
      const input = candidates.nth(i)
      if (!(await input.isVisible())) continue
      const meta = await getInputMeta(input)
      if (/target|goal|books|reads/i.test(meta) && !/year|search|tag/i.test(meta)) {
        return input
      }
    }
    return null
  }
  await expect.poll(async () => (await findTarget()) !== null).toBe(true)
  const targetInput = await findTarget()
  expect(targetInput, 'Expected annual reading goal target input on /my-library').toBeTruthy()
  await targetInput.fill(String(targetValue))
  const form = targetInput.locator('xpath=ancestor::form[1]')
  if ((await form.count()) > 0) {
    await formSubmitButton(form).click()
  } else {
    await main.getByRole('button', { name: /save.*goal|set.*goal/i }).first().click()
  }
  await page.waitForTimeout(350)
}

test.describe('@story-08 Review Flagging & Librarian Moderation', () => {
  test('/moderation is linked in nav only for librarians and rejects readers in both UI and server API', async ({ page }) => {
    // Reader does not see Moderation link in nav and gets an unauthorized state on /moderation
    await signIn(page, 'reader1@mylibrary.local')
    await expect(primaryNav(page).getByRole('link', { name: /moderation/i })).toHaveCount(0)

    const readerModResponses = []
    const readerResListener = (res) => {
      if (/moderat|flag/i.test(res.url())) readerModResponses.push(res.status())
    }
    page.on('response', readerResListener)
    await page.goto('/moderation')
    await page.waitForTimeout(400)
    page.off('response', readerResListener)

    const main = page.getByRole('main')
    await expect(main).toContainText(/forbidden|unauthorized|access denied|librarian|not allowed|permission/i)
    await expect(main.getByRole('button', { name: /dismiss|hide review/i })).toHaveCount(0)
    await signOut(page)

    // Librarian sees Moderation link in nav and can open /moderation
    let capturedModGetUrl = null
    const libReqListener = (req) => {
      if (req.method() === 'GET' && /\/api\/.*(?:moderat|flag)/i.test(req.url())) {
        capturedModGetUrl = req.url()
      }
    }
    page.on('request', libReqListener)
    await signIn(page, 'librarian@mylibrary.local')
    const modLink = primaryNav(page).getByRole('link', { name: /moderation/i })
    await expect(modLink).toBeVisible()
    await modLink.click()
    await expect(page).toHaveURL(/\/moderation(?:$|[?#])/)
    await page.waitForTimeout(400)
    page.off('request', libReqListener)
    await expect(main).not.toContainText(/404|not found/i)
    await signOut(page)

    // Direct API GET to moderation queue as reader1 must return 403
    if (capturedModGetUrl) {
      await signIn(page, 'reader1@mylibrary.local')
      const res = await page.request.get(capturedModGetUrl)
      expect(res.status(), `Expected 403 when reader calls ${capturedModGetUrl}`).toBe(403)
    }
  })

  test('flagging validates non-empty reason, blocks self-flag (400/403) and duplicate open flags (409), and librarian dismiss preserves public review', async ({ page }) => {
    await signIn(page, 'reader2@mylibrary.local')
    const [bookA] = await pickCleanSeededBooks(page, 1)
    const reviewText = 'Thoughtful review to test dismiss flow.'
    await postReview(page, bookA.isbn13, { rating: '4.00', text: reviewText })
    await signOut(page)

    // reader1 attempts blank flag -> rejected; then submits valid flag
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto(`/books/${bookA.isbn13}`)

    let blankStatus = null
    const blankResListener = (res) => {
      if (['POST', 'PUT', 'PATCH'].includes(res.request().method()) && /flag|moderat/i.test(res.url())) {
        blankStatus = res.status()
      }
    }
    page.on('response', blankResListener)
    const { reasonInput } = await submitFlagForReview(page, reviewText, '   ')
    page.off('response', blankResListener)

    const hasAlert = await page.getByRole('alert').first().isVisible().catch(() => false)
    const hasInvalid = (await reasonInput.getAttribute('aria-invalid')) === 'true'
    const nativeInvalid = await reasonInput.evaluate((el) => !el.checkValidity()).catch(() => false)
    expect(
      hasAlert || hasInvalid || nativeInvalid || [400, 422].includes(blankStatus),
      'Expected blank flag reason to be rejected with validation feedback',
    ).toBe(true)

    // Reload cleanly and submit valid flag while capturing exact POST request
    await page.goto(`/books/${bookA.isbn13}`)
    let capturedFlagReq = null
    const reqListener = (req) => {
      if (['POST', 'PUT', 'PATCH'].includes(req.method())) {
        const raw = req.postData() || ''
        if (/off-topic tangent/i.test(raw) || /flag/i.test(req.url())) {
          capturedFlagReq = { url: req.url(), method: req.method(), body: raw }
        }
      }
    }
    page.on('request', reqListener)
    await submitFlagForReview(page, reviewText, 'Off-topic tangent')
    page.off('request', reqListener)
    expect(capturedFlagReq, 'Expected a JSON mutation request when flagging a review').toBeTruthy()

    // Duplicate open flag by the same user must return 409
    const dupRes = await page.request.fetch(capturedFlagReq.url, {
      method: capturedFlagReq.method,
      headers: { 'Content-Type': 'application/json' },
      data: capturedFlagReq.body,
    })
    expect(dupRes.status(), 'Expected 409 Conflict on duplicate open flag by the same user').toBe(409)
    await signOut(page)

    // Self-flag check: reader2 (review author) sees no Flag button on own review and server rejects direct call (400 or 403)
    await signIn(page, 'reader2@mylibrary.local')
    await page.goto(`/books/${bookA.isbn13}`)
    const selfFlag = await findReviewContainer(page, reviewText)
    expect(selfFlag, 'Review author must not see a Flag button on their own review').toBeNull()

    const selfFlagRes = await page.request.fetch(capturedFlagReq.url, {
      method: capturedFlagReq.method,
      headers: { 'Content-Type': 'application/json' },
      data: capturedFlagReq.body,
    })
    expect([400, 403, 409], 'Expected server to reject self-flagging with 400, 403, or 409').toContain(selfFlagRes.status())
    await signOut(page)

    // Librarian opens /moderation, sees book link + review + reason, and dismisses the flag
    await signIn(page, 'librarian@mylibrary.local')
    await page.goto('/moderation')
    const main = page.getByRole('main')
    const modItem = await findModerationRow(page, reviewText)
    expect(modItem, 'Expected flagged review in /moderation queue').toBeTruthy()
    await expect(modItem.row).toContainText('Off-topic tangent')
    await expect(modItem.row.locator(`a[href="/books/${bookA.isbn13}"]`).first()).toBeVisible()

    await modItem.dismissBtn.click()
    await page.waitForTimeout(200)
    const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog')).first()
    if (await dialog.isVisible().catch(() => false)) {
      const dismissReason = await findReasonInputIn(dialog)
      if (dismissReason) await dismissReason.fill('No policy violation')
      await dialog.getByRole('button', { name: /dismiss|confirm|yes/i }).first().click()
    }
    await page.waitForTimeout(350)

    // Dismissed flag leaves queue and keeps review + rating public and unchanged
    await page.reload()
    await expect(main).not.toContainText('Off-topic tangent')

    await page.goto(`/books/${bookA.isbn13}`)
    await expect(main).toContainText(reviewText)
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)4(?:\.00?)?\s*(?:out of 5|\/\s*5|stars?|from\s+1\s+rating)|4\.00?(?!\d)/i)
    await expect(main).toContainText(/(?<!\d)1\s*rating(?!s)|\(1\)/i)
  })

  test('hiding a review requires confirmation + non-empty reason, immediately excludes its rating from /books and /catalog, blocks reader moderation (403), notifies author, and preserves shelf/goal', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')
    const [, bookB] = await pickCleanSeededBooks(page, 2)

    // Reader A rates 5.00
    await postReview(page, bookB.isbn13, { rating: '5.00', text: 'Reader A glowing review.' })
    await signOut(page)

    // Reader B finishes Book B on shelf, sets goal, and rates 1.00 with offending review
    await signIn(page, 'reader2@mylibrary.local')
    await finishBookOnShelf(page, bookB.isbn13)
    const offendingText = 'Reader B offending spam review.'
    await postReview(page, bookB.isbn13, { rating: '1.00', text: offendingText })

    // Verify public average is 3.00 (2 ratings) before moderation
    const main = page.getByRole('main')
    await page.reload()
    await expect(main).toContainText(/(?<!\d)3(?:\.00?)?\s*(?:out of 5|\/\s*5|stars?)|3\.00?(?!\d)/i)
    await expect(main).toContainText(/(?<!\d)2\s*ratings?|\(2\)/i)

    // Capture reader2's current-year finished count on /my-library before moderation
    await setGoalTargetForCurrentYear(page, 9)
    const goalMatchBefore = (await main.innerText()).match(/(?<!\d)(\d+)\s*(?:of|\/)\s*9(?!\d)/i)
    expect(goalMatchBefore, 'Expected annual reading goal progress for reader2 before moderation').toBeTruthy()
    const finishedCountBefore = Number(goalMatchBefore[1])
    expect(finishedCountBefore).toBeGreaterThanOrEqual(1)
    await signOut(page)

    // Reader A flags Reader B's offending review
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto(`/books/${bookB.isbn13}`)
    await submitFlagForReview(page, offendingText, 'Spam and abusive language')
    await signOut(page)

    // Librarian opens /moderation and clicks Hide Review -> confirmation dialog requires non-empty reason
    await signIn(page, 'librarian@mylibrary.local')
    await page.goto('/moderation')
    const modItem = await findModerationRow(page, offendingText)
    expect(modItem, 'Expected offending review in /moderation queue').toBeTruthy()
    await expect(modItem.row).toContainText('Spam and abusive language')

    await modItem.hideBtn.click()
    const dialog = page
      .getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .or(page.getByRole('alert').filter({ has: page.getByRole('button', { name: /hide|confirm|submit/i }) }))
      .or(
        main
          .locator('form')
          .filter({ has: page.getByRole('button', { name: /cancel/i }) })
          .filter({ has: page.getByRole('button', { name: /yes.*hide|confirm.*hide|hide.*review/i }) }),
      )
      .first()
    await expect(dialog, 'Expected a confirmation dialog when hiding a review').toBeVisible()

    const modReasonInput = await findReasonInputIn(dialog)
    expect(modReasonInput, 'Expected a moderation reason input inside the Hide Review dialog').toBeTruthy()

    // Blank moderation reason must be rejected without hiding the review
    let blankHideStatus = null
    const blankHideListener = (res) => {
      if (['POST', 'PUT', 'PATCH'].includes(res.request().method())) {
        blankHideStatus = res.status()
      }
    }
    page.on('response', blankHideListener)
    await modReasonInput.fill('   ')
    await dialog.getByRole('button', { name: /hide|confirm|submit/i }).first().click()
    await page.waitForTimeout(300)
    page.off('response', blankHideListener)

    const dialogStillOpen = await dialog.isVisible().catch(() => false)
    const hideAlert = await page.getByRole('alert').first().isVisible().catch(() => false)
    const hideInvalid = (await modReasonInput.getAttribute('aria-invalid')) === 'true'
    const hideNativeInvalid = await modReasonInput.evaluate((el) => !el.checkValidity()).catch(() => false)
    expect(
      dialogStillOpen || hideAlert || hideInvalid || hideNativeInvalid || [400, 422].includes(blankHideStatus),
      'Expected blank moderation reason to be rejected',
    ).toBe(true)

    // Submit valid moderation reason while capturing the hide mutation request
    if (!(await dialog.isVisible().catch(() => false))) {
      await modItem.hideBtn.click()
      await expect(dialog).toBeVisible()
    }
    let capturedHideReq = null
    const hideReqListener = (req) => {
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method())) {
        const raw = req.postData() || ''
        if (/violates community guidelines/i.test(raw) || /hide|moderat|flag/i.test(req.url())) {
          capturedHideReq = { url: req.url(), method: req.method(), body: raw }
        }
      }
    }
    page.on('request', hideReqListener)
    await modReasonInput.fill('Violates community guidelines')
    await dialog.getByRole('button', { name: /hide|confirm|submit/i }).first().click()
    await page.waitForTimeout(400)
    page.off('request', hideReqListener)
    expect(capturedHideReq, 'Expected a JSON mutation request when hiding a review').toBeTruthy()

    await page.reload()
    await expect(main).not.toContainText('Spam and abusive language')
    await signOut(page)

    // Reader A sees hidden review text removed and public average immediately updated to 5.00 (1 rating) on both /books and /catalog
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto(`/books/${bookB.isbn13}`)
    await expect(main).not.toContainText(offendingText)
    await expect(main).toContainText('Reader A glowing review.')
    const visibleNonSelectText = () =>
      main.evaluate((el) => {
        const clone = el.cloneNode(true)
        clone.querySelectorAll('select').forEach((s) => s.remove())
        return clone.textContent || ''
      })
    await expect.poll(visibleNonSelectText).toMatch(/(?<!\d)5(?:\.00?)?\s*(?:out of 5|\/\s*5|stars?)|5\.00?(?!\d)/i)
    await expect.poll(visibleNonSelectText).toMatch(/(?<!\d)1\s*rating(?!s)|\(1\)/i)
    await expect.poll(visibleNonSelectText).not.toMatch(/(?<!\d)3(?:\.00?)?\s*(?:out of 5|\/\s*5|stars?)|(?<!\d)3\.00?(?!\d)/i)
    await expect.poll(visibleNonSelectText).not.toMatch(/(?<!\d)2\s*ratings?|\(2\)/i)

    await page.goto('/catalog')
    const searchInput = main
      .getByRole('searchbox')
      .or(main.getByRole('textbox', { name: /search/i }))
      .or(main.getByPlaceholder(/search/i))
      .first()
    await expect(searchInput).toBeVisible()
    await searchInput.fill(bookB.isbn13)
    const searchForm = searchInput.locator('xpath=ancestor::form[1]')
    if ((await searchForm.count()) > 0) {
      const submit = formSubmitButton(searchForm)
      if ((await submit.count()) > 0 && (await submit.isVisible())) {
        await submit.click()
      } else {
        await searchInput.press('Enter')
      }
    } else {
      await searchInput.press('Enter')
    }
    await expect(main).toContainText(bookB.title)
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)5(?:\.00?)?\s*(?:out of 5|\/\s*5|stars?|from\s+1\s+rating)|5\.00?(?!\d)/i)
    await expect(main).toContainText(/(?<!\d)1\s*rating(?!s)|\(1\)/i)

    // Direct server replay of librarian hide mutation as reader1 must return 403
    const readerHideRes = await page.request.fetch(capturedHideReq.url, {
      method: capturedHideReq.method,
      headers: { 'Content-Type': 'application/json' },
      data: capturedHideReq.body,
    })
    expect(readerHideRes.status(), 'Expected 403 when reader invokes moderation hide endpoint').toBe(403)
    await signOut(page)

    // Author (reader2) sees clear moderation notice, cannot bypass moderation by editing, and keeps shelf + goal count
    await signIn(page, 'reader2@mylibrary.local')
    await page.goto(`/books/${bookB.isbn13}`)
    await expect(main).toContainText(/hidden|moderated|removed by moderation/i)

    // Anti-bypass check: if an Edit Review button is still offered to reader2, editing must NOT unhide the review
    const editReviewBtn = main.getByRole('button', { name: /edit.*review|edit.*rating/i }).first()
    if ((await editReviewBtn.count()) > 0 && (await editReviewBtn.isVisible()) && (await editReviewBtn.isEnabled())) {
      await editReviewBtn.click()
      await page.waitForTimeout(200)
      const editText = main.locator('textarea').first()
      if ((await editText.count()) > 0 && (await editText.isVisible()) && (await editText.isEnabled())) {
        await editText.fill('Attempted bypass edit after moderation.')
        const form = editText.locator('xpath=ancestor::form[1]')
        if ((await form.count()) > 0) {
          await formSubmitButton(form).click()
          await page.waitForTimeout(350)
        }
      }
      await signOut(page)
      await signIn(page, 'reader1@mylibrary.local')
      await page.goto(`/books/${bookB.isbn13}`)
      await expect(main).not.toContainText('Attempted bypass edit after moderation.')
      await expect(main).toContainText(/5\.00?(?!\d)/)
      await expect(main).toContainText(/(?<!\d)1\s*rating(?!s)|\(1\)/i)
      await signOut(page)
      await signIn(page, 'reader2@mylibrary.local')
    }

    // Verify shelf entry and annual reading goal finished count were NOT erased by review moderation
    await page.goto('/my-library')
    await expect(main).toContainText(bookB.title)
    await expect
      .poll(() => main.innerText())
      .toMatch(new RegExp(`(?<!\\d)${finishedCountBefore}\\s*(?:of|\\/)\\s*9(?!\\d)`, 'i'))
  })
})
