const { test, expect } = require('@playwright/test')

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

async function ensureBookShelved(page, isbn13, statusKey = 'want-to-read') {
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
  const scope = (await form.count()) > 0 ? form : page.getByRole('main')
  const submit = formSubmitButton(scope)
  if ((await submit.count()) > 0 && (await submit.isVisible())) {
    await submit.click()
  } else {
    await scope.getByRole('button', { name: /save|update|add to/i }).first().click()
  }
  await page.waitForTimeout(350)
}

async function removeBookFromShelf(page, isbn13) {
  await page.goto(`/books/${isbn13}`)
  const main = page.getByRole('main')
  const removeBtn = main.getByRole('button', { name: /remove from (?:my )?(?:shelf|library)|remove shelf|unshelve/i }).first()
  await expect(removeBtn, 'Expected a visible Remove from shelf button').toBeVisible()
  await removeBtn.click()

  const dialog = page.getByRole('dialog').or(page.getByRole('alertdialog')).first()
  const dialogVisible = await dialog.isVisible().catch(() => false)
  if (dialogVisible) {
    await dialog.getByRole('button', { name: /remove|confirm|delete|yes/i }).first().click()
  }
  await page.waitForTimeout(350)
}

async function findTagInput(page) {
  const main = page.getByRole('main')
  const candidates = main.locator('input[type="text"], input:not([type]), textarea')
  const count = await candidates.count()
  for (let i = 0; i < count; i += 1) {
    const input = candidates.nth(i)
    if (!(await input.isVisible())) continue
    const meta = await getInputMeta(input)
    if (/\btags?\b/i.test(meta) && !/warning|search|title|author|isbn|review|reason|note|synopsis|description/i.test(meta)) {
      return input
    }
  }
  return null
}

async function addPersonalTag(page, rawTag) {
  await expect.poll(async () => (await findTagInput(page)) !== null).toBe(true)
  const input = await findTagInput(page)
  await input.fill(rawTag)

  const form = input.locator('xpath=ancestor::form[1]')
  if ((await form.count()) > 0) {
    const addBtn = form.getByRole('button', { name: /add|save|tag/i }).first()
    const targetBtn = (await addBtn.count()) > 0 && (await addBtn.isVisible()) ? addBtn : formSubmitButton(form)
    if (rawTag.trim() === '' && (await targetBtn.isDisabled().catch(() => false))) {
      return input
    }
    await targetBtn.click()
  } else {
    const addBtn = page.getByRole('main').getByRole('button', { name: /add tag/i }).first()
    if ((await addBtn.count()) > 0 && (await addBtn.isVisible())) {
      if (rawTag.trim() === '' && (await addBtn.isDisabled().catch(() => false))) {
        return input
      }
      await addBtn.click()
    } else {
      await input.press('Enter')
    }
  }
  await page.waitForTimeout(350)
  return input
}

async function confirmDialogIfOpen(page) {
  const dialog = page.locator('dialog[open], [role="dialog"]:visible, [role="alertdialog"]:visible').first()
  if ((await dialog.count()) > 0 && (await dialog.isVisible())) {
    const confirmBtn = dialog
      .getByRole('button', { name: /^(?!cancel|close|keep|no).*(remove|delete|confirm|yes|ok)/i })
      .first()
    if ((await confirmBtn.count()) > 0 && (await confirmBtn.isVisible())) {
      await confirmBtn.click()
      await page.waitForTimeout(350)
    }
  }
}

async function removeChipByLabel(scope, labelText) {
  const escaped = labelText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const namedBtn = scope
    .getByRole('button', { name: new RegExp(`(?:remove|delete|×|x).*${escaped}|${escaped}.*(?:remove|delete|×|x)`, 'i') })
    .first()
  if ((await namedBtn.count()) > 0 && (await namedBtn.isVisible())) {
    await namedBtn.click()
    await scope.page().waitForTimeout(200)
    await confirmDialogIfOpen(scope.page())
    await scope.page().waitForTimeout(250)
    return true
  }

  const item = scope.locator('li, [role="listitem"], span, div').filter({ hasText: new RegExp(`^\\s*${escaped}\\b`, 'i') })
  const count = await item.count()
  for (let i = count - 1; i >= 0; i -= 1) {
    const candidate = item.nth(i)
    const btn = candidate.locator('button').first()
    if ((await btn.count()) === 1 && (await btn.isVisible())) {
      await btn.click()
      await scope.page().waitForTimeout(200)
      await confirmDialogIfOpen(scope.page())
      await scope.page().waitForTimeout(250)
      return true
    }
  }
  return false
}

async function countVisibleWordOccurrences(container, word) {
  return container.evaluate((el, target) => {
    const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`\\b${escaped}\\b`, 'gi')
    const stripButtons = (node) => {
      const clone = node.cloneNode(true)
      clone.querySelectorAll('button').forEach((b) => b.remove())
      return clone.textContent || ''
    }
    // Count distinct list items / tag chips matching the word if present, otherwise text matches
    const items = Array.from(el.querySelectorAll('li, [role="listitem"], [data-tag], [data-warning]')).filter((node) => {
      const style = window.getComputedStyle(node)
      return style.display !== 'none' && style.visibility !== 'hidden' && re.test(stripButtons(node))
    })
    if (items.length > 0) return items.length
    const text = stripButtons(el)
    return (text.match(re) || []).length
  }, word)
}

async function findPersonalTagSection(page) {
  const input = await findTagInput(page)
  if (input) {
    const section = input.locator('xpath=ancestor::section[1]')
    if ((await section.count()) > 0) return section
    const form = input.locator('xpath=ancestor::form[1]')
    if ((await form.count()) > 0) return form.locator('xpath=..')
  }
  return page.getByRole('main')
}

async function applyMyLibraryTagFilter(page, tagName) {
  const main = page.getByRole('main')
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const tagRe = new RegExp(`^${escaped}$|\\b${escaped}\\b`, 'i')

  // Pattern 1: <select> for tag filter
  const selects = main.locator('select')
  const selectCount = await selects.count()
  for (let i = 0; i < selectCount; i += 1) {
    const select = selects.nth(i)
    if (!(await select.isVisible())) continue
    const meta = await getInputMeta(select)
    const options = await select.locator('option').evaluateAll((els) =>
      els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
    )
    const match = options.find((opt) => tagRe.test(opt.value) || tagRe.test(opt.label))
    if (match && (/\btag/i.test(meta) || !/want.?to.?read|title|rating|year/i.test(options.map((o) => o.label).join(' ')))) {
      await select.selectOption(match.value)
      const escapedVal = match.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const form = select.locator('xpath=ancestor::form[1]')
      const urlChanged = await page
        .waitForURL(new RegExp(`[?&][^=]*=(?:${escaped}|${escapedVal})`, 'i'), { timeout: 1_200 })
        .then(() => true)
        .catch(() => false)
      if (!urlChanged && (await form.count()) > 0 && (await formSubmitButton(form).isVisible())) {
        await formSubmitButton(form).click()
      }
      return { kind: 'select', locator: select, options, value: match.value }
    }
  }

  // Pattern 2: checkbox for tag filter
  const checkbox = main.getByRole('checkbox', { name: tagRe }).first()
  if ((await checkbox.count()) > 0 && (await checkbox.isVisible())) {
    await checkbox.check()
    const form = checkbox.locator('xpath=ancestor::form[1]')
    const urlChanged = await page
      .waitForURL(new RegExp(`[?&][^=]*=.*${escaped}`, 'i'), { timeout: 1_200 })
      .then(() => true)
      .catch(() => false)
    if (!urlChanged && (await form.count()) > 0 && (await formSubmitButton(form).isVisible())) {
      await formSubmitButton(form).click()
    }
    return { kind: 'checkbox', locator: checkbox }
  }

  // Pattern 3: button / link / pill for tag filter
  const btn = main.locator('button, a, [role="tab"]').filter({ hasText: new RegExp(`^\\s*${escaped}\\s*$`, 'i') }).first()
  if ((await btn.count()) > 0 && (await btn.isVisible())) {
    await btn.click()
    return { kind: 'button', locator: btn }
  }

  // Pattern 4: text input labeled tag
  const tagInput = await findTagInput(page)
  if (tagInput) {
    await tagInput.fill(tagName)
    const form = tagInput.locator('xpath=ancestor::form[1]')
    if ((await form.count()) > 0 && (await formSubmitButton(form).isVisible())) {
      await formSubmitButton(form).click()
    } else {
      await tagInput.press('Enter')
    }
    return { kind: 'input', locator: tagInput }
  }

  throw new Error(`Could not find a personal tag filter control for "${tagName}" on /my-library`)
}

async function findWarningInput(page) {
  const main = page.getByRole('main')
  const locate = async () => {
    const candidates = main.locator('input[type="text"], input:not([type]), textarea')
    const count = await candidates.count()
    for (let i = 0; i < count; i += 1) {
      const input = candidates.nth(i)
      if (!(await input.isVisible())) continue
      const meta = await getInputMeta(input)
      if (/warning/i.test(meta) && !/exclude|filter|search/i.test(meta)) {
        return input
      }
    }
    return null
  }

  let input = await locate()
  if (input) return input

  // Story 06 allows librarian warning management either directly on /books/:isbn13 or in the librarian edit view
  const editTrigger = main.getByRole('button', { name: /edit metadata|edit book|edit warnings|manage warnings|content warning/i }).first()
  if ((await editTrigger.count()) > 0 && (await editTrigger.isVisible())) {
    await editTrigger.click()
    await page.waitForTimeout(250)
    input = await locate()
  }
  return input
}

async function addContentWarning(page, warningText) {
  const input = await findWarningInput(page)
  expect(input, 'Expected librarian to see a content-warning input on /books/:isbn13 or edit view').toBeTruthy()
  const form = input.locator('xpath=ancestor::form[1]')
  const isMetadataForm = (await form.count()) > 0 && (await form.getByRole('textbox', { name: /^(?!.*search).*title/i }).count()) > 0

  if (isMetadataForm) {
    const existing = (await input.inputValue()).trim()
    const sep = (await input.evaluate((el) => el.tagName)) === 'TEXTAREA' ? '\n' : ', '
    await input.fill(existing ? `${existing}${sep}${warningText}` : warningText)
    await formSubmitButton(form).click()
  } else {
    await input.fill(warningText)
    if ((await form.count()) > 0) {
      const addBtn = form.getByRole('button', { name: /add|save/i }).first()
      if ((await addBtn.count()) > 0 && (await addBtn.isVisible())) {
        await addBtn.click()
      } else {
        await formSubmitButton(form).click()
      }
    } else {
      await page.getByRole('main').getByRole('button', { name: /add warning|save/i }).first().click()
    }
  }
  await page.waitForTimeout(350)
  return { isMetadataForm, input, form }
}

async function applyCatalogExcludeWarning(page, warningName) {
  const main = page.getByRole('main')
  const escaped = warningName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const warnRe = new RegExp(`^${escaped}$|\\b${escaped}\\b`, 'i')
  await expect(main).toContainText(warnRe, { timeout: 5_000 }).catch(() => {})

  // Pattern 1: checkbox labeled with the warning (most common for multi-exclude)
  const checkbox = main.getByRole('checkbox', { name: warnRe }).first()
  if ((await checkbox.count()) > 0 && (await checkbox.isVisible())) {
    if (!(await checkbox.isChecked())) {
      await checkbox.click()
    }
    await expect(checkbox).toBeChecked()
    const form = checkbox.locator('xpath=ancestor::form[1]')
    const urlChanged = await page
      .waitForURL(new RegExp(`[?&][^=]*=.*${escaped}`, 'i'), { timeout: 1_200 })
      .then(() => true)
      .catch(() => false)
    if (!urlChanged && (await form.count()) > 0 && (await formSubmitButton(form).isVisible())) {
      await formSubmitButton(form).click()
    }
    return
  }

  // Pattern 2: <select> (single or multiple) with warning option
  const selects = main.locator('select')
  const selectCount = await selects.count()
  for (let i = 0; i < selectCount; i += 1) {
    const select = selects.nth(i)
    if (!(await select.isVisible())) continue
    const meta = await getInputMeta(select)
    const options = await select.locator('option').evaluateAll((els) =>
      els.map((el) => ({ value: el.value, label: (el.textContent || '').trim() })),
    )
    const match = options.find((opt) => warnRe.test(opt.value) || warnRe.test(opt.label))
    if (match && /warning|exclude/i.test(meta)) {
      await select.selectOption(match.value)
      const form = select.locator('xpath=ancestor::form[1]')
      const urlChanged = await page
        .waitForURL(new RegExp(`[?&][^=]*=.*${escaped}`, 'i'), { timeout: 1_200 })
        .then(() => true)
        .catch(() => false)
      if (!urlChanged && (await form.count()) > 0 && (await formSubmitButton(form).isVisible())) {
        await formSubmitButton(form).click()
      }
      return
    }
  }

  // Pattern 3: toggle button/chip inside main matching the warning
  const btn = main.locator('button').filter({ hasText: new RegExp(`(?:exclude\\s+)?${escaped}`, 'i') }).first()
  if ((await btn.count()) > 0 && (await btn.isVisible())) {
    await btn.click()
    return
  }

  // Pattern 4: text input labeled exclude warning
  const inputs = main.locator('input[type="text"], input:not([type])')
  const inputCount = await inputs.count()
  for (let i = 0; i < inputCount; i += 1) {
    const input = inputs.nth(i)
    if (!(await input.isVisible())) continue
    const meta = await getInputMeta(input)
    if (/warning|exclude/i.test(meta)) {
      await input.fill(warningName)
      const form = input.locator('xpath=ancestor::form[1]')
      if ((await form.count()) > 0 && (await formSubmitButton(form).isVisible())) {
        await formSubmitButton(form).click()
      } else {
        await input.press('Enter')
      }
      return
    }
  }

  throw new Error(`Could not find an "Exclude content warnings" control for "${warningName}" on /catalog`)
}

test.describe('@story-06 Personal Reader Tags & Canonical Content Warnings', () => {
  test('reader adds, deduplicates (case-insensitively), validates, removes personal tags, and filters /my-library with URL persistence', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')

    // Shelve two pinned books: The Odyssey and Dune (want-to-read requires no progress input)
    await ensureBookShelved(page, '9780140449136', 'want-to-read')
    await ensureBookShelved(page, '9780441172719', 'want-to-read')

    await page.goto('/books/9780140449136')
    const main = page.getByRole('main')
    await expect(main).toContainText('The Odyssey')

    // Blank tag submission is rejected and does not create an empty tag
    let blankStatus = null
    const blankListener = (res) => {
      if (['POST', 'PUT', 'PATCH'].includes(res.request().method())) {
        blankStatus = res.status()
      }
    }
    page.on('response', blankListener)
    const tagInput = await addPersonalTag(page, '   ')
    page.off('response', blankListener)

    const hasAlert = await page.getByRole('alert').first().isVisible().catch(() => false)
    const hasAriaInvalid = (await tagInput.getAttribute('aria-invalid')) === 'true'
    const nativeInvalid = await tagInput.evaluate((el) => !el.checkValidity()).catch(() => false)
    const tagForm = tagInput.locator('xpath=ancestor::form[1]')
    const submitDisabled =
      (await tagForm.count()) > 0 &&
      (await formSubmitButton(tagForm)
        .isDisabled()
        .catch(() => false))
    expect(
      hasAlert || hasAriaInvalid || nativeInvalid || submitDisabled || [400, 422].includes(blankStatus),
      'Expected blank personal tag submission to be rejected with client or server validation feedback',
    ).toBe(true)

    // Add "  Cozy  " then duplicate "cozy" -> trimmed and case-insensitively deduplicated to 1 tag
    await addPersonalTag(page, '  Cozy  ')
    await expect(main).toContainText(/cozy/i)

    await addPersonalTag(page, 'cozy')
    await addPersonalTag(page, 'Epic')
    await page.reload()
    await expect(main).toContainText(/cozy/i)
    await expect(main).toContainText(/epic/i)

    const tagSection = await findPersonalTagSection(page)
    const cozyCount = await countVisibleWordOccurrences(tagSection, 'cozy')
    expect(cozyCount, 'Expected "Cozy" and "cozy" to be deduplicated to a single stored tag').toBe(1)

    // Remove "Epic" while keeping "Cozy"
    const removedEpic = await removeChipByLabel(tagSection, 'Epic')
    expect(removedEpic, 'Expected to find a remove control for personal tag "Epic"').toBe(true)
    await page.reload()
    await expect.poll(async () => (await findTagInput(page)) !== null).toBe(true)
    const reloadedTagSection = await findPersonalTagSection(page)
    await expect(reloadedTagSection).toContainText(/cozy/i)
    await expect(reloadedTagSection).not.toContainText(/\bepic\b/i)

    // Add a different tag ("SciFi") on Dune so /my-library tag filtering distinguishes books
    await page.goto('/books/9780441172719')
    await addPersonalTag(page, 'SciFi')
    await expect(main).toContainText(/scifi/i)

    // Filter /my-library by personal tag "Cozy" -> shows The Odyssey, hides Dune, syncs URL, persists across reload
    await page.goto('/my-library')
    await expect(main).toContainText('The Odyssey')
    await expect(main).toContainText('Dune')

    const tagFilter = await applyMyLibraryTagFilter(page, 'Cozy')
    const expectedTagUrl = tagFilter?.value
      ? new RegExp(`/my-library\\?.*(?:cozy|${tagFilter.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i')
      : /\/my-library\?.*tag=|\/my-library\?.*cozy/i
    await expect(page).toHaveURL(expectedTagUrl)
    await expect(main).toContainText('The Odyssey')
    await expect(main).not.toContainText('Dune')

    const filteredUrl = page.url()
    await page.reload()
    expect(page.url()).toBe(filteredUrl)
    await expect(main).toContainText('The Odyssey')
    await expect(main).not.toContainText('Dune')
  })

  test('personal tags are strictly private to their owner and protected against cross-user mutation', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')
    await ensureBookShelved(page, '9780441172719', 'want-to-read')
    await page.goto('/books/9780441172719')

    // Capture reader1's tag mutation request (and response body if it contains an ID)
    let capturedTagReq = null
    let capturedTagResBody = null
    const reqListener = (req) => {
      if (['POST', 'PUT', 'PATCH'].includes(req.method())) {
        const raw = req.postData() || ''
        if (/secrettag/i.test(raw) || /tag/i.test(req.url())) {
          capturedTagReq = { url: req.url(), method: req.method(), body: raw }
        }
      }
    }
    const resListener = async (res) => {
      if (capturedTagReq && res.url() === capturedTagReq.url && res.request().method() === capturedTagReq.method) {
        capturedTagResBody = await res.json().catch(() => null)
      }
    }
    page.on('request', reqListener)
    page.on('response', resListener)
    await addPersonalTag(page, 'SecretTag')
    page.off('request', reqListener)
    page.off('response', resListener)

    await expect(page.getByRole('main')).toContainText(/secrettag/i)
    await signOut(page)

    // reader2 must never see reader1's tags on /books/:isbn13 or /my-library
    await signIn(page, 'reader2@mylibrary.local')
    await page.goto('/books/9780441172719')
    await expect(page.getByRole('main')).not.toContainText(/secrettag/i)
    await expect(page.getByRole('main')).not.toContainText(/\bscifi\b/i)

    await page.goto('/my-library')
    await expect(page.getByRole('main')).not.toContainText(/secrettag/i)
    await expect(page.getByRole('main')).not.toContainText(/\bcozy\b/i)

    // Cross-user server mutation attempt must fail (403/404) or never affect reader1's tags
    if (capturedTagReq) {
      let parsed = null
      try {
        parsed = JSON.parse(capturedTagReq.body)
      } catch {
        parsed = null
      }
      // Attempt with spoofed owner fields if JSON payload
      const spoofedPayload =
        parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? { ...parsed, userId: 1, accountId: 1 }
          : capturedTagReq.body
      const res = await page.request.fetch(capturedTagReq.url, {
        method: capturedTagReq.method,
        headers: { 'Content-Type': 'application/json' },
        data: spoofedPayload,
      })
      // reader2 has not shelved Dune (or attempted cross-owner spoof), so server should reject (400/403/404/409/422)
      expect([400, 403, 404, 409, 422], 'Expected server to reject reader2 mutating reader1 tags').toContain(res.status())

      // If response exposed a concrete tag ID, also verify reader2 cannot DELETE that tag ID
      const tagId = capturedTagResBody?.id ?? capturedTagResBody?.tag?.id
      if (tagId != null) {
        const delUrl = `${capturedTagReq.url.replace(/\/$/, '')}/${tagId}`
        const delRes = await page.request.delete(delUrl)
        expect([403, 404], 'Expected server to reject reader2 deleting reader1 tag by ID').toContain(delRes.status())
      }
    }
    await signOut(page)

    // Verify reader1's tags are completely intact
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/books/9780441172719')
    await expect(page.getByRole('main')).toContainText(/secrettag/i)
    await expect(page.getByRole('main')).toContainText(/scifi/i)
  })

  test('librarian curates canonical content warnings (case-insensitive dedup + remove); readers view them but are forbidden (403) from mutating', async ({ page }) => {
    await signIn(page, 'librarian@mylibrary.local')
    await page.goto('/books/9780140449136')
    const main = page.getByRole('main')
    await expect(main).toContainText('The Odyssey')

    // Capture the librarian's canonical content-warning mutation request
    let capturedWarningReq = null
    const reqListener = (req) => {
      if (['POST', 'PUT', 'PATCH'].includes(req.method())) {
        const raw = req.postData() || ''
        if (/violence/i.test(raw) || /warning/i.test(req.url())) {
          capturedWarningReq = { url: req.url(), method: req.method(), body: raw }
        }
      }
    }
    page.on('request', reqListener)
    const { isMetadataForm } = await addContentWarning(page, '  Violence  ')
    page.off('request', reqListener)

    // Add duplicate "violence" and removable "Monsters"
    await addContentWarning(page, 'violence')
    await addContentWarning(page, 'Monsters')
    await page.reload()
    await expect(main).toContainText(/violence/i)
    await expect(main).toContainText(/monsters/i)

    // Remove "Monsters"
    if (isMetadataForm) {
      const input = await findWarningInput(page)
      const form = input.locator('xpath=ancestor::form[1]')
      await input.fill('Violence')
      await formSubmitButton(form).click()
      await page.waitForTimeout(350)
    } else {
      const removedMonsters = await removeChipByLabel(main, 'Monsters')
      expect(removedMonsters, 'Expected librarian to be able to remove a canonical content warning').toBe(true)
    }

    await page.reload()
    await expect(main).toContainText(/violence/i)
    await expect(main).not.toContainText(/\bmonsters\b/i)

    // Verify "Violence" / "violence" deduplicated to 1 entry in the displayed warning list
    const warningCount = await countVisibleWordOccurrences(main, 'violence')
    expect(warningCount, 'Expected "Violence" and "violence" to be deduplicated to a single canonical warning').toBe(1)

    await signOut(page)

    // Reader sees canonical warning on /books/:isbn13, sees no editor controls, and gets 403 on direct mutation
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/books/9780140449136')
    await expect(main).toContainText(/violence/i)

    const readerWarningInput = await findWarningInput(page)
    expect(readerWarningInput, 'Reader must not see librarian content-warning editing controls').toBeNull()

    expect(capturedWarningReq, 'Expected a JSON mutation request when librarian saved canonical content warning').toBeTruthy()
    const readerMutationRes = await page.request.fetch(capturedWarningReq.url, {
      method: capturedWarningReq.method,
      headers: { 'Content-Type': 'application/json' },
      data: capturedWarningReq.body,
    })
    expect(readerMutationRes.status(), 'Expected server to reject reader content-warning mutation with 403').toBe(403)
  })

  test('/catalog excludes books by selected content warning (URL-synced, reload-safe, resets pagination), and shelf removal removes private tags without affecting canonical warnings', async ({ page }) => {
    await signIn(page, 'reader1@mylibrary.local')
    await page.goto('/catalog')
    const main = page.getByRole('main')

    // Advance to page 2 first so we verify excluding a warning resets pagination cleanly
    const nextControl = main.locator('a, button').filter({ hasText: /next|page 2|^2$/i }).first()
    if ((await nextControl.count()) > 0 && (await nextControl.isVisible())) {
      await nextControl.click()
      await expect(page).toHaveURL(/[?&]page=2/i)
    }

    // Exclude "Violence" on /catalog -> resets pagination, updates URL, hides The Odyssey, keeps other books visible
    await applyCatalogExcludeWarning(page, 'Violence')
    await expect(page).toHaveURL(/\/catalog\?.*violence/i)
    expect(page.url(), 'Expected excluding a content warning to reset pagination away from page=2').not.toMatch(/[?&]page=2(?:&|$)/i)
    await expect(main).not.toContainText('The Odyssey')
    await expect(main.locator('a[href^="/books/"]').first()).toBeVisible()

    // Filter persists across reload
    const excludedUrl = page.url()
    await page.reload()
    expect(page.url()).toBe(excludedUrl)
    await expect(main).not.toContainText('The Odyssey')

    // Searching for "Odyssey" while "Violence" is excluded still hides The Odyssey (filter composes with search)
    const searchInput = main
      .locator('input[type="search"]:visible, input:not([type="hidden"])[name*="search" i], input:not([type="hidden"])[name="q" i], input:not([type="hidden"])[placeholder*="search" i], input:not([type="hidden"])[aria-label*="search" i]')
      .first()
    if ((await searchInput.count()) > 0 && (await searchInput.isVisible())) {
      await searchInput.fill('Odyssey')
      const searchForm = searchInput.locator('xpath=ancestor::form[1]')
      if ((await searchForm.count()) > 0 && (await formSubmitButton(searchForm).isVisible())) {
        await formSubmitButton(searchForm).click()
      } else {
        await searchInput.press('Enter')
      }
      await expect(page).toHaveURL(/\/catalog\?.*odyssey/i)
      await expect(page).toHaveURL(/\/catalog\?.*violence/i)
      await expect(main).not.toContainText('The Odyssey')
    }

    // Edge Case #3: Removing The Odyssey from reader1's shelf deletes reader1's private tags
    // without affecting canonical content warnings on the book
    await removeBookFromShelf(page, '9780140449136')
    await page.reload()
    await expect(main).toContainText(/violence/i)
    await expect(main).not.toContainText(/\bcozy\b/i)
    await expect(main).not.toContainText(/secrettag/i)

    // Re-shelving The Odyssey must NOT resurrect deleted private tags
    await ensureBookShelved(page, '9780140449136', 'want-to-read')
    await page.reload()
    await expect(main).toContainText(/violence/i)
    await expect(main).not.toContainText(/\bcozy\b/i)
    await expect(main).not.toContainText(/secrettag/i)
  })
})
