import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getSpeechRecognitionConstructor,
  speechIsSupported,
  speechTokens,
  type SpeechRecognitionLike,
} from '../lib/speech'
import type { SpeechError } from '../types'

export type SpeechStatus = 'unsupported' | 'idle' | 'starting' | 'listening' | 'error'

interface UseSpeechRecognitionOptions {
  onTranscript: (tokens: string[], text: string, isFinal: boolean) => void
  onError?: () => void
  lang?: string
}

function speechErrorMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access is blocked. Allow it in Chrome, then try again.'
    case 'audio-capture':
      return 'No microphone was found. Check your input device and try again.'
    case 'network':
      return 'Chrome’s speech service is unreachable. Check your connection or use auto pace.'
    default:
      return 'Voice recognition stopped unexpectedly. You can restart it or use auto pace.'
  }
}

export function useSpeechRecognition({ onTranscript, onError, lang }: UseSpeechRecognitionOptions) {
  const [supported] = useState(() => speechIsSupported())
  const [status, setStatus] = useState<SpeechStatus>(supported ? 'idle' : 'unsupported')
  const [error, setError] = useState<SpeechError | null>(null)
  const [heardText, setHeardText] = useState('')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const shouldListenRef = useRef(false)
  const restartTimerRef = useRef<number | null>(null)
  const transcriptRef = useRef(onTranscript)
  const errorRef = useRef(onError)
  const langRef = useRef(lang)
  const sessionRef = useRef(0)

  useEffect(() => {
    transcriptRef.current = onTranscript
    errorRef.current = onError
    langRef.current = lang
  }, [onTranscript, onError, lang])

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

    const recognition = new Recognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.lang = langRef.current ?? (navigator.language || 'en-US')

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
      if (event.error === 'aborted') return
      if (event.error === 'no-speech') return

      if (event.error === 'network') {
        shouldListenRef.current = false
        clearRestartTimer()
        setStatus('error')
        setError({ code: event.error, message: speechErrorMessage(event.error) })
        errorRef.current?.()
        return
      }

      if (event.error === 'not-allowed' || event.error === 'service-not-allowed' || event.error === 'audio-capture') {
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
          setStatus('error')
          setError({ code: 'restart-failed', message: speechErrorMessage('restart-failed') })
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
    }
  }, [clearRestartTimer, supported])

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
    isListening: status === 'listening' || status === 'starting',
    start,
    stop,
  }
}
