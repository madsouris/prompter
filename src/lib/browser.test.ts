import { describe, expect, it } from 'vitest'
import { browserSupportMessage, detectBrowser } from './browser'

const chromeUa =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36'

describe('detectBrowser', () => {
  it('recognizes Google Chrome', () => {
    expect(detectBrowser(chromeUa)).toEqual({ name: 'Chrome', isChrome: true })
  })

  it('recognizes Chromium from the user agent or client hints', () => {
    expect(
      detectBrowser('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) Chromium/143.0.0.0 Safari/537.36'),
    ).toEqual({ name: 'Chromium', isChrome: true })
    expect(detectBrowser(chromeUa, [{ brand: 'Chromium' }])).toEqual({
      name: 'Chromium',
      isChrome: true,
    })
  })

  it('does not mistake Chromium-based browsers for Chrome', () => {
    expect(
      detectBrowser(`${chromeUa} Edg/143.0.0.0`, [{ brand: 'Microsoft Edge' }]),
    ).toEqual({ name: 'Edge', isChrome: false })
    expect(detectBrowser(`${chromeUa} OPR/120.0.0.0`)).toEqual({ name: 'Opera', isChrome: false })
    expect(detectBrowser(`${chromeUa} Brave/1.0`)).toEqual({ name: 'Brave', isChrome: false })
    expect(detectBrowser(`${chromeUa} Vivaldi/7.0`)).toEqual({ name: 'Vivaldi', isChrome: false })
  })

  it('recognizes Safari and Firefox', () => {
    expect(
      detectBrowser(
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
      ),
    ).toEqual({ name: 'Safari', isChrome: false })
    expect(
      detectBrowser('Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:143.0) Gecko/20100101 Firefox/143.0'),
    ).toEqual({ name: 'Firefox', isChrome: false })
  })

  it('falls back to Other for unknown user agents', () => {
    expect(detectBrowser('SomeInstrument/1.0')).toEqual({ name: 'Other', isChrome: false })
  })
})

describe('browserSupportMessage', () => {
  it('confirms voice follow in Chrome', () => {
    expect(browserSupportMessage({ name: 'Chrome', isChrome: true }, true)).toEqual({
      supported: true,
      message: 'Chrome detected — voice follow is ready',
    })
  })

  it('warns other browsers that voice follow needs Chrome', () => {
    expect(browserSupportMessage({ name: 'Firefox', isChrome: false }, true)).toEqual({
      supported: false,
      message: 'Firefox detected — voice follow only works in Chrome',
    })
  })

  it('does not claim Chrome is ready when recognition is unavailable', () => {
    expect(browserSupportMessage({ name: 'Chrome', isChrome: true }, false)).toEqual({
      supported: false,
      message: 'Chrome detected — voice recognition is unavailable',
    })
  })

  it('keeps the warning short for an unknown browser', () => {
    expect(browserSupportMessage({ name: 'Other', isChrome: false }, false)).toEqual({
      supported: false,
      message: 'Voice follow only works in Chrome',
    })
  })
})
