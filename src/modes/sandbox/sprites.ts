/**
 * Pre-rendered grain sprites, keyed by the body's native `render.fillStyle`.
 *
 * Thousands of `ctx.arc` + `fill` calls per frame is the single biggest cost in
 * a naive particle renderer; blitting a handful of cached bitmaps instead is
 * roughly an order of magnitude cheaper.
 */

export type SpriteSet = {
  get(fillStyle: string): HTMLCanvasElement
  /** Offset to subtract from a body position to draw the sprite centred. */
  offset: number
}

export function makeGrainSprites(
  shades: string[],
  radius: number,
  dpr: number,
): SpriteSet {
  const pad = 1.5
  const size = Math.ceil((radius + pad) * 2)
  const cache = new Map<string, HTMLCanvasElement>()

  for (const shade of shades) cache.set(shade, render(shade, radius, size, dpr))

  return {
    offset: size / 2,
    get(fillStyle) {
      let sprite = cache.get(fillStyle)
      if (!sprite) {
        sprite = render(fillStyle, radius, size, dpr)
        cache.set(fillStyle, sprite)
      }
      return sprite
    },
  }
}

function render(
  shade: string,
  radius: number,
  size: number,
  dpr: number,
): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = Math.ceil(size * dpr)
  c.height = Math.ceil(size * dpr)
  const g = c.getContext('2d')!
  g.scale(dpr, dpr)

  const cx = size / 2
  const cy = size / 2

  // Light from the upper-left so a heap reads as three-dimensional.
  const grad = g.createRadialGradient(
    cx - radius * 0.35,
    cy - radius * 0.4,
    radius * 0.1,
    cx,
    cy,
    radius,
  )
  grad.addColorStop(0, '#fff6e2')
  grad.addColorStop(0.45, shade)
  grad.addColorStop(1, shadeDown(shade))

  g.fillStyle = grad
  g.beginPath()
  g.arc(cx, cy, radius, 0, Math.PI * 2)
  g.fill()

  return c
}

function shadeDown(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const r = Math.round(((n >> 16) & 255) * 0.55)
  const g = Math.round(((n >> 8) & 255) * 0.52)
  const b = Math.round((n & 255) * 0.5)
  return `rgb(${r},${g},${b})`
}
