export interface SpeechAlternativeLike {
  transcript: string
  confidence: number
}

export interface SpeechResultLike {
  readonly isFinal: boolean
  readonly length: number
  [index: number]: SpeechAlternativeLike
}

export interface SpeechResultListLike {
  readonly length: number
  [index: number]: SpeechResultLike
}

export interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number
  readonly results: SpeechResultListLike
}

export interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string
  readonly message: string
}

export interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  processLocally?: boolean
  onaudiostart: ((event: Event) => void) | null
  onaudioend: ((event: Event) => void) | null
  onend: ((event: Event) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onstart: ((event: Event) => void) | null
  start(): void
  stop(): void
  abort(): void
}

export type OnDeviceAvailability = 'available' | 'downloadable' | 'downloading' | 'unavailable'

export type OnDeviceSpeechState =
  | 'checking'
  | 'unsupported'
  | OnDeviceAvailability
  | 'installing'
  | 'error'

export type SpeechEngine = 'cloud' | 'on-device'

export interface SpeechRecognitionConstructorLike {
  new (): SpeechRecognitionLike
  available?: (options: {
    langs: string[]
    processLocally?: boolean
  }) => Promise<OnDeviceAvailability>
  install?: (options: { langs: string[]; processLocally?: boolean }) => Promise<boolean>
}

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructorLike | null {
  if (typeof window === 'undefined') return null

  const speechWindow = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructorLike
    webkitSpeechRecognition?: SpeechRecognitionConstructorLike
  }

  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null
}

export function speechIsSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null
}

export function canCheckOnDeviceSpeech(): boolean {
  const Recognition = getSpeechRecognitionConstructor()
  return typeof Recognition?.available === 'function' && typeof Recognition.install === 'function'
}

export function speechTokens(text: string): string[] {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[’'\u2018\u2019`]/g, '')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
}
