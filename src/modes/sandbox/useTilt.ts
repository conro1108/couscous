import { useCallback, useEffect, useRef, useState } from 'react'

type Vec = { x: number; y: number }

/**
 * Device-orientation gravity. iOS 13+ gates the sensor behind a permission
 * prompt that must be triggered by a user gesture, hence the explicit toggle
 * rather than requesting on mount.
 */
export function useTilt() {
  // Stable identity: the render loop reads this every frame without re-subscribing.
  const vec = useRef<Vec>({ x: 0, y: 1 })
  const [enabled, setEnabled] = useState(false)

  const supported =
    typeof window !== 'undefined' && 'DeviceOrientationEvent' in window

  useEffect(() => {
    if (!enabled) {
      vec.current = { x: 0, y: 1 }
      return
    }

    const onOrient = (e: DeviceOrientationEvent) => {
      // beta: front/back tilt (-180..180), gamma: left/right (-90..90).
      const beta = ((e.beta ?? 0) * Math.PI) / 180
      const gamma = ((e.gamma ?? 0) * Math.PI) / 180

      // Holding the phone upright should still read as "down".
      let x = Math.sin(gamma)
      let y = Math.sin(beta - Math.PI / 4) + 0.55

      const len = Math.hypot(x, y)
      if (len > 1) {
        x /= len
        y /= len
      }
      vec.current = { x, y }
    }

    window.addEventListener('deviceorientation', onOrient)
    return () => window.removeEventListener('deviceorientation', onOrient)
  }, [enabled])

  const toggle = useCallback(async () => {
    if (enabled) {
      setEnabled(false)
      return
    }

    const DOE = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>
    }

    if (typeof DOE?.requestPermission === 'function') {
      try {
        if ((await DOE.requestPermission()) !== 'granted') return
      } catch {
        return
      }
    }
    setEnabled(true)
  }, [enabled])

  return { vec, supported, enabled, toggle }
}
