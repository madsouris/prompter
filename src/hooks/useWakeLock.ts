import { useEffect } from 'react'

interface WakeLockSentinelLike {
  released: boolean
  release: () => Promise<void>
  addEventListener: (type: 'release', listener: () => void) => void
}

interface WakeLockNavigator {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>
  }
}

export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined') return

    let sentinel: WakeLockSentinelLike | null = null
    let disposed = false

    const request = async () => {
      if (disposed || document.visibilityState !== 'visible') return
      const wakeLock = (navigator as Navigator & WakeLockNavigator).wakeLock
      if (!wakeLock) return

      try {
        sentinel = await wakeLock.request('screen')
      } catch {
        // Wake lock is a nice-to-have. Browsers can deny it silently.
      }
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible' && (!sentinel || sentinel.released)) {
        void request()
      }
    }

    void request()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (sentinel && !sentinel.released) {
        void sentinel.release().catch(() => undefined)
      }
      sentinel = null
    }
  }, [active])
}
