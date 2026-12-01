import { useCallback, useEffect, useRef, useState } from 'react'
import {
  canCheckOnDeviceSpeech,
  getSpeechRecognitionConstructor,
  speechIsSupported,
  speechTokens,
  type OnDeviceSpeechState,
  type SpeechEngine,
  type SpeechRecognitionLike,
} from '../lib/speech'
import type { SpeechError } from '../types'

export type SpeechStatus = 'unsupported' | 'idle' | 'starting' | 'listening' | 'error'

interface UseSpeechRecognitionOptions {
  onTranscript: (tokens: string[], text: string, isFinal: boolean) => void
  onError?: () => void
  lang?: string
}

function resolveLanguage(lang?: string): string {
  if (lang) return lang
  if (typeof navigator !== 'undefined' && navigator.language) return navigator.language
  return 'en-US'
}

function speechErrorMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access is blocked. Allow it in Chrome, then try again.'
    case 'audio-capture':
      return 'No microphone was found. Check your input device and try again.'
    case 'network':
      return 'Chrome’s cloud speech service is unreachable. Retry, use on-device speech if available, or switch to auto pace.'
    case 'language-not-supported':
      return 'The on-device language pack is not ready. Retry to use Chrome cloud speech, or install it from Controls.'
    default:
      return 'Voice recognition stopped unexpectedly. You can restart it or use auto pace.'
  }
}

export function useSpeechRecognition({ onTranscript, onError, lang }: UseSpeechRecognitionOptions) {
  const [supported] = useState(() => speechIsSupported())
  const [language] = useState(() => resolveLanguage(lang))
  const [status, setStatus] = useState<SpeechStatus>(supported ? 'idle' : 'unsupported')
  const [error, setError] = useState<SpeechError | null>(null)
  const [heardText, setHeardText] = useState('')
  const [engine, setEngine] = useState<SpeechEngine | null>(null)
  const [onDeviceState, setOnDeviceState] = useState<OnDeviceSpeechState>(() =>
    canCheckOnDeviceSpeech() ? 'checking' : 'unsupported',
  )
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const shouldListenRef = useRef(false)
  const localReadyRef = useRef(false)
  const restartTimerRef = useRef<number | null>(null)
  const transcriptRef = useRef(onTranscript)
  const errorRef = useRef(onError)
  const sessionRef = useRef(0)

  useEffect(() => {
    transcriptRef.current = onTranscript
    errorRef.current = onError
  }, [onTranscript, onError])

  useEffect(() => {
    const Recognition = getSpeechRecognitionConstructor()
    if (!Recognition?.available || !Recognition.install) return

    let cancelled = false

    Recognition.available({ langs: [language], processLocally: true })
      .then((availability) => {
        if (cancelled) return
        localReadyRef.current = availability === 'available'
        setOnDeviceState(availability)
      })
      .catch(() => {
        if (!cancelled) setOnDeviceState('error')
      })

    return () => {
      cancelled = true
    }
  }, [language])

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current)
      restartTimerRef.current = null
    }
  }, [])

  const stop = useCallback(() => {
    shouldListenRef.current = false
    sessionRef.current += 1
    clearRestartTimer()
    const recognition = recognitionRef.current
    recognitionRef.current = null
    if (recognition) {
      try {
        recognition.abort()
      } catch {
        // The engine may already be closed.
      }
    }
    setStatus(supported ? 'idle' : 'unsupported')
  }, [clearRestartTimer, supported])

  const start = useCallback(() => {
    if (!supported) return

    clearRestartTimer()
    setError(null)
    setStatus('starting')
    setHeardText('')
    shouldListenRef.current = true
    sessionRef.current += 1
    const session = sessionRef.current

    const existing = recognitionRef.current
    if (existing) {
      try {
        existing.abort()
      } catch {
        // Ignore an already-closed session.
      }
    }

    const Recognition = getSpeechRecognitionConstructor()
    if (!Recognition) {
      setStatus('unsupported')
      return
    }

    const useLocal = localReadyRef.current
    const recognition = new Recognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.lang = language

    try {
      recognition.processLocally = useLocal
    } catch {
      // Older engines may expose a read-only or missing property.
    }

    setEngine(useLocal ? 'on-device' : 'cloud')

    recognition.onstart = () => {
      if (session === sessionRef.current && shouldListenRef.current) setStatus('listening')
    }

    recognition.onresult = (event) => {
      if (session !== sessionRef.current) return
      const parts: string[] = []
      let isFinal = true

      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index]
        if (!result) continue
        const alternative = result[0]
        if (alternative?.transcript) parts.push(alternative.transcript)
        if (!result.isFinal) isFinal = false
      }

      const text = parts.join(' ').replace(/\s+/g, ' ').trim()
      if (!text) return

      setHeardText(text)
      setStatus('listening')
      transcriptRef.current(speechTokens(text), text, isFinal)
    }

    recognition.onerror = (event) => {
      if (session !== sessionRef.current) return
      if (event.error === 'aborted' || event.error === 'no-speech') return

      if (event.error === 'language-not-supported') {
        localReadyRef.current = false
        setOnDeviceState('error')
        setEngine('cloud')
      }

      if (
        event.error === 'network' ||
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed' ||
        event.error === 'audio-capture' ||
        event.error === 'language-not-supported'
      ) {
        shouldListenRef.current = false
        clearRestartTimer()
        setStatus('error')
        setError({ code: event.error, message: speechErrorMessage(event.error) })
        errorRef.current?.()
      }
    }

    recognition.onend = () => {
      if (session !== sessionRef.current) return
      if (!shouldListenRef.current) {
        setStatus(supported ? 'idle' : 'unsupported')
        return
      }

      clearRestartTimer()
      restartTimerRef.current = window.setTimeout(() => {
        if (!shouldListenRef.current) return
        const current = recognitionRef.current
        if (!current) return
        try {
          current.start()
          setStatus('starting')
        } catch {
          shouldListenRef.current = false
          setStatus('error')
          setError({ code: 'restart-failed', message: speechErrorMessage('restart-failed') })
          errorRef.current?.()
        }
      }, 320)
    }

    recognitionRef.current = recognition

    try {
      recognition.start()
    } catch {
      shouldListenRef.current = false
      setStatus('error')
      setError({ code: 'start-failed', message: speechErrorMessage('start-failed') })
      errorRef.current?.()
    }
  }, [clearRestartTimer, language, supported])

  const installOnDevice = useCallback(async () => {
    const Recognition = getSpeechRecognitionConstructor()
    if (!Recognition?.install) {
      setOnDeviceState('unsupported')
      return false
    }

    setOnDeviceState('installing')

    try {
      const installed = await Recognition.install({ langs: [language], processLocally: true })
      if (!installed) {
        setOnDeviceState('error')
        return false
      }

      localReadyRef.current = true
      setOnDeviceState('available')
      setError(null)
      return true
    } catch {
      setOnDeviceState('error')
      return false
    }
  }, [language])

  useEffect(() => {
    return () => {
      shouldListenRef.current = false
      sessionRef.current += 1
      clearRestartTimer()
      const recognition = recognitionRef.current
      recognitionRef.current = null
      if (recognition) {
        try {
          recognition.abort()
        } catch {
          // Engine already closed.
        }
      }
    }
  }, [clearRestartTimer])

  return {
    supported,
    status,
    error,
    heardText,
    language,
    engine,
    onDeviceState,
    isListening: status === 'listening' || status === 'starting',
    start,
    stop,
    installOnDevice,
  }
}
