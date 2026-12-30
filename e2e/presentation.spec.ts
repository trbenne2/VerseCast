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
  await button(page, 'Dark').click()
  await expect(slide(popup)).toHaveCSS('background-color', 'rgb(10, 10, 10)')
  await expect(slide(popup)).toContainText('John 3:16')
})

test('settings apply to the popup and the preview', async ({ page }) => {
  await add(page, 'John 3:16')
  const popup = await goLiveInNewPopup(page)
  await expect(slide(popup)).toHaveCSS('background-color', 'rgb(255, 255, 255)')

  await button(page, 'Dark').click()
  await page.getByLabel('Max font').fill('60')
  await page.getByLabel('Padding').uncheck()
  await page.getByLabel('Show ref').uncheck()

  for (const view of [popup, page]) {
    await expect(slide(view)).toHaveCSS('background-color', 'rgb(10, 10, 10)')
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
