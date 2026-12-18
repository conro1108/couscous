import type { Point } from './sand'

const radians = Math.PI / 180
const flat = { x: 0, y: 0 }
export const down = { x: 0, y: 1 }

// Screen coordinates have +Y down. Device coordinates follow the hardware,
// even when the browser rotates the page to landscape.
export function screenGravity(x: number, y: number, angle: number): Point {
  const a = angle * radians
  return {
    x: x * Math.cos(a) - y * Math.sin(a),
    y: y * Math.cos(a) + x * Math.sin(a),
  }
}

export function orientationGravity(beta: number, gamma: number, angle: number) {
  return screenGravity(
    Math.sin(gamma * radians) * Math.cos(beta * radians),
    Math.sin(beta * radians),
    angle,
  )
}

export function smoothGravity(previous: Point, sample: Point, elapsed: number) {
  const alpha = 1 - Math.exp(-elapsed / 70)
  return {
    x: previous.x + (sample.x - previous.x) * alpha,
    y: previous.y + (sample.y - previous.y) * alpha,
  }
}

// Filter a resting phone's sensor noise and make a comfortable tilt (about
// 30 degrees off the table) enough for full speed.
export function tiltGravity(sample: Point): Point {
  const length = Math.hypot(sample.x, sample.y)
  if (length < 0.055) return flat
  const strength = Math.min(1, (length - 0.055) * 2.25)
  return {
    x: (sample.x * strength) / length,
    y: (sample.y * strength) / length,
  }
}

export function manualGravity(x: number, y: number): Point {
  const length = Math.hypot(x, y)
  if (!length) return down
  return {
    x: Math.abs(x / length) < 0.08 ? 0 : x / length,
    y: Math.abs(y / length) < 0.08 ? 0 : y / length,
  }
}
