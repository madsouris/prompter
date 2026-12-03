import { expect, test, type Page } from '@playwright/test'

const FAKE_SPEECH = () => {
  let onDeviceInstalled = false

  class FakeRecognition {
    static async available() {
      return onDeviceInstalled ? 'available' : 'downloadable'
    }

    static async install() {
      onDeviceInstalled = true
      return true
    }

    continuous = true
    interimResults = true
    lang = 'en-US'
    maxAlternatives = 1
    processLocally = false
    onstart: ((event: Event) => void) | null = null
    onend: ((event: Event) => void) | null = null
    onerror: ((event: { error: string; message?: string }) => void) | null = null
    onresult: ((event: unknown) => void) | null = null
    onaudiostart: ((event: Event) => void) | null = null
    onaudioend: ((event: Event) => void) | null = null

    start() {
      ;(window as Window & { __speech?: FakeRecognition }).__speech = this
      window.setTimeout(() => this.onstart?.(new Event('start')), 20)
    }

    stop() {
      window.setTimeout(() => this.onend?.(new Event('end')), 10)
    }

    abort() {}
  }

  const speechWindow = window as Window & {
    SpeechRecognition?: typeof FakeRecognition
    webkitSpeechRecognition?: typeof FakeRecognition
    __speech?: FakeRecognition
    __emitSpeech?: (text: string) => void
    __emitSpeechError?: (code: string) => void
  }

  speechWindow.SpeechRecognition = FakeRecognition
  speechWindow.webkitSpeechRecognition = FakeRecognition

  speechWindow.__emitSpeech = (text: string) => {
    const recognition = speechWindow.__speech
    if (!recognition?.onresult) return
    const results = {
      0: { 0: { transcript: text, confidence: 1 }, isFinal: false, length: 1 },
      length: 1,
    }
    recognition.onresult({ resultIndex: 0, results })
  }

  speechWindow.__emitSpeechError = (code: string) => {
    const recognition = speechWindow.__speech
    if (!recognition?.onerror) return
    recognition.onerror({ error: code, message: '' })
  }
}

async function prepare(page: Page) {
  await page.addInitScript(FAKE_SPEECH)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Paste your script/i })).toBeVisible()
}

test('edits a script, switches theme, and shows sentence-aware stats', async ({ page }) => {
  await prepare(page)
  const script =
    'First light. The room is quiet. This is a deliberately long sentence, with clauses, so the prompter can decide where a calm breath belongs.'
  await page.getByLabel('Script editor').fill(script)
  await expect(page.locator('.editor-footer')).toContainText('3 sentences')
  await expect(page.locator('.editor-footer')).toContainText('words')

  await page.getByRole('button', { name: 'Dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByText('Saved locally')).toBeVisible()
})

test('jumps from the hero to the focused editor', async ({ page }) => {
  await prepare(page)
  await page.getByRole('button', { name: 'Jump to the script' }).click()
  await expect(page.getByLabel('Script editor')).toBeFocused()
})

test('names the browser in the hero and keeps the header tools consistent', async ({ page }) => {
  await prepare(page)
  await expect(page.locator('.hero__kicker')).toContainText('Chrome detected')
  await expect(page.locator('.hero__kicker')).toContainText('voice follow is ready')
  await expect(page.locator('.hero__tally')).toHaveAttribute('data-state', 'supported')
  await expect(page.getByText('Chrome voice engine ready')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Open Prompter on GitHub' })).toBeVisible()
  await expect(page.locator('.launch-button__title')).toHaveCSS('font-family', /Archivo/)
  await expect(page.locator('.launch-button')).toHaveCSS('height', '64px')
})

test('stretches the script panel to the height of the stage panel', async ({ page }) => {
  await prepare(page)
  const script = await page.locator('#script').boundingBox()
  const stage = await page.locator('.panel').nth(1).boundingBox()
  expect(script).not.toBeNull()
  expect(stage).not.toBeNull()
  expect(Math.abs((script?.height ?? 0) - (stage?.height ?? 0))).toBeLessThan(2)
})

test('opens the privacy page from the footer and returns', async ({ page }) => {
  await prepare(page)
  await page.getByRole('link', { name: 'Privacy' }).click()
  await expect(page.getByRole('heading', { name: /Your script stays here/i })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'We collect nothing' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Chrome processes the voice' })).toBeVisible()
  await expect(page.getByRole('button', { name: /View source on GitHub/ })).toBeVisible()

  await page.getByRole('button', { name: 'Back to Prompter' }).click()
  await expect(page.getByLabel('Script editor')).toBeVisible()
})

test('manual mode uses arrow keys only', async ({ page }) => {
  await prepare(page)
  await page.getByRole('switch', { name: 'Enable auto pace' }).click()
  await expect(page.getByRole('switch', { name: 'Enable voice follow' })).toBeDisabled()
  await page.getByRole('button', { name: 'Start prompter in full screen' }).click()

  await expect(page.locator('.prompter__top-state')).toContainText('Manual')
  await expect(page.getByRole('button', { name: 'Manual mode — use the arrow keys' })).toBeDisabled()
  await expect(page.locator('.prompter__line.is-active')).toHaveText('Good evening.')

  await page.keyboard.press('ArrowDown')
  await expect(page.locator('.prompter__line.is-active')).toHaveText('The room is yours.')

  await page.keyboard.press('Escape')
  await expect(page.getByLabel('Script editor')).toBeVisible()
})

test('launches the prompter, follows a mock transcript, and pauses', async ({ page }) => {
  await prepare(page)
  await page.getByRole('button', { name: 'Start prompter in full screen' }).click()
  await expect(page.locator('.prompter')).toBeVisible()
  await expect(page.locator('.prompter__mic-label')).toContainText('Voice follow')

  await page.waitForTimeout(500)
  await page.evaluate(() => {
    ;(window as Window & { __emitSpeech?: (text: string) => void }).__emitSpeech?.('this is prompter a quiet instrument')
  })

  await expect(page.locator('.prompter__word.is-current')).toHaveText('instrument')
  const scrollTop = await page.locator('.prompter__scroller .lg-scroll-view').evaluate((element) => element.scrollTop)
  expect(scrollTop).toBeGreaterThan(0)

  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(page.locator('.prompter__top-state')).toContainText('Paused')

  await page.keyboard.press('Escape')
  await expect(page.locator('.prompter')).toHaveCount(0)
  await expect(page.getByLabel('Script editor')).toBeVisible()
})

test('changes typography from the live controls drawer', async ({ page }) => {
  await prepare(page)
  await page.getByRole('button', { name: 'Start prompter in full screen' }).click()
  await page.getByRole('button', { name: 'Open controls' }).click()
  await expect(page.getByRole('dialog', { name: 'Prompter controls' })).toBeVisible()
  await expect(page.getByText('On-device recognition')).toBeVisible()

  await page.getByRole('switch', { name: 'Auto pace' }).click()
  await expect(page.locator('.prompter__top-state')).toContainText('Manual')

  await page.getByRole('radio', { name: 'Mono' }).click()
  await expect(page.getByRole('radio', { name: 'Mono' })).toHaveAttribute('aria-checked', 'true')
  const selectedIndex = await page.locator('.typeface').evaluate((element) => {
    return getComputedStyle(element).getPropertyValue('--lg-index').trim()
  })
  expect(selectedIndex).toBe('2')
  await expect(page.locator('.prompter__content')).toHaveCSS('font-family', /Spline Sans Mono/)

  await page.getByRole('button', { name: 'Done', exact: true }).click()
  await page
    .getByRole('toolbar', { name: 'Prompter controls' })
    .getByRole('button', { name: 'Exit prompter' })
    .click()
  await expect(page.getByLabel('Script editor')).toBeVisible()
})

test('keeps the controls column centred when the sheet expands', async ({ page }) => {
  await prepare(page)
  await page.getByRole('button', { name: 'Start prompter in full screen' }).click()
  await page.getByRole('button', { name: 'Open controls' }).click()
  await page.getByRole('button', { name: 'Resize' }).click()
  await page.waitForTimeout(800)

  const centred = await page.evaluate(() => {
    const panel = document.querySelector('.lg-sheet-panel')
    const body = document.querySelector('.lg-sheet-body')
    if (!panel || !body) return false
    const panelRect = panel.getBoundingClientRect()
    const bodyRect = body.getBoundingClientRect()
    const expectedLeft = panelRect.left + (panelRect.width - bodyRect.width) / 2
    return Math.abs(bodyRect.left - expectedLeft) < 2
  })

  expect(centred).toBe(true)
})

test('recovers from a cloud speech failure with on-device recognition', async ({ page }) => {
  await prepare(page)
  await page.getByRole('button', { name: 'Start prompter in full screen' }).click()
  await page.waitForTimeout(600)

  await page.evaluate(() => {
    ;(window as Window & { __emitSpeechError?: (code: string) => void }).__emitSpeechError?.('network')
  })

  await expect(page.locator('.prompter__alert')).toContainText('cloud speech service is unreachable')
  await page.getByRole('button', { name: 'Install on-device' }).click()
  await expect(page.locator('.prompter__alert')).toHaveCount(0)
  await expect(page.locator('.prompter__engine')).toHaveText('local')
})

test('keeps the studio usable at a phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await prepare(page)
  await expect(page.getByLabel('Script editor')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start prompter in full screen' })).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBe(0)
})
