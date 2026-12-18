import { useEffect, useRef, useState } from 'react'
import {
  orientationGravity,
  screenGravity,
  smoothGravity,
  tiltGravity,
} from './gravity'
import type { Point } from './sand'

type SensorAPI = { requestPermission?: () => Promise<'granted' | 'denied'> }
type Status = 'off' | 'starting' | 'on'
type Listener = (g: Point) => void

function screenAngle() {
  return screen.orientation?.angle ?? window.orientation ?? 0
}

function sensors(send: Listener) {
  // Prefer the fused pose. If only acceleration is available, invert the
  // specific force to get gravity (WebKit on iOS reports the opposite sign).
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  let lastPose = -Infinity
  function orientation(e: DeviceOrientationEvent) {
    if (
      e.beta == null ||
      e.gamma == null ||
      !Number.isFinite(e.beta) ||
      !Number.isFinite(e.gamma)
    )
      return
    lastPose = performance.now()
    send(orientationGravity(e.beta, e.gamma, screenAngle()))
  }
  function motion(e: DeviceMotionEvent) {
    if (performance.now() - lastPose < 500) return
    const a = e.accelerationIncludingGravity
    if (a?.x == null || a.y == null || a.z == null) return
    const magnitude = Math.hypot(a.x, a.y, a.z)
    if (!Number.isFinite(magnitude) || magnitude < 1) return
    const scale = (ios ? 1 : -1) / magnitude
    send(screenGravity(a.x * scale, -a.y * scale, screenAngle()))
  }
  window.addEventListener('deviceorientation', orientation)
  window.addEventListener('devicemotion', motion)
  return () => {
    window.removeEventListener('deviceorientation', orientation)
    window.removeEventListener('devicemotion', motion)
  }
}

export function useTilt(apply: Listener) {
  const [status, setStatus] = useState<Status>('off')
  const [notice, setNotice] = useState('')
  const session = useRef<AbortController | null>(null)
  useEffect(() => () => session.current?.abort(), [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 4500)
    return () => clearTimeout(timer)
  }, [notice])

  function stop(message = '') {
    session.current?.abort()
    session.current = null
    setStatus('off')
    setNotice(message)
  }

  // Called synchronously from the Tilt button, as required for the native
  // motion permission prompt. Never request access on app or scene load.
  async function start() {
    const pose = window.DeviceOrientationEvent as SensorAPI | undefined
    const motion = window.DeviceMotionEvent as SensorAPI | undefined
    if (!window.isSecureContext)
      return stop('Tilt needs HTTPS. Drag the arrow instead.')
    if (!pose && !motion) return stop('No sensor. Drag the gravity arrow.')
    stop()
    const controller = new AbortController()
    session.current = controller
    const { signal } = controller
    setStatus('starting')
    try {
      const api = pose?.requestPermission ? pose : motion
      const permission = await api?.requestPermission?.()
      if (signal.aborted) return
      if (permission === 'denied')
        return stop('Tilt blocked. Allow motion in site settings.')
    } catch {
      if (!signal.aborted) stop('Tilt blocked. Allow motion in site settings.')
      return
    }

    const timeout = setTimeout(
      () => stop('No sensor. Drag the gravity arrow.'),
      3000,
    )
    let previous: Point | null = null
    let time = 0
    const unsubscribe = sensors((sample) => {
      const now = performance.now()
      if (!previous) {
        clearTimeout(timeout)
        setStatus('on')
        setNotice('Tip your phone to move the grains.')
      }
      previous = previous ? smoothGravity(previous, sample, now - time) : sample
      time = now
      apply(tiltGravity(previous))
    })
    signal.addEventListener('abort', () => {
      clearTimeout(timeout)
      unsubscribe()
    })
  }
  return { status, notice, stop, start }
}
