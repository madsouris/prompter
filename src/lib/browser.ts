export type BrowserName =
  | 'Chrome'
  | 'Chromium'
  | 'Edge'
  | 'Firefox'
  | 'Safari'
  | 'Opera'
  | 'Brave'
  | 'Vivaldi'
  | 'Other'

export interface BrowserInfo {
  name: BrowserName
  isChrome: boolean
}

interface Brand {
  brand: string
}

const CHROME_UA = /(?:Chrome|CriOS|HeadlessChrome)\//

export function detectBrowser(userAgent: string, brands: readonly Brand[] = []): BrowserInfo {
  const brandNames = brands.map((item) => item.brand)
  const hasBrand = (name: string) => brandNames.includes(name)

  if (hasBrand('Brave') || /Brave\//.test(userAgent)) return { name: 'Brave', isChrome: false }
  if (hasBrand('Microsoft Edge') || /Edg(?:e|A|iOS)?\//.test(userAgent)) {
    return { name: 'Edge', isChrome: false }
  }
  if (hasBrand('Opera') || /OPR\//.test(userAgent)) return { name: 'Opera', isChrome: false }
  if (/Vivaldi\//.test(userAgent)) return { name: 'Vivaldi', isChrome: false }
  if (/Firefox\//.test(userAgent)) return { name: 'Firefox', isChrome: false }
  if (hasBrand('Google Chrome')) return { name: 'Chrome', isChrome: true }
  if (hasBrand('Chromium')) return { name: 'Chromium', isChrome: true }
  if (/Chromium\//.test(userAgent)) return { name: 'Chromium', isChrome: true }
  if (CHROME_UA.test(userAgent)) return { name: 'Chrome', isChrome: true }
  if (/Safari\//.test(userAgent)) return { name: 'Safari', isChrome: false }

  return { name: 'Other', isChrome: false }
}

export interface BrowserSupportMessage {
  supported: boolean
  message: string
}

export function browserSupportMessage(
  browser: BrowserInfo,
  speechSupported: boolean,
): BrowserSupportMessage {
  const supported = browser.isChrome && speechSupported
  const message = supported
    ? `${browser.name} detected — voice follow is ready`
    : browser.isChrome
      ? 'Chrome detected — voice recognition is unavailable'
      : browser.name === 'Other'
        ? 'Voice follow only works in Chrome'
        : `${browser.name} detected — voice follow only works in Chrome`

  return { supported, message }
}

export function detectCurrentBrowser(): BrowserInfo {
  if (typeof navigator === 'undefined') return { name: 'Other', isChrome: false }

  const nav = navigator as Navigator & {
    userAgentData?: { brands?: readonly Brand[] }
  }

  return detectBrowser(nav.userAgent ?? '', nav.userAgentData?.brands ?? [])
}
