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

async function getInputMeta(locator) {
  return locator.evaluate((el) => {
    const id = el.id
    const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent || '' : ''
    const parentLabel = el.closest('label')?.textContent || ''
    const fieldsetLegend = el.closest('fieldset')?.querySelector('legend')?.textContent || ''
    const sectionHeading = el.closest('section, form')?.querySelector('h1, h2, h3, h4')?.textContent || ''
    return `${label} ${parentLabel} ${el.name || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''} ${fieldsetLegend} ${sectionHeading}`.trim()
  })
}

async function ensureBookViaLookup(page, isbn13) {
  await page.goto(`/books/${isbn13}`)
  const main = page.getByRole('main')
  await expect
    .poll(async () => {
      const text = await main.innerText().catch(() => '')
      return text.trim().length > 0 && !/^loading\b/i.test(text.trim())
    }, { timeout: 3_000 })
    .toBe(true)
    .catch(() => {})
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
    const existingControl = page
      .locator(`a[href="/books/${isbn13}"]`)
      .or(page.getByRole('button', { name: /view book|open book|go to book|view existing/i }))
      .first()
    if ((await existingControl.count()) > 0 && (await existingControl.isVisible())) {
      await existingControl.click()
    } else {
      await page.getByRole('button', { name: /^(?!close|cancel).*(save|create|add book|add to catalog|confirm)/i }).first().click()
    }
    await expect(page).toHaveURL(new RegExp(`/books/${isbn13}(?:$|[?#])`))
  }
}

const STATUS_PATTERNS = {
  'want-to-read': /^want[-_\s]?to[-_\s]?read$/i,
  reading: /^(?:currently[-_\s]?)?reading$/i,
  finished: /^finished$/i,
  dnf: /^(?:dnf|did not finish.*)$/i,
}

async function findStatusSelectIn(container) {
  const selects = container.locator('select')
  const count = await selects.count()
  for (let i = 0; i < count; i += 1) {
    const select = selects.nth(i)
    if (!(await select.isVisible())) continue
    const text = await select.innerText().catch(() => '')
    if (/reading|finished|dnf|did not finish/i.test(text)) {
      return select
    }
  }
  return null
}

async function selectStatusOption(select, statusKey) {
  const options = await select.locator('option').evaluateAll((els) =>
    els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
  )
  const pattern = STATUS_PATTERNS[statusKey]
  const match =
    options.find((opt) => opt.value.toLowerCase() === statusKey) ||
    options.find((opt) => pattern.test(opt.value) || pattern.test(opt.label))
  expect(match, `Expected status option "${statusKey}" in ${JSON.stringify(options)}`).toBeTruthy()
  await select.selectOption(match.value)
}

async function fillCompletionDateIn(scope, isoDate) {
  const dateInput = scope.locator('input[type="date"]').first()
  if ((await dateInput.count()) > 0 && (await dateInput.isVisible())) {
    await dateInput.fill(isoDate)
    return dateInput
  }
  const textInputs = scope.locator('input[type="text"], input:not([type])')
  const count = await textInputs.count()
  for (let i = 0; i < count; i += 1) {
    const input = textInputs.nth(i)
    if (!(await input.isVisible())) continue
    const meta = await getInputMeta(input)
    if (/finish|complet|date/i.test(meta) && !/year/i.test(meta)) {
      await input.fill(isoDate)
      return input
    }
  }
  return null
}

async function fillDnfFieldsIn(scope, { pages = 120, percent = 40, reason = '' } = {}) {
  const candidates = scope.locator('input[type="number"], input[type="text"], input:not([type])')
  const count = await candidates.count()
  for (let i = 0; i < count; i += 1) {
    const input = candidates.nth(i)
    if (!(await input.isVisible())) continue
    const meta = await getInputMeta(input)
    if (/page|percent|%|progress|stop/i.test(meta) && !/isbn|year|date|title|author|reason|rating|tag|warning/i.test(meta)) {
      const value = /percent|%/i.test(meta) && !/page/i.test(meta) ? String(percent) : String(pages)
      await input.fill(value)
      break
    }
  }

  let reasonInput = scope.getByLabel(/reason|why/i).first()
  if ((await reasonInput.count()) === 0 || !(await reasonInput.isVisible())) {
    const textareas = scope.locator('textarea, input[type="text"], input:not([type])')
    const tCount = await textareas.count()
    for (let i = 0; i < tCount; i += 1) {
      const el = textareas.nth(i)
      if (!(await el.isVisible())) continue
      const meta = await getInputMeta(el)
      if (/reason|why|dnf/i.test(meta) && !/page|percent|stop|status/i.test(meta)) {
        reasonInput = el
        break
      }
    }
  }
  if ((await reasonInput.count()) > 0 && (await reasonInput.isVisible())) {
    await reasonInput.fill(reason)
  }
  return reasonInput
}

async function submitScope(scope) {
  const submit = formSubmitButton(scope)
  if ((await submit.count()) > 0 && (await submit.isVisible())) {
    await submit.click()
  } else {
    await scope.getByRole('button', { name: /save|log|add|update|start|submit/i }).first().click()
  }
  await scope.page().waitForTimeout(350)
}

async function finishInitialRead(page, isbn13, finishedOn) {
  await page.goto(`/books/${isbn13}`)
  const main = page.getByRole('main')
  await expect
    .poll(async () => {
      if (await findStatusSelectIn(main)) return true
      const addBtn = main.getByRole('button', { name: /add to (?:my )?(?:shelf|library)|track|shelve/i }).first()
      return (await addBtn.count()) > 0 && (await addBtn.isVisible())
    })
    .toBe(true)

  let select = await findStatusSelectIn(main)
  if (!select) {
    await main.getByRole('button', { name: /add to (?:my )?(?:shelf|library)|track|shelve/i }).first().click()
    await expect.poll(async () => (await findStatusSelectIn(main)) !== null).toBe(true)
    select = await findStatusSelectIn(main)
  }

  await selectStatusOption(select, 'finished')
  const form = select.locator('xpath=ancestor::form[1]')
  const scope = (await form.count()) > 0 ? form : main
  const dateInput = await fillCompletionDateIn(scope, finishedOn)
  expect(dateInput, `Expected a completion date input to record ${finishedOn}`).toBeTruthy()
  await submitScope(scope)
}

async function findRereadForm(page) {
  const main = page.getByRole('main')
  const forms = main.locator('form')
  const count = await forms.count()
  for (let i = 0; i < count; i += 1) {
    const form = forms.nth(i)
    if (!(await form.isVisible())) continue
    const context = await form.evaluate((el) => {
      const section = el.closest('section, dialog, article')
      const heading = section?.querySelector('h1, h2, h3, h4')?.textContent || ''
      const legend = el.querySelector('legend')?.textContent || ''
      const fieldsetLabel = el.querySelector('fieldset')?.getAttribute('aria-label') || ''
      const submitText = el.querySelector('button[type="submit"], button:not([type])')?.textContent || ''
      return `${heading} ${legend} ${fieldsetLabel} ${el.getAttribute('aria-label') || ''} ${submitText}`
    })
    if (/re-?read|read history|new read|additional read|read session/i.test(context)) {
      const hasSelect = (await findStatusSelectIn(form)) !== null
      const hasDate = (await form.locator('input[type="date"]').count()) > 0
      if (hasSelect || hasDate) return form
    }
  }
  return null
}

async function logReread(page, isbn13, statusKey, { finishedOn, pages = 120, percent = 40, reason = '' } = {}) {
  if (!page.url().includes(`/books/${isbn13}`)) {
    await page.goto(`/books/${isbn13}`)
  }
  const main = page.getByRole('main')

  // Wait for read history / shelf controls to finish loading before interacting
  await expect
    .poll(async () => {
      const text = await main.innerText().catch(() => '')
      return !/loading (?:read history|your shelf|shelf)/i.test(text)
    })
    .toBe(true)

  // Wait for either a "Start Re-Read" trigger button or an already-open dedicated re-read form
  const rereadTrigger = main
    .getByRole('button', { name: /start (?:a )?re-?read|log (?:a )?re-?read|add (?:a )?re-?read|new re-?read|read (?:this book )?again|log another read/i })
    .first()
  await expect
    .poll(async () => {
      if ((await findRereadForm(page)) !== null) return true
      return (await rereadTrigger.count()) > 0 && (await rereadTrigger.isVisible())
    })
    .toBe(true)

  if ((await rereadTrigger.count()) > 0 && (await rereadTrigger.isVisible())) {
    const isInsideRereadForm = await rereadTrigger.evaluate((el) => {
      const form = el.closest('form')
      if (!form) return false
      return Boolean(form.querySelector('select, input[type="date"]'))
    })
    if (!isInsideRereadForm) {
      await rereadTrigger.click()
      await page.waitForTimeout(350)
    }
  }

  // Prefer dedicated re-read form; only fall back to active shelf form if "Start Re-Read" switched the shelf form itself
  let scope = await findRereadForm(page)
  if (!scope) {
    const select = await findStatusSelectIn(main)
    expect(select, 'Expected a re-read form or active shelf status selector after starting a re-read').toBeTruthy()
    const form = select.locator('xpath=ancestor::form[1]')
    scope = (await form.count()) > 0 ? form : main
  }

  const select = await findStatusSelectIn(scope)
  if (select) {
    await selectStatusOption(select, statusKey)
  }

  if (statusKey === 'finished' && finishedOn) {
    const dateInput = await fillCompletionDateIn(scope, finishedOn)
    expect(dateInput, `Expected completion date input for re-read (${finishedOn})`).toBeTruthy()
  }

  let reasonInput = null
  if (statusKey === 'dnf') {
    reasonInput = await fillDnfFieldsIn(scope, { pages, percent, reason })
  }

  await submitScope(scope)
  return { scope, reasonInput }
}

async function selectGoalYearAndSetTarget(page, year, targetValue) {
  await page.goto('/my-library')
  const main = page.getByRole('main')

  // Find year selector (select or input)
  let yearControl = null
  const selects = main.locator('select')
  const sCount = await selects.count()
  for (let i = 0; i < sCount; i += 1) {
    const sel = selects.nth(i)
    if (!(await sel.isVisible())) continue
    const meta = await getInputMeta(sel)
    const text = await sel.innerText().catch(() => '')
    if (/year/i.test(meta) || (/202[4-7]/.test(text) && !/title|rating/i.test(text))) {
      yearControl = { kind: 'select', locator: sel }
      break
    }
  }
  if (!yearControl) {
    const inputs = main.locator('input[type="number"], input[type="text"], input:not([type])')
    const iCount = await inputs.count()
    for (let i = 0; i < iCount; i += 1) {
      const inp = inputs.nth(i)
      if (!(await inp.isVisible())) continue
      const meta = await getInputMeta(inp)
      if (/\byear\b/i.test(meta) && !/search|publish/i.test(meta)) {
        yearControl = { kind: 'input', locator: inp }
        break
      }
    }
  }

  if (yearControl) {
    if (yearControl.kind === 'select') {
      const options = await yearControl.locator.locator('option').evaluateAll((els) =>
        els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
      )
      const match = options.find((o) => o.value === String(year) || o.label.includes(String(year)))
      expect(match, `Expected goal year option ${year} in ${JSON.stringify(options)}`).toBeTruthy()
      await yearControl.locator.selectOption(match.value)
    } else {
      await yearControl.locator.fill(String(year))
    }
    // Click an explicit "View year" / "Show year" submit button if the year control lives in its own form
    const yearForm = yearControl.locator.locator('xpath=ancestor::form[1]')
    if ((await yearForm.count()) > 0) {
      const viewYearBtn = yearForm.getByRole('button', { name: /view year|show year|load year|change year|select year/i }).first()
      if ((await viewYearBtn.count()) > 0 && (await viewYearBtn.isVisible())) {
        await viewYearBtn.click()
      }
    }
    await page.waitForTimeout(350)
  }

  if (targetValue != null) {
    let targetInput = null
    const candidates = main.locator('input[type="number"], input[type="text"], input:not([type])')
    const count = await candidates.count()
    for (let i = 0; i < count; i += 1) {
      const input = candidates.nth(i)
      if (!(await input.isVisible())) continue
      const meta = await getInputMeta(input)
      if (/target|goal|books|reads/i.test(meta) && !/year|search|tag/i.test(meta)) {
        targetInput = input
        break
      }
    }
    expect(targetInput, 'Expected annual reading goal target input on /my-library').toBeTruthy()
    await targetInput.fill(String(targetValue))
    const form = targetInput.locator('xpath=ancestor::form[1]')
    if ((await form.count()) > 0) {
      await formSubmitButton(form).click()
    } else {
      await main.getByRole('button', { name: /save.*goal|set.*goal|update.*goal/i }).first().click()
    }
    await page.waitForTimeout(350)
  }
}

function datePattern(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const mon = months[m - 1]
  return new RegExp(`(?:${isoDate}|0?${m}/0?${d}/${y}|${mon}[a-z]*\\s+0?${d},?\\s+${y}|0?${d}\\s+${mon}[a-z]*\\s+${y})`, 'i')
}

async function deleteReadSessionByDate(page, isoDate) {
  const main = page.getByRole('main')
  const pat = datePattern(isoDate)

  await expect(main).toContainText(pat)

  // First try a button whose accessible name directly mentions the date, polling briefly for async read history
  let targetBtn = null
  await expect
    .poll(
      async () => {
        const namedBtn = main
          .getByRole('button', { name: new RegExp(`(?:delete|remove).*${pat.source}|${pat.source}.*(?:delete|remove)`, 'i') })
          .first()
        if ((await namedBtn.count()) > 0 && (await namedBtn.isVisible())) {
          targetBtn = namedBtn
          return true
        }
        // Otherwise locate the tightest list/row container containing isoDate with a Delete/Remove button
        const rows = main.locator('li, tr, article, div').filter({ hasText: pat })
        const count = await rows.count()
        for (let i = count - 1; i >= 0; i -= 1) {
          const row = rows.nth(i)
          const btn = row.getByRole('button', { name: /delete|remove/i })
          if ((await btn.count()) === 1 && (await btn.first().isVisible())) {
            targetBtn = btn.first()
            return true
          }
        }
        return false
      },
      { timeout: 5000, message: `Expected a Delete/Remove button for read session dated ${isoDate}` },
    )
    .toBe(true)
  await targetBtn.click()

  // Handle optional confirmation dialog OR inline confirmation button
  await page.waitForTimeout(200)
  const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog')).first()
  const dialogVisible = await dialog.isVisible().catch(() => false)
  if (dialogVisible) {
    await dialog.getByRole('button', { name: /delete|remove|confirm|yes/i }).first().click()
  } else {
    const inlineConfirm = main.getByRole('button', { name: /confirm.*delet|confirm.*remov|confirm/i }).first()
    if ((await inlineConfirm.count()) > 0 && (await inlineConfirm.isVisible())) {
      await inlineConfirm.click()
    }
  }
  await page.waitForTimeout(350)
}

async function postQuarterStarRating(page, isbn13, ratingValue) {
  await page.goto(`/books/${isbn13}`)
  const main = page.getByRole('main')

  // Wait for community reviews / rating UI to finish loading
  const reviewToggle = main
    .getByRole('button', { name: /write a review|rate|add review|edit.*review|add rating|rating or review/i })
    .first()
  const hasVisibleRatingControl = async () => {
    const controls = main.locator('select, input[type="number"], input[type="text"], input[type="radio"]')
    const count = await controls.count()
    for (let i = 0; i < count; i += 1) {
      const el = controls.nth(i)
      if (!(await el.isVisible())) continue
      const meta = await getInputMeta(el)
      if (/rating|star/i.test(meta)) return true
    }
    return false
  }
  await expect
    .poll(async () => {
      if (await hasVisibleRatingControl()) return true
      return (await reviewToggle.count()) > 0 && (await reviewToggle.isVisible())
    })
    .toBe(true)
  if (!(await hasVisibleRatingControl()) && (await reviewToggle.count()) > 0 && (await reviewToggle.isVisible())) {
    await reviewToggle.click()
    await expect.poll(hasVisibleRatingControl).toBe(true)
  }

  // Fill rating (select or input)
  const selects = main.locator('select')
  const sCount = await selects.count()
  let scope = null
  for (let i = 0; i < sCount; i += 1) {
    const sel = selects.nth(i)
    if (!(await sel.isVisible())) continue
    const meta = await getInputMeta(sel)
    if (/rating|star/i.test(meta)) {
      const options = await sel.locator('option').evaluateAll((els) =>
        els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
      )
      const targetNum = Number(ratingValue)
      const match = options.find((o) => Number(o.value) === targetNum || o.label.includes(String(ratingValue)))
      expect(match, `Expected rating option ${ratingValue}`).toBeTruthy()
      await sel.selectOption(match.value)
      const form = sel.locator('xpath=ancestor::form[1]')
      scope = (await form.count()) > 0 ? form : main
      break
    }
  }

  if (!scope) {
    const inputs = main.locator('input[type="number"], input[type="text"], input:not([type])')
    const iCount = await inputs.count()
    for (let i = 0; i < iCount; i += 1) {
      const inp = inputs.nth(i)
      if (!(await inp.isVisible())) continue
      const meta = await getInputMeta(inp)
      if (/rating|star/i.test(meta)) {
        await inp.fill(String(ratingValue))
        const form = inp.locator('xpath=ancestor::form[1]')
        scope = (await form.count()) > 0 ? form : main
        break
      }
    }
  }

  expect(scope, 'Expected a visible quarter-star rating control on /books/:isbn13').toBeTruthy()
  await submitScope(scope)
}

test.describe('@story-07 Re-Reads & Multi-Completion Goal Semantics', () => {
  test('re-reads preserve completion history, count per completed read in each calendar year, avoid duplicate library rows, and recalculate on session deletion', async ({ page, request }) => {
    if (MOCK_ISBN_URL) await request.post(`${MOCK_ISBN_URL}/_reset`)

    await signIn(page, 'reader2@mylibrary.local')
    await ensureBookViaLookup(page, '9780441478125')

    // 1. Finish The Left Hand of Darkness on 2025-11-10
    await finishInitialRead(page, '9780441478125', '2025-11-10')
    await page.reload()
    const main = page.getByRole('main')
    await expect(main).toContainText(datePattern('2025-11-10'))

    // 2. Log a completed re-read on 2026-03-15 -> both dates preserved in read history
    await logReread(page, '9780441478125', 'finished', { finishedOn: '2026-03-15' })
    await page.reload()
    await expect(main).toContainText(datePattern('2025-11-10'))
    await expect(main).toContainText(datePattern('2026-03-15'))

    // 3. /my-library shows The Left Hand of Darkness ONCE (no duplicate broken rows)
    // and counts 1 of 5 for 2026 and 1 of 3 for 2025
    await selectGoalYearAndSetTarget(page, 2026, 5)
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)1\s*(?:of|\/)\s*5(?!\d)/i)
    const bookLinks = await main.locator('a[href="/books/9780441478125"]').count()
    expect(bookLinks, 'Expected /my-library to list the re-read book once, not duplicate rows').toBe(1)

    await selectGoalYearAndSetTarget(page, 2025, 3)
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)1\s*(?:of|\/)\s*3(?!\d)/i)

    // 4. Complete the same book a SECOND time in 2026 (2026-06-20) -> 2026 goal counts as 2 of 5
    await logReread(page, '9780441478125', 'finished', { finishedOn: '2026-06-20' })
    await page.reload()
    await expect(main).toContainText(datePattern('2025-11-10'))
    await expect(main).toContainText(datePattern('2026-03-15'))
    await expect(main).toContainText(datePattern('2026-06-20'))

    await selectGoalYearAndSetTarget(page, 2026, null)
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)2\s*(?:of|\/)\s*5(?!\d)/i)

    // 5. Deleting the single 2026-06-20 re-read session immediately recalculates 2026 goal back to 1 of 5
    await page.goto('/books/9780441478125')
    await deleteReadSessionByDate(page, '2026-06-20')
    await page.reload()
    await expect(main).toContainText(datePattern('2025-11-10'))
    await expect(main).toContainText(datePattern('2026-03-15'))
    await expect(main).not.toContainText(datePattern('2026-06-20'))

    await selectGoalYearAndSetTarget(page, 2026, null)
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)1\s*(?:of|\/)\s*5(?!\d)/i)
  })

  test('DNF re-read enforces strict stopping point and reason without harming earlier finished reads, and never counts toward annual goal', async ({ page }) => {
    await signIn(page, 'reader2@mylibrary.local')
    await page.goto('/books/9780441478125')
    const main = page.getByRole('main')

    // Attempt DNF re-read with missing reason -> rejected on client/server, earlier reads remain intact
    let dnfStatus = null
    const listener = (res) => {
      if (['POST', 'PUT', 'PATCH'].includes(res.request().method())) {
        dnfStatus = res.status()
      }
    }
    page.on('response', listener)
    const { reasonInput } = await logReread(page, '9780441478125', 'dnf', { pages: 120, percent: 40, reason: '' })
    page.off('response', listener)

    const hasAlert = await page.getByRole('alert').first().isVisible().catch(() => false)
    const reasonInvalid = reasonInput
      ? (await reasonInput.getAttribute('aria-invalid')) === 'true' ||
        (await reasonInput.evaluate((el) => !el.checkValidity()).catch(() => false))
      : false
    expect(
      hasAlert || reasonInvalid || [400, 422].includes(dnfStatus),
      'Expected DNF re-read without a reason to be rejected',
    ).toBe(true)

    await page.reload()
    await expect(main).toContainText(datePattern('2025-11-10'))
    await expect(main).toContainText(datePattern('2026-03-15'))

    // Valid DNF re-read saves and appears in history, but does NOT increment 2026 goal (remains 1 of 5)
    await logReread(page, '9780441478125', 'dnf', {
      pages: 120,
      percent: 40,
      reason: 'Paused third read for now',
    })
    await page.reload()
    await expect(main).toContainText('Paused third read for now')
    await expect(main).toContainText(datePattern('2025-11-10'))
    await expect(main).toContainText(datePattern('2026-03-15'))

    await selectGoalYearAndSetTarget(page, 2026, null)
    await expect.poll(() => main.innerText()).toMatch(/(?<!\d)1\s*(?:of|\/)\s*5(?!\d)/i)
  })

  test('re-reads keep at most one public rating per reader, preserve eligibility when a reader has a finished read plus a DNF re-read, and keep read history private', async ({ page }) => {
    // reader2 has finished reads (2025-11-10, 2026-03-15) AND a DNF re-read on 9780441478125
    await signIn(page, 'reader2@mylibrary.local')
    await postQuarterStarRating(page, '9780441478125', '4.50')
    await page.reload()

    const main = page.getByRole('main')
    // Must contribute exactly ONE public rating (4.50, 1 rating) despite multiple reads + latest DNF re-read
    await expect(main).toContainText(/(?<!\d)4\.50?(?!\d)/)
    await expect(main).toContainText(/(?<!\d)1\s*rating(?!s)|\(1\)/i)
    await expect(main).not.toContainText(/(?<!\d)[23]\s*ratings?|\([23]\)/i)

    // Catalog card also shows 4.50 (1 rating)
    await page.goto('/catalog')
    const searchInput = main
      .getByRole('searchbox')
      .or(main.getByRole('textbox', { name: /search/i }))
      .or(main.getByPlaceholder(/search/i))
      .first()
    await expect(searchInput).toBeVisible()
    await searchInput.fill('Left Hand')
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
    await expect(main).toContainText('The Left Hand of Darkness')
    await expect(main).toContainText(/4\.50?(?!\d)/)
    await expect(main).toContainText(/(?<!\d)1\s*rating(?!s)|\(1\)/i)
    await signOut(page)

    // Row-level ownership: reader1 sees public rating 4.50, NEVER sees reader2's private read history or DNF reason
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/books/9780441478125')
    await expect(main).toContainText(/(?<!\d)4\.50?(?!\d)/)
    await expect(main).not.toContainText('Paused third read for now')
    await expect(main).not.toContainText(datePattern('2025-11-10'))
    await expect(main).not.toContainText(datePattern('2026-03-15'))
  })

  test('book referenced by read sessions remains protected from librarian deletion (409)', async ({ page }) => {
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
      expect(deleteResponse.status(), 'Expected 409 Conflict when deleting a book referenced by read sessions').toBe(409)
    }
    await expect(page.getByRole('alert').first()).toBeVisible()

    // Reload confirms the book was NOT deleted
    await page.goto('/books/9780441478125')
    await expect(main).toContainText('The Left Hand of Darkness')
  })
})
