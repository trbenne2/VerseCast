import { expect, test, type Page } from '@playwright/test'

const MARGIN = 144

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const slide = (page: Page) => page.getByTestId('slide')

async function add(page: Page, ref: string) {
  await page.getByPlaceholder('John 1:1').fill(ref)
  await button(page, 'Add').click()
}

async function goLiveInNewPopup(page: Page) {
  const opened = page.waitForEvent('popup')
  await button(page, 'Go live').click()
  const popup = await opened
  // If the presenter page is missing, the server sends the controller page instead.
  await expect(popup).toHaveTitle('Presenter')
  return popup
}

/** Sizes in canvas units, so windows of different sizes can be compared. */
function measure(page: Page) {
  return slide(page).evaluate((canvas) => {
    const [verse, reference] = canvas.querySelectorAll('p')
    const box = canvas.getBoundingClientRect()
    const scale = 1080 / box.height
    return {
      fontSize: getComputedStyle(verse).fontSize,
      referenceSize: getComputedStyle(reference).fontSize,
      top: Math.round((verse.getBoundingClientRect().top - box.top) * scale),
      bottom: Math.round((box.bottom - reference.getBoundingClientRect().bottom) * scale),
      left: Math.round((verse.getBoundingClientRect().left - box.left) * scale),
    }
  })
}

test.beforeEach(({ page }) => page.goto('/'))

test('shows a verse typed with a short book name', async ({ page }) => {
  await add(page, 'Ps 23:4')
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toContainText('Yea, though I walk through the valley')
  await expect(slide(popup)).toContainText('Psalm 23:4 · KJV')
})

test('going live again updates the same popup', async ({ page, context }) => {
  await add(page, 'John 3:16')
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toContainText('John 3:16')

  await add(page, 'John 1:1')
  await button(page, 'Go live').click()
  await expect(slide(popup)).toContainText('John 1:1')
  expect(context.pages()).toHaveLength(2)
})

test('reloading the popup brings the verse back', async ({ page }) => {
  await add(page, 'John 3:16')
  const popup = await goLiveInNewPopup(page)
  await popup.reload()
  await expect(slide(popup)).toContainText('John 3:16')
})

test('reloading the controller keeps the deck, the verse and the popup', async ({
  page,
  context,
}) => {
  await add(page, 'John 3:16')
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toContainText('John 3:16')
  await popup.evaluate(() => (document.title = 'Same page'))

  await page.reload()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await add(page, 'John 1:1')
  await expect(slide(popup)).toContainText('John 3:16')

  await button(page, 'Go live').click()
  await expect(slide(popup)).toContainText('John 1:1')
  expect(context.pages()).toHaveLength(2)
  expect(await popup.title()).toBe('Same page')
})

test('going live reopens a closed popup', async ({ page }) => {
  await add(page, 'John 3:16')
  await (await goLiveInNewPopup(page)).close()
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toContainText('John 3:16')
})

test('editing the deck never changes the audience screen', async ({ page }) => {
  await add(page, 'John 3:16')
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toContainText('John 3:16')
  await expect(page.getByRole('listitem').filter({ hasText: 'LIVE' })).toContainText('John 3:16')

  await add(page, 'John 1:1')
  await add(page, 'Romans 8:28')
  await page.getByRole('button', { name: /^John 1:1/ }).click()
  await expect(slide(page)).toContainText('John 1:1')
  await button(page, 'Delete John 3:16').click()

  // Changing a setting proves the popup is still listening before we check it.
  await button(page, 'Swap colors').click()
  await expect(slide(popup)).toHaveCSS('background-color', 'rgb(17, 17, 17)')
  await expect(slide(popup)).toContainText('John 3:16')
})

test('settings apply to the popup and the preview', async ({ page }) => {
  await add(page, 'John 3:16')
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toHaveCSS('background-color', 'rgb(255, 255, 255)')

  await button(page, 'Swap colors').click()
  await page.getByLabel('Max font').fill('60')
  await page.getByLabel('Padding').uncheck()
  await page.getByLabel('Show ref').uncheck()

  for (const view of [popup, page]) {
    await expect(slide(view)).toHaveCSS('background-color', 'rgb(17, 17, 17)')
    await expect(slide(view).getByText('For God so loved')).toHaveCSS('font-size', '60px')
    await expect(slide(view)).toHaveCSS('padding', '36px')
    await expect(slide(view)).not.toContainText('John 3:16')
  }
})

test('the longest verse fits, and the preview matches the popup', async ({ page }, testInfo) => {
  await add(page, 'Esther 8:9')
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toContainText('Then were the king')

  for (const [width, height] of [
    [1280, 720],
    [1920, 1080],
    [1024, 768],
  ]) {
    await popup.setViewportSize({ width, height })
    const audience = await measure(popup)
    expect(audience).toEqual(await measure(page))
    expect(audience.top).toBeGreaterThanOrEqual(MARGIN)
    expect(audience.bottom).toBeGreaterThanOrEqual(MARGIN)
    expect(audience.left).toBeGreaterThanOrEqual(MARGIN)
    await popup.screenshot({ path: testInfo.outputPath(`popup-${width}x${height}.png`) })
  }
  await page.screenshot({ path: testInfo.outputPath('controller.png') })
})

test('a verse does not leave one word alone on its last line', async ({ page }) => {
  await add(page, 'John 3:16')
  const widths = await slide(page)
    .getByText('For God so loved')
    .evaluate((verse) => {
      const text = document.createRange()
      text.selectNodeContents(verse)
      return [...text.getClientRects()].map((line) => line.width)
    })
  expect(widths.length).toBeGreaterThan(1)
  expect(widths.at(-1)! / Math.max(...widths)).toBeGreaterThan(0.5)
})

test('a blocked popup is reported and nothing goes live', async ({ page }) => {
  await page.evaluate(() => (window.open = () => null))
  await add(page, 'John 3:16')
  const messages: string[] = []
  page.on('dialog', (dialog) => {
    messages.push(dialog.message())
    return dialog.accept()
  })
  await button(page, 'Go live').click()
  expect(messages).toEqual([expect.stringContaining('blocked')])
  await expect(page.getByText('LIVE', { exact: true })).toHaveCount(0)
})

test('the live marker says when the audience cannot see the slide', async ({ page }) => {
  await add(page, 'John 3:16')
  await goLiveInNewPopup(page)
  const item = page.getByRole('listitem')
  await expect(item).toContainText('LIVE')

  await button(page, 'Blackout').click()
  await expect(item).toContainText('HIDDEN')
  await expect(item).not.toContainText('LIVE')

  await button(page, 'Blackout').click()
  await expect(item).toContainText('LIVE')
  await expect(item).not.toContainText('HIDDEN')
})

test('blackout hides the verse, survives reloads and lifts on go live', async ({ page }) => {
  await add(page, 'John 3:16')
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toContainText('John 3:16')

  const blackout = button(page, 'Blackout')
  await blackout.click()
  await expect(slide(popup)).toHaveCount(0)
  await expect(popup.locator('body')).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(slide(page)).toContainText('John 3:16')

  await page.reload()
  await popup.reload()
  await popup.waitForTimeout(300) // Long enough for the verse to reappear if blackout were lost.
  await expect(blackout).toHaveAttribute('aria-pressed', 'true')
  await expect(slide(popup)).toHaveCount(0)

  await blackout.click()
  await expect(slide(popup)).toContainText('John 3:16')

  await blackout.click()
  await expect(slide(popup)).toHaveCount(0)
  await add(page, 'John 1:1')
  await button(page, 'Go live').click()
  await expect(slide(popup)).toContainText('John 1:1')
  await expect(blackout).toHaveAttribute('aria-pressed', 'false')
})

test('switching version changes the deck and the audience screen', async ({ page }) => {
  await add(page, 'Acts 8:37')
  await add(page, 'John 3:16')
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toContainText('his only begotten Son')

  await page.getByLabel('Version').selectOption('BSB')
  await expect(slide(page)).toContainText('His one and only Son')
  await expect(slide(page)).toContainText('John 3:16 · BSB')
  await expect(slide(popup)).toContainText('His one and only Son')
  await expect(slide(popup)).toContainText('John 3:16 · BSB')

  // BSB leaves this verse out, so it stays in the KJV, on screen as well.
  await expect(page.getByRole('listitem').first()).toContainText('Acts 8:37 KJV')
  await page.keyboard.press('ArrowLeft')
  await expect(slide(popup)).toContainText('Acts 8:37 · KJV')
  await page.getByLabel('Version').selectOption('KJV')
  await expect(page.getByRole('listitem').last()).toContainText('John 3:16 KJV')
  await page.getByLabel('Version').selectOption('BSB')
  await expect(page.getByRole('listitem').last()).toContainText('John 3:16 BSB')
  await expect(slide(popup)).toContainText('Acts 8:37 · KJV')

  await page.reload()
  await expect(page.getByLabel('Version')).toHaveValue('BSB')
  await add(page, 'Jude 1:3')
  await expect(slide(page)).toContainText('Jude 1:3 · BSB')
})

test('a verse that cannot be added is explained and stays in the box', async ({ page }) => {
  const box = page.getByPlaceholder('John 1:1')
  const problem = page.getByRole('alert')

  await add(page, 'John 3:99')
  await expect(problem).toHaveText('John 3:99 is not in the KJV.')
  await expect(box).toHaveValue('John 3:99')

  await add(page, 'Hezekiah 3:16')
  await expect(problem).toHaveText('Type a verse like John 3:16.')

  await box.fill('John 3:16')
  await box.press('Enter')
  await expect(problem).toHaveCount(0)
  await expect(box).toHaveValue('')
  await expect(page.getByRole('listitem')).toHaveCount(1)
})

test('a version that fails to load can be retried', async ({ page }) => {
  await add(page, 'John 3:16')
  await page.route('**/bibles/bsb.json', (route) => route.abort())
  await page.getByLabel('Version').selectOption('BSB')
  await expect(page.getByRole('alert')).toContainText('Could not load the BSB.')
  await expect(button(page, 'Add')).toBeDisabled()
  await expect(slide(page)).toContainText('John 3:16 · KJV')

  await page.unroute('**/bibles/bsb.json')
  await button(page, 'Try again').click()
  await expect(slide(page)).toContainText('John 3:16 · BSB')
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('a slow download does not override a later choice', async ({ page }) => {
  await add(page, 'John 3:16')
  const slow = page.waitForResponse('**/bibles/bsb.json')
  await page.route('**/bibles/bsb.json', async (route) => {
    await new Promise((done) => setTimeout(done, 300))
    await route.continue()
  })
  await page.getByLabel('Version').selectOption('BSB')
  await page.getByLabel('Version').selectOption('KJV')
  await (await slow).finished()
  await page.waitForTimeout(300) // Long enough for a late switch to show up.
  await expect(slide(page)).toContainText('John 3:16 · KJV')
})

test('a range of verses shares one slide', async ({ page }) => {
  await add(page, 'Ps 23:1-6')
  await expect(page.getByRole('listitem')).toHaveCount(1)
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toContainText('I shall not want. He maketh me to lie down')
  await expect(slide(popup)).toContainText('dwell in the house of the LORD for ever.')
  await expect(slide(popup)).toContainText('Psalm 23:1-6 · KJV')

  await page.getByLabel('Version').selectOption('BSB')
  await expect(slide(page)).toContainText('He makes me lie down in green pastures')
  await expect(slide(page)).toContainText('Psalm 23:1-6 · BSB')
})

test('a range close to the limit stays inside the margins and readable', async ({ page }) => {
  await add(page, 'Ps 91:1-16')
  for (const version of ['KJV', 'BSB']) {
    await page.getByLabel('Version').selectOption(version)
    await expect(slide(page)).toContainText(`Psalm 91:1-16 · ${version}`)
    const { fontSize, referenceSize, top, bottom } = await measure(page)
    expect(parseInt(fontSize)).toBeGreaterThanOrEqual(36)
    expect(parseInt(referenceSize)).toBeGreaterThanOrEqual(28)
    expect(top).toBeGreaterThanOrEqual(MARGIN)
    expect(bottom).toBeGreaterThanOrEqual(MARGIN)
  }
})

test('a range that is too long for one slide is refused', async ({ page }) => {
  await add(page, 'Ps 119:1-176')
  await expect(page.getByRole('alert')).toHaveText(
    'Psalm 119:1-176 is too long for one slide. Try fewer verses.'
  )
  await expect(page.getByRole('listitem')).toHaveCount(0)
})

test.describe('arrow keys', () => {
  test.beforeEach(async ({ page }) => {
    for (const ref of ['John 1:1', 'John 1:2', 'John 1:3']) await add(page, ref)
    await page.getByRole('button', { name: /^John 1:1/ }).click()
  })

  test('put the next or previous slide live', async ({ page }) => {
    const opened = page.waitForEvent('popup')
    await page.keyboard.press('ArrowRight') // Nothing is live yet, so this starts the deck.
    const popup = await opened
    await expect(slide(popup)).toContainText('John 1:1 ·')

    for (const [key, ref] of [
      ['ArrowRight', 'John 1:2'],
      ['PageDown', 'John 1:3'],
      ['ArrowRight', 'John 1:3'],
      ['PageUp', 'John 1:2'],
      ['ArrowLeft', 'John 1:1'],
    ]) {
      await page.keyboard.press(key)
      await expect(slide(popup)).toContainText(`${ref} ·`)
      await expect(slide(page)).toContainText(`${ref} ·`)
      await expect(page.getByRole('listitem').filter({ hasText: 'LIVE' })).toContainText(ref)
    }
  })

  test('also work in the popup, which has the keyboard after F11', async ({ page }) => {
    const popup = await goLiveInNewPopup(page)
    await expect(slide(popup)).toContainText('John 1:1 ·')
    await popup.keyboard.press('ArrowRight')
    await expect(slide(popup)).toContainText('John 1:2 ·')
    await popup.keyboard.press('PageUp')
    await expect(slide(popup)).toContainText('John 1:1 ·')
  })

  test('are left alone while typing a verse', async ({ page }) => {
    const popup = await goLiveInNewPopup(page)
    const box = page.getByPlaceholder('John 1:1')
    const live = page.getByRole('listitem').filter({ hasText: 'LIVE' })

    await box.fill('John 3')
    await box.press('ArrowLeft')
    await box.press('ArrowRight')
    await expect(live).toContainText('John 1:1')

    await box.fill('') // An empty box still has focus after adding a verse.
    await box.press('ArrowRight')
    await expect(slide(popup)).toContainText('John 1:2 ·')
  })

  test('do not change the font or version when those have focus', async ({ page }) => {
    const popup = await goLiveInNewPopup(page)
    const font = page.getByLabel('Max font')
    const version = page.getByLabel('Version')

    await font.press('PageDown')
    await expect(slide(popup)).toContainText('John 1:2 ·')
    await expect(font).toHaveValue('96')
    await version.press('ArrowRight')
    await expect(slide(popup)).toContainText('John 1:3 ·')
    await expect(version).toHaveValue('KJV')

    await font.press('ArrowUp') // Up and down still work for keyboard users.
    await expect(font).toHaveValue('98')
  })

  test('move one slide per press, and ignore shortcuts', async ({ page }) => {
    const popup = await goLiveInNewPopup(page)
    await page.keyboard.press('Shift+ArrowRight')
    await page.keyboard.down('ArrowRight')
    await page.keyboard.down('ArrowRight') // Held down, so this is a repeat.
    await page.keyboard.up('ArrowRight')
    await expect(slide(popup)).toContainText('John 1:2 ·')
    await expect(page.getByRole('listitem').filter({ hasText: 'LIVE' })).toContainText('John 1:2')
  })
})

test.describe('reordering the deck', () => {
  const order = (page: Page, ...refs: string[]) =>
    expect(page.getByRole('listitem')).toContainText(refs)

  test.beforeEach(async ({ page }) => {
    for (const ref of ['John 1:1', 'John 1:2', 'John 1:3']) await add(page, ref)
  })

  for (const grab of ['Move John 1:1', 'John 1:1 KJV']) {
    test(`by dragging "${grab}"`, async ({ page }) => {
      await page.getByRole('button', { name: /^John 1:1/ }).click()
      const popup = await goLiveInNewPopup(page)

      await page.getByRole('button', { name: grab }).hover()
      await page.mouse.down()
      const last = (await page.getByRole('listitem').last().boundingBox())!
      await page.mouse.move(last.x + 100, last.y + last.height / 2, { steps: 15 })
      await order(page, 'John 1:2', 'John 1:3', 'John 1:1') // Already in place before letting go.
      await page.mouse.up()
      await order(page, 'John 1:2', 'John 1:3', 'John 1:1')

      await expect(slide(popup)).toContainText('John 1:1 ·')
      await page.keyboard.press('ArrowLeft')
      await expect(slide(popup)).toContainText('John 1:3 ·')

      await page.reload()
      await order(page, 'John 1:2', 'John 1:3', 'John 1:1')
    })
  }

  test('with the keyboard', async ({ page }) => {
    const handle = page.getByRole('button', { name: 'Move John 1:1' })
    await handle.focus()
    await page.keyboard.press('ArrowDown')
    await order(page, 'John 1:2', 'John 1:1', 'John 1:3')
    await expect(handle).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown') // Already last.
    await order(page, 'John 1:2', 'John 1:3', 'John 1:1')
    await page.keyboard.press('ArrowUp')
    await order(page, 'John 1:2', 'John 1:1', 'John 1:3')
  })
})

test.describe('the look of a slide', () => {
  const look = (page: Page) =>
    slide(page).evaluate((el) => {
      const { backgroundColor, color, fontFamily } = getComputedStyle(el)
      return { backgroundColor, color, fontFamily }
    })
  const NAVY = 'rgb(0, 0, 128)'
  const YELLOW = 'rgb(255, 255, 0)'

  test('colors change on both screens, can be swapped, and are remembered', async ({ page }) => {
    await add(page, 'John 3:16')
    const popup = await goLiveInNewPopup(page)
    await page.getByLabel('Background').fill('#000080')
    await page.getByLabel('Text color').fill('#ffff00')
    for (const screen of [page, popup]) {
      await expect.poll(() => look(screen)).toMatchObject({ backgroundColor: NAVY, color: YELLOW })
    }

    await button(page, 'Swap colors').click()
    await expect.poll(() => look(popup)).toMatchObject({ backgroundColor: YELLOW, color: NAVY })

    await page.reload()
    await expect(page.getByLabel('Background')).toHaveValue('#ffff00')
    await expect(page.getByLabel('Text color')).toHaveValue('#000080')
  })

  /** Waits for font files that are still loading, then checks the margins. */
  async function expectToFit(screen: Page) {
    await screen.evaluate(() => document.fonts.ready.then(() => undefined))
    const { top, bottom } = await measure(screen)
    expect(top).toBeGreaterThanOrEqual(MARGIN)
    expect(bottom).toBeGreaterThanOrEqual(MARGIN)
  }

  test('every font looks different, and text still fits', async ({ page }) => {
    await add(page, 'Ps 23:1-6')
    const popup = await goLiveInNewPopup(page)
    const font = page.getByLabel(/^Font/)
    const names = await font.getByRole('option').allTextContents()
    const widths = new Set<number>()

    for (const name of names) {
      await font.selectOption(name)
      const { fontFamily } = await look(page)
      await expect.poll(async () => (await look(popup)).fontFamily).toBe(fontFamily)
      await expectToFit(popup)
      // A font that is missing or misspelled would be as wide as the one shown in its place.
      const width = await popup.evaluate((family) => {
        const context = document.createElement('canvas').getContext('2d')!
        context.font = `600 100px ${family}`
        return context.measureText('For God so loved the world').width
      }, fontFamily)
      widths.add(width)
    }
    expect(names).toHaveLength(9)
    expect(widths.size).toBe(9)

    await page.reload()
    await expect(font).toHaveValue(names[8])
  })

  test('text is fitted again when a font arrives late', async ({ page }) => {
    await page.context().route('**/fonts/*.woff2', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 500))
      await route.continue()
    })
    await add(page, 'Ps 23:1-6')
    const popup = await goLiveInNewPopup(page)
    await page.getByLabel(/^Font/).selectOption('Montserrat') // Wider than the font it replaces.
    await expect.poll(async () => (await look(popup)).fontFamily).toContain('Montserrat')
    await expectToFit(popup)
    await expectToFit(page)
  })
})
