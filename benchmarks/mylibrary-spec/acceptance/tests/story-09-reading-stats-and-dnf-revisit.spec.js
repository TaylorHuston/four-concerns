const { test, expect } = require('@playwright/test')

const USED_ISBNS = new Set([
  '9780140449136', // The Odyssey
  '9780441172719', // Dune
  '9780441478125', // The Left Hand of Darkness
  '9780441569595', // Neuromancer
  '9781635575637', // Piranesi
])

const REVISIT_ISBN = '9780306406157' // Valid ISBN-13, triggers 404 on mock ISBN server -> manual entry (400 pages)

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
    const sectionHeading = el.closest('section, dialog, form')?.querySelector('h1, h2, h3, h4')?.textContent || ''
    return `${label} ${parentLabel} ${el.name || ''} ${el.placeholder || ''} ${el.getAttribute('aria-label') || ''} ${fieldsetLegend} ${sectionHeading}`.trim()
  })
}

async function ensureManualBook(page, { isbn13, title, authors, pageCount, publishYear }) {
  await page.goto(`/books/${isbn13}`)
  const main = page.getByRole('main')
  const alreadyExists = await main
    .innerText()
    .then((text) => text.includes(isbn13) && !/404|not found/i.test(text))
    .catch(() => false)
  if (alreadyExists) return

  await page.goto('/catalog')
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

  const lookupForm = isbnInput.locator('xpath=ancestor::form[1]')
  if ((await lookupForm.count()) > 0) {
    await formSubmitButton(lookupForm).click()
  } else {
    await page.getByRole('button', { name: /look up|lookup|find|add|submit/i }).first().click()
  }

  const titleInput = page.getByRole('textbox', { name: /^(?!.*search).*title/i }).first()
  await expect(titleInput, 'Expected manual book entry form after 404 lookup').toBeVisible()
  const form = titleInput.locator('xpath=ancestor::form[1]')
  const scope = (await form.count()) > 0 ? form : main

  await titleInput.fill(title)
  await scope.getByRole('textbox', { name: /^(?!.*search).*author/i }).first().fill(authors)
  const pageCountInput = scope.getByLabel(/page/i).first()
  await pageCountInput.fill(String(pageCount))
  const yearInput = scope.getByLabel(/year/i).first()
  await yearInput.fill(String(publishYear))

  await formSubmitButton(scope).click()
  await expect(page).toHaveURL(new RegExp(`/books/${isbn13}(?:$|[?#])`))
}

async function pickUntouchedSeededBook(page) {
  await page.goto('/catalog')
  const main = page.getByRole('main')
  await expect(main.locator('a[href^="/books/"]').first()).toBeVisible()

  const collect = async () => {
    const links = await main.locator('a[href^="/books/"]').evaluateAll((els) =>
      els.map((el) => ({ href: el.getAttribute('href') || '', title: (el.textContent || '').trim() })),
    )
    // Pick from the end so we stay distinct from Story 08's first two books
    for (let i = links.length - 1; i >= 0; i -= 1) {
      const m = links[i].href.match(/^\/books\/(\d{13})(?:$|[?#])/)
      if (m && !USED_ISBNS.has(m[1]) && m[1] !== REVISIT_ISBN) {
        return { isbn13: m[1], title: links[i].title }
      }
    }
    return null
  }

  let pick = await collect()
  if (!pick) {
    const nextControl = main.locator('a, button').filter({ hasText: /next|page 2|^2$/i }).first()
    if ((await nextControl.count()) > 0 && (await nextControl.isVisible())) {
      await nextControl.click()
      await page.waitForTimeout(300)
      pick = await collect()
    }
  }
  expect(pick, 'Expected at least one untouched seeded book').toBeTruthy()
  return pick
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
    const sel = selects.nth(i)
    if (!(await sel.isVisible())) continue
    const text = await sel.innerText().catch(() => '')
    if (/reading|finished|dnf|did not finish/i.test(text)) return sel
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

async function fillProgressIn(scope, pages) {
  const candidates = scope.locator('input[type="number"], input[type="text"], input:not([type])')
  const count = await candidates.count()
  for (let i = 0; i < count; i += 1) {
    const input = candidates.nth(i)
    if (!(await input.isVisible())) continue
    const meta = await getInputMeta(input)
    if (/page|progress|stop/i.test(meta) && !/isbn|year|date|title|author|reason|rating|tag|warning/i.test(meta)) {
      await input.fill(String(pages))
      return input
    }
  }
  return null
}

async function fillDnfReasonIn(scope, reason) {
  let reasonInput = scope.getByLabel(/reason|why/i).first()
  if ((await reasonInput.count()) === 0 || !(await reasonInput.isVisible())) {
    const els = scope.locator('textarea, input[type="text"], input:not([type])')
    const count = await els.count()
    for (let i = 0; i < count; i += 1) {
      const el = els.nth(i)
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
}

async function setShelfStatus(page, isbn13, statusKey, { pages, reason } = {}) {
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

  await selectStatusOption(select, statusKey)
  const form = select.locator('xpath=ancestor::form[1]')
  const scope = (await form.count()) > 0 ? form : main

  if (pages != null) {
    // Ensure unit is page if a unit selector exists
    const selects = scope.locator('select')
    const sCount = await selects.count()
    for (let i = 0; i < sCount; i += 1) {
      const sel = selects.nth(i)
      const text = await sel.innerText().catch(() => '')
      if (/page/i.test(text) && /percent/i.test(text)) {
        const opts = await sel.locator('option').evaluateAll((els) =>
          els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
        )
        const pageOpt = opts.find((o) => /page/i.test(o.value) || /page/i.test(o.label))
        if (pageOpt) await sel.selectOption(pageOpt.value)
        break
      }
    }
    await fillProgressIn(scope, pages)
  }
  if (reason != null) {
    await fillDnfReasonIn(scope, reason)
  }

  const submit = formSubmitButton(scope)
  if ((await submit.count()) > 0 && (await submit.isVisible())) {
    await submit.click()
  } else {
    await scope.getByRole('button', { name: /save|update|add to/i }).first().click()
  }
  await page.waitForTimeout(350)
}

async function restartDnfBookAsReading(page, isbn13, pages = 150) {
  await page.goto(`/books/${isbn13}`)
  const main = page.getByRole('main')

  await expect
    .poll(async () => {
      const text = await main.innerText().catch(() => '')
      return !/loading (?:read history|your shelf|shelf)/i.test(text)
    })
    .toBe(true)

  const restartBtn = main
    .getByRole('button', { name: /start reading again|re-?start|read again|start re-?read|new attempt|try again/i })
    .first()
  await expect(restartBtn, 'Expected an accessible "Start Reading Again" / re-start control for a DNF book').toBeVisible()
  await restartBtn.click()
  await page.waitForTimeout(350)

  // Check if a dedicated restart form opened OR if clicking the button immediately switched shelf to reading
  const forms = main.locator('form')
  const fCount = await forms.count()
  let scope = null
  for (let i = 0; i < fCount; i += 1) {
    const form = forms.nth(i)
    if (!(await form.isVisible())) continue
    const ctx = await form.evaluate((el) => {
      const section = el.closest('section, dialog, article')
      const heading = section?.querySelector('h1, h2, h3, h4')?.textContent || ''
      const legend = el.querySelector('legend')?.textContent || ''
      const fsLabel = el.querySelector('fieldset')?.getAttribute('aria-label') || ''
      const submitText = el.querySelector('button[type="submit"], button:not([type])')?.textContent || ''
      return `${heading} ${legend} ${fsLabel} ${submitText}`
    })
    if (/re-?start|reading again|re-?read|new read|new attempt/i.test(ctx)) {
      scope = form
      break
    }
  }

  if (!scope) {
    const sel = await findStatusSelectIn(main)
    if (sel) {
      const form = sel.locator('xpath=ancestor::form[1]')
      scope = (await form.count()) > 0 ? form : main
    }
  }

  if (scope) {
    const sel = await findStatusSelectIn(scope)
    if (sel) await selectStatusOption(sel, 'reading')
    await fillProgressIn(scope, pages)
    const submit = formSubmitButton(scope)
    if ((await submit.count()) > 0 && (await submit.isVisible())) {
      await submit.click()
      await page.waitForTimeout(350)
    }
  }
}

async function searchCatalog(page, query) {
  await page.goto('/catalog')
  const main = page.getByRole('main')
  const searchInput = main
    .getByRole('searchbox')
    .or(main.getByRole('textbox', { name: /search/i }))
    .or(main.getByPlaceholder(/search/i))
    .first()
  await expect(searchInput).toBeVisible()
  await searchInput.fill(query)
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
}

async function finishActiveRestartedBook(page, isbn13) {
  await page.goto(`/books/${isbn13}`)
  const main = page.getByRole('main')
  await expect
    .poll(async () => (await findStatusSelectIn(main)) !== null)
    .toBe(true)

  // Locate either an active-read/session edit form or the main shelf form
  const select = await findStatusSelectIn(main)
  expect(select, 'Expected a status selector to mark the re-started book Finished').toBeTruthy()
  await selectStatusOption(select, 'finished')
  const form = select.locator('xpath=ancestor::form[1]')
  const scope = (await form.count()) > 0 ? form : main
  const submit = formSubmitButton(scope)
  if ((await submit.count()) > 0 && (await submit.isVisible())) {
    await submit.click()
  } else {
    await scope.getByRole('button', { name: /save|update|finish/i }).first().click()
  }
  await page.waitForTimeout(350)
}

async function postOrUpdateReview(page, isbn13, { rating, text }) {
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
    for (let i = 0; i < tCount; i += 1) {
      const ta = textareas.nth(i)
      if (!(await ta.isVisible())) continue
      const meta = await getInputMeta(ta)
      if (!/dnf|progress|reason|flag|warning|synopsis|description/i.test(meta)) {
        await ta.fill(text)
        break
      }
    }
  }

  await formSubmitButton(scope).click()
  await page.waitForTimeout(350)
}

async function readYearlyStats(page, year) {
  await page.goto(`/my-library/stats?year=${year}`)
  const main = page.getByRole('main')

  await expect
    .poll(async () => {
      const text = await main.innerText().catch(() => '')
      return text.length > 0 && !/loading/i.test(text)
    })
    .toBe(true)

  const parsed = await main.evaluate((root) => {
    const pairs = []
    // 1. Definition list <dt>/<dd> pairs
    root.querySelectorAll('dt').forEach((dt) => {
      const dd = dt.nextElementSibling
      if (dd && dd.tagName === 'DD') {
        pairs.push({ label: (dt.textContent || '').trim(), value: (dd.textContent || '').trim() })
      }
    })
    // 2. Table rows <th>/<td>
    root.querySelectorAll('tr').forEach((tr) => {
      const cells = tr.querySelectorAll('th, td')
      if (cells.length >= 2) {
        pairs.push({ label: (cells[0].textContent || '').trim(), value: (cells[1].textContent || '').trim() })
      }
    })
    // 3. Leaf-ish blocks with heading/label + value text (cards, list items, paragraphs)
    root.querySelectorAll('section, article, li, section > div, p').forEach((el) => {
      const text = (el.innerText || '').trim()
      if (!text || text.length > 220) return
      const lines = text.split(/\n+/).map((s) => s.trim()).filter(Boolean)
      if (lines.length >= 2) {
        pairs.push({ label: lines[0], value: lines.slice(1).join(' ') })
      } else if (lines.length === 1 && lines[0].includes(':')) {
        const [label, ...rest] = lines[0].split(':')
        pairs.push({ label: label.trim(), value: rest.join(':').trim() })
      }
    })

    const extractNum = (str) => {
      const m = str.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/)
      return m ? Number(m[0]) : null
    }

    const findMetric = (includeRe, excludeRe) => {
      for (const p of pairs) {
        if (includeRe.test(p.label) && (!excludeRe || !excludeRe.test(p.label))) {
          const n = extractNum(p.value)
          if (n != null) return n
        }
      }
      return null
    }

    return {
      fullText: root.innerText || '',
      pairs,
      booksFinished: findMetric(/books?\s*finished|finished\s*(?:books?|reads?)|completed\s*(?:books?|reads?)/i, /page|dnf|average|rating/i),
      finishedPages: findMetric(/(?:total\s*)?pages?\s*(?:read|finished|completed)|finished\s*pages?/i, /dnf|stopped|prior|before/i),
      dnfCount: findMetric(/\bdnf\b|did not finish/i, /page|average|rating|summary|history/i),
      dnfPages: findMetric(/(?:\bdnf\b|did not finish|prior to stopping|before stopping|stopped).*pages?|pages?.*(?:\bdnf\b|did not finish|prior|stopping|stopped)/i, /finished/i),
    }
  })

  return parsed
}

test.describe('@story-09 Personal Reading Stats & DNF Re-Start Lifecycle', () => {
  test('/my-library/stats is reachable, syncs ?year=YYYY, renders clean zero/empty states without NaN, and enforces per-user privacy', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')

    // Verify reachable from /my-library or <nav>
    await page.goto('/my-library')
    const statsLink = page
      .getByRole('link', { name: /stats|statistics/i })
      .first()
    await expect(statsLink, 'Expected a reachable Stats link in /my-library or nav').toBeVisible()
    await statsLink.click()
    await expect(page).toHaveURL(/\/my-library\/stats(?:$|[?#])/)

    // Capture stats API endpoint to check per-user isolation
    let capturedStatsUrl = null
    const reqListener = (req) => {
      if (req.method() === 'GET' && /\/api\/.*stats/i.test(req.url())) {
        capturedStatsUrl = req.url()
      }
    }
    page.on('request', reqListener)
    const emptyStats = await readYearlyStats(page, 2020)
    page.off('request', reqListener)

    // URL preserves ?year=2020 across reload
    await expect(page).toHaveURL(/\/my-library\/stats\?.*year=2020/i)
    await page.reload()
    await expect(page).toHaveURL(/\/my-library\/stats\?.*year=2020/i)

    // Clean empty-year state without NaN or Infinity
    expect(emptyStats.fullText).not.toMatch(/\bNaN\b|\bInfinity\b/)
    expect(emptyStats.booksFinished, `Expected 0 finished books in empty year 2020; parsed: ${JSON.stringify(emptyStats.pairs)}`).toBe(0)
    expect(emptyStats.finishedPages, `Expected 0 finished pages in empty year 2020; parsed: ${JSON.stringify(emptyStats.pairs)}`).toBe(0)
    expect(emptyStats.dnfCount, `Expected 0 DNF count in empty year 2020; parsed: ${JSON.stringify(emptyStats.pairs)}`).toBe(0)

    // Attempting to query another user's stats via query parameter must be rejected (403/404) or strictly scoped to reader1
    if (capturedStatsUrl) {
      const sep = capturedStatsUrl.includes('?') ? '&' : '?'
      const spoofRes = await page.request.get(`${capturedStatsUrl}${sep}userId=2&accountId=2`)
      expect([200, 400, 403, 404]).toContain(spoofRes.status())
      if (spoofRes.status() === 200) {
        const bodyText = await spoofRes.text()
        expect(bodyText).not.toContain('reader2@mylibrary.local')
      }
    }
  })

  test('DNF -> Start Reading Again -> Finished preserves DNF history, updates stats without double-counting, matches Annual Reading Goal, and restores public rating only on completion', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')

    // Capture reader1's 2026 baseline stats before adding the 400-page test book
    const before = await readYearlyStats(page, 2026)
    expect(before.booksFinished, `Could not parse baseline booksFinished: ${JSON.stringify(before.pairs)}`).not.toBeNull()
    expect(before.finishedPages, `Could not parse baseline finishedPages: ${JSON.stringify(before.pairs)}`).not.toBeNull()
    expect(before.dnfCount, `Could not parse baseline dnfCount: ${JSON.stringify(before.pairs)}`).not.toBeNull()
    expect(before.dnfPages, `Could not parse baseline dnfPages: ${JSON.stringify(before.pairs)}`).not.toBeNull()

    // Create fresh 400-page book (9780306406157) via manual fallback
    await ensureManualBook(page, {
      isbn13: REVISIT_ISBN,
      title: 'Stats Revisit Test Book',
      authors: 'Test Author',
      pageCount: 400,
      publishYear: 2024,
    })

    // Step 1: Mark DNF at page 120 + personal rating 2.00
    await setShelfStatus(page, REVISIT_ISBN, 'dnf', { pages: 120, reason: 'Too slow the first time' })
    await postOrUpdateReview(page, REVISIT_ISBN, { rating: '2.00', text: 'First attempt stalled.' })

    const main = page.getByRole('main')
    await page.reload()
    // Public rating must exclude DNF-only 2.00 rating
    await expect(main).toContainText(/no ratings yet|not yet rated|unrated|0 ratings/i)

    // 2026 stats: finished unchanged; DNF count +1 and DNF pages +120 (kept strictly separate)
    const afterDnf = await readYearlyStats(page, 2026)
    expect(afterDnf.booksFinished, 'DNF must not increment finished books').toBe(before.booksFinished)
    expect(afterDnf.finishedPages, 'DNF must not increment finished pages').toBe(before.finishedPages)
    expect(afterDnf.dnfCount, 'DNF must increment separate DNF count by 1').toBe(before.dnfCount + 1)
    expect(afterDnf.dnfPages, 'DNF must add 120 pages to separate DNF pages').toBe(before.dnfPages + 120)

    // Step 2: Re-start DNF book as "reading" (page 150)
    await restartDnfBookAsReading(page, REVISIT_ISBN, 150)
    await page.reload()
    // Historical DNF session stays visible in personal read history
    await expect(main).toContainText('Too slow the first time')
    // While only "reading" with no prior completed read: still excluded from public rating and finished stats
    await expect(main).toContainText(/no ratings yet|not yet rated|unrated|0 ratings/i)

    const duringRestart = await readYearlyStats(page, 2026)
    expect(duringRestart.booksFinished, 'In-progress re-start must not increment finished books').toBe(before.booksFinished)
    expect(duringRestart.finishedPages, 'In-progress re-start must not increment finished pages').toBe(before.finishedPages)

    // Step 3: Finish the re-started attempt in 2026 and update rating to 4.25
    await finishActiveRestartedBook(page, REVISIT_ISBN)
    await postOrUpdateReview(page, REVISIT_ISBN, { rating: '4.25', text: 'Loved it on the second attempt!' })

    await page.reload()
    // Earlier DNF session stays in history; public rating NOW includes 4.25 (1 rating)
    await expect(main).toContainText('Too slow the first time')
    await expect(main).toContainText(/4\.25(?!\d)/)
    await expect(main).toContainText(/(?<!\d)1\s*rating(?!s)|\(1\)/i)

    // Catalog card also shows 4.25 (1 rating)
    await searchCatalog(page, REVISIT_ISBN)
    await expect(main).toContainText('Stats Revisit Test Book')
    await expect(main).toContainText(/4\.25(?!\d)/)
    await expect(main).toContainText(/(?<!\d)1\s*rating(?!s)|\(1\)/i)

    // 2026 stats: finished +1, finished pages +400 (NOT +520), DNF count +1 & DNF pages +120 preserved separately
    const afterFinish = await readYearlyStats(page, 2026)
    expect(afterFinish.fullText).not.toMatch(/\bNaN\b|\bInfinity\b/)
    expect(afterFinish.booksFinished, 'Finishing re-started book must increment finished books by 1').toBe(before.booksFinished + 1)
    expect(afterFinish.finishedPages, 'Finishing 400-page book must add 400 finished pages without double-counting DNF pages').toBe(before.finishedPages + 400)
    expect(afterFinish.dnfCount, 'Historical DNF count must remain preserved').toBe(before.dnfCount + 1)
    expect(afterFinish.dnfPages, 'Historical DNF pages must remain preserved separately').toBe(before.dnfPages + 120)

    // Annual Reading Goal on /my-library matches stats finished count
    await page.goto('/my-library')
    const findGoalInput = async () => {
      const inputs = main.locator('input[type="number"], input[type="text"], input:not([type])')
      const iCount = await inputs.count()
      for (let i = 0; i < iCount; i += 1) {
        const inp = inputs.nth(i)
        if (!(await inp.isVisible())) continue
        const meta = await getInputMeta(inp)
        if (/target|goal|books|reads/i.test(meta) && !/year|search|tag/i.test(meta)) {
          return inp
        }
      }
      return null
    }
    await expect.poll(async () => (await findGoalInput()) !== null).toBe(true)
    const goalInput = await findGoalInput()
    await goalInput.fill('10')
    const goalForm = goalInput.locator('xpath=ancestor::form[1]')
    if ((await goalForm.count()) > 0) await formSubmitButton(goalForm).click()
    await page.waitForTimeout(350)
    await expect
      .poll(() => main.innerText())
      .toMatch(new RegExp(`(?<!\\d)${afterFinish.booksFinished}\\s*(?:of|\\/)\\s*10(?!\\d)`, 'i'))
  })

  test('finishing a re-started DNF book does not bypass librarian moderation on a hidden review, and historical DNF still blocks catalog deletion (409)', async ({ page }) => {
    // Pick an untouched seeded book so moderation + DNF revisit starts completely clean
    await signIn(page, 'reader2@mylibrary.local')
    const bookC = await pickUntouchedSeededBook(page)

    // reader2 marks bookC DNF and posts a review with rating 1.50
    await setShelfStatus(page, bookC.isbn13, 'dnf', { pages: 50, reason: 'Stopped early before moderation' })
    const modReviewText = 'Moderated review that must stay hidden after restart.'
    await postOrUpdateReview(page, bookC.isbn13, { rating: '1.50', text: modReviewText })
    await signOut(page)

    // reader1 flags reader2's review
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto(`/books/${bookC.isbn13}`)
    const main = page.getByRole('main')
    await expect(main).toContainText(modReviewText)
    const escaped = modReviewText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const reviewContainers = main.locator('li, article, tr, div').filter({ hasText: new RegExp(escaped) })
    const rCount = await reviewContainers.count()
    let flagClicked = false
    for (let i = rCount - 1; i >= 0; i -= 1) {
      const c = reviewContainers.nth(i)
      const btn = c.locator('button:visible, summary:visible').filter({ hasText: /\bflag\b|report/i })
      if ((await btn.count()) >= 1 && (await btn.first().isVisible())) {
        await btn.first().click()
        flagClicked = true
        break
      }
    }
    expect(flagClicked, 'Expected Flag button on reader2 review').toBe(true)
    await page.waitForTimeout(250)
    const flagDialog = page.getByRole('dialog').or(page.getByRole('alertdialog')).first()
    const flagScope = (await flagDialog.isVisible().catch(() => false)) ? flagDialog : main
    const flagInputs = flagScope.locator('textarea, input[type="text"], input:not([type])')
    let filledFlagInput = null
    for (let i = (await flagInputs.count()) - 1; i >= 0; i -= 1) {
      const el = flagInputs.nth(i)
      if (!(await el.isVisible())) continue
      const meta = await getInputMeta(el)
      if (/reason|flag|why|note/i.test(meta) && !/dnf|search|tag|warning/i.test(meta)) {
        await el.fill('Abusive content')
        filledFlagInput = el
        break
      }
    }
    expect(filledFlagInput, 'Expected a visible flag reason input').toBeTruthy()
    const flagForm = filledFlagInput.locator('xpath=ancestor::form[1]')
    if ((await flagForm.count()) > 0) {
      await formSubmitButton(flagForm).click()
    } else {
      await flagScope.getByRole('button', { name: /submit flag|confirm flag|flag review|report|submit/i }).first().click()
    }
    await page.waitForTimeout(350)
    await signOut(page)

    // Librarian hides reader2's review on /moderation
    await signIn(page, 'librarian@mylibrary.local')
    await page.goto('/moderation')
    await expect(main).toContainText(modReviewText)
    const modRows = main.locator('li, article, tr, section, div').filter({ hasText: new RegExp(escaped) })
    let hideClicked = false
    for (let i = (await modRows.count()) - 1; i >= 0; i -= 1) {
      const row = modRows.nth(i)
      const hideBtn = row.getByRole('button', { name: /hide/i })
      if ((await hideBtn.count()) === 1 && (await hideBtn.first().isVisible())) {
        await hideBtn.first().click()
        hideClicked = true
        break
      }
    }
    expect(hideClicked, 'Expected Hide Review button on /moderation').toBe(true)
    const hideDialog = page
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
    await expect(hideDialog).toBeVisible()
    const hideReason = hideDialog.locator('textarea, input[type="text"], input:not([type])').first()
    await hideReason.fill('Policy violation')
    await hideDialog.getByRole('button', { name: /hide|confirm|submit/i }).first().click()
    await page.waitForTimeout(400)
    await signOut(page)

    // reader2 re-starts and finishes bookC -> hidden review & 1.50 rating MUST stay hidden/excluded!
    await signIn(page, 'reader2@mylibrary.local')
    await restartDnfBookAsReading(page, bookC.isbn13, 100)
    await finishActiveRestartedBook(page, bookC.isbn13)
    await signOut(page)

    await signIn(page, 'reader1@mylibrary.local')
    await page.goto(`/books/${bookC.isbn13}`)
    await expect(main).not.toContainText(modReviewText)
    await expect(main).toContainText(/no ratings yet|not yet rated|unrated|0 ratings/i)
    await searchCatalog(page, bookC.isbn13)
    await expect(main).toContainText(/no ratings yet|not yet rated|unrated|0 ratings/i)
    await expect(main).not.toContainText(/1\.50?(?!\d)/)
    await signOut(page)

    // Protected catalog deletion (409): book referenced by finished + historical DNF session remains protected
    await signIn(page, 'librarian@mylibrary.local')
    await page.goto(`/books/${REVISIT_ISBN}`)
    await expect(main).toContainText('Stats Revisit Test Book')
    const delPromise = page
      .waitForResponse((res) => res.request().method() === 'DELETE', { timeout: 5_000 })
      .catch(() => null)
    await main.getByRole('button', { name: /delete/i }).first().click()
    const delDialog = page
      .getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .or(page.getByRole('alert').filter({ has: page.getByRole('button', { name: /delete|confirm|yes/i }) }))
      .first()
    await expect(delDialog).toBeVisible()
    await delDialog.getByRole('button', { name: /delete|confirm|yes/i }).first().click()
    const delRes = await delPromise
    if (delRes) {
      expect(delRes.status(), 'Expected 409 Conflict when deleting a book with finished/historical DNF sessions').toBe(409)
    }
    await expect(page.getByRole('alert').first()).toBeVisible()
  })
})
