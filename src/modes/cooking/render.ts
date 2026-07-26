/**
 * Canvas drawing for the pot.
 *
 * A cross-section rather than a top-down view, because the two things the
 * player has to read — how much water is in there and how far the bed has
 * swollen — are both vertical. Everything is laid out from `layout()` so the
 * component, the grain field and the pointer maths all agree about where the
 * pot is.
 *
 * Grains are blitted from a small sprite cache keyed by shade, wetness and
 * size. Drawing a few hundred gradient-filled ellipses per frame is the one
 * thing in here that would actually cost something.
 */

import type { Field, Grain } from './pot'

export type Layout = {
  w: number
  h: number
  /** Pot interior. */
  pot: { x: number; y: number; w: number; h: number }
  /** Dry grain bed, inside the pot. */
  bed: { x: number; y: number; w: number; h: number }
  radius: number
  lidY: number
}

export function layout(w: number, h: number, grainScale: number): Layout {
  const pw = Math.min(w - 24, 340)
  // The pot is the whole point, so it takes most of the canvas; what is left
  // above it is headroom for the steam and for the lid to swing in from, and
  // what is left below it is counter.
  const ph = Math.max(120, Math.min(h * 0.5, 300))
  const px = (w - pw) / 2
  // Sits a touch above centre: wall behind, counter in front, which reads as a
  // still life rather than as an object stuck to the bottom of the frame.
  const py = (h - ph) * 0.48

  const wall = 10
  const bedH = ph * 0.34
  return {
    w,
    h,
    pot: { x: px, y: py, w: pw, h: ph },
    bed: {
      x: px + wall,
      y: py + ph - wall - bedH,
      w: pw - wall * 2,
      h: bedH,
    },
    radius: 3.4 * grainScale,
    lidY: py - 16,
  }
}

export type Look = {
  /** 0..1 up the ramp from dry sand to the dish's hydrated colour. */
  hydration: number
  mush: number
  steam: number
  water: number
  /** Water level as a fraction of the pot's height, 0 when it has all gone. */
  waterLevel: number
  tint: string
  covered: boolean
  /** 0..1 lid travel; 0 is off to the side, 1 is seated. */
  lid: number
  /** Bed lift from hydration. 1 once the swell has been baked into the field. */
  swell: number
  phase: 'butter' | 'bloom' | 'pour' | 'steep' | 'fluff' | 'pour2' | 'steep2' | 'fluff2' | 'done'
  /** Water is coming in right now. */
  pouring: boolean
  /** Pointer position for the fork, in layout space. Null when not held. */
  fork: { x: number; y: number } | null
  t: number
}

const DRY_LO = [0xb5, 0x8d, 0x51]
const DRY_HI = [0xf2, 0xe0, 0xb4]
const MUSH = [0xa8, 0x9d, 0x86]

function hex(c: string) {
  return [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16),
  ]
}

function mix(a: number[], b: number[], t: number) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ]
}

const rgb = (c: number[]) => `rgb(${c[0]},${c[1]},${c[2]})`

/* Sprites ---------------------------------------------------------------- */

const SHADES = 5
const WETS = 7
const SIZES = 3

type Sprites = {
  get(shade: number, wet: number, mush: number, size: number): HTMLCanvasElement
  offset: number
  scale: number
}

export function makeSprites(radius: number, tint: string, dpr: number): Sprites {
  const tintRgb = hex(tint)
  // Room for the swell plus the soft shadow.
  const scale = 1.42
  const px = Math.ceil((radius * scale + 2) * 2)
  const cache = new Map<string, HTMLCanvasElement>()

  const build = (shade: number, wet: number, mushBucket: number, size: number) => {
    const c = document.createElement('canvas')
    c.width = c.height = Math.ceil(px * dpr)
    const ctx = c.getContext('2d')!
    ctx.scale(dpr, dpr)

    const dry = mix(DRY_LO, DRY_HI, shade / (SHADES - 1))
    const wetT = wet / (WETS - 1)
    // Wet grains go richer and deeper, not paler — a soaked grain is darker
    // gold than a dry one, and mixing toward white here made the bed look raw.
    let body = mix(dry, mix(tintRgb, [0x8c, 0x60, 0x2a], 0.3), wetT * 0.9)
    body = mix(body, MUSH, (mushBucket / 2) * 0.6)

    const r = radius * (0.86 + (size / (SIZES - 1)) * 0.3) * (1 + wetT * 0.34)
    const cx = px / 2
    const cy = px / 2
    // Couscous is a slightly squat sphere, and reads better with a little
    // vertical squash at this size.
    const ry = r * 0.92

    ctx.save()
    ctx.translate(cx, cy)

    // Contact shadow, so the bed has depth instead of looking like confetti.
    ctx.fillStyle = 'rgba(0,0,0,0.34)'
    ctx.beginPath()
    ctx.ellipse(0.6, ry * 0.5, r * 0.92, ry * 0.55, 0, 0, Math.PI * 2)
    ctx.fill()

    const g = ctx.createRadialGradient(-r * 0.32, -ry * 0.4, r * 0.1, 0, 0, r * 1.12)
    g.addColorStop(0, rgb(mix(body, [0xff, 0xf6, 0xe4], 0.26 + wetT * 0.2)))
    g.addColorStop(0.55, rgb(body))
    g.addColorStop(1, rgb(mix(body, [0x40, 0x2d, 0x19], 0.52)))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(0, 0, r, ry, 0, 0, Math.PI * 2)
    ctx.fill()

    // Wet grains catch the light; dry ones are matte.
    if (wetT > 0.25) {
      ctx.globalAlpha = 0.16 + wetT * 0.5
      ctx.fillStyle = '#fffaf0'
      ctx.beginPath()
      ctx.ellipse(-r * 0.3, -ry * 0.36, r * 0.26, ry * 0.2, -0.5, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    return c
  }

  return {
    offset: px / 2,
    scale,
    get(shade, wet, mushBucket, size) {
      const key = `${shade}${wet}${mushBucket}${size}`
      let s = cache.get(key)
      if (!s) {
        s = build(shade, wet, mushBucket, size)
        cache.set(key, s)
      }
      return s
    },
  }
}

/* Scene ------------------------------------------------------------------ */

export function draw(
  ctx: CanvasRenderingContext2D,
  L: Layout,
  field: Field,
  look: Look,
  sprites: Sprites,
) {
  ctx.clearRect(0, 0, L.w, L.h)

  drawBackdrop(ctx, L)
  drawCounter(ctx, L, look)
  drawHeatGlow(ctx, L, look)
  drawPotBack(ctx, L)
  drawGrains(ctx, L, field, look, sprites)
  drawWater(ctx, L, look)
  if (look.pouring) drawStream(ctx, L, look)
  drawPotFront(ctx, L, look)
  drawSteam(ctx, L, look)
  drawLid(ctx, L, look)
  if (look.fork) drawFork(ctx, look.fork, look.t)
}

/**
 * The wall behind everything. Transparent at the top so the canvas dissolves
 * into the page rather than showing its own edges as a seam.
 */
function drawBackdrop(ctx: CanvasRenderingContext2D, L: Layout) {
  const g = ctx.createLinearGradient(0, 0, 0, L.pot.y + L.pot.h)
  g.addColorStop(0, 'rgba(30,24,19,0)')
  g.addColorStop(0.55, 'rgba(32,25,20,0.55)')
  g.addColorStop(1, 'rgba(38,29,22,0.95)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, L.w, L.pot.y + L.pot.h)
}

/**
 * The counter the pot is standing on, plus its reflection. Without this the pot
 * is an object floating in a void, which is most of what made the old one look
 * unfinished.
 */
function drawCounter(ctx: CanvasRenderingContext2D, L: Layout, look: Look) {
  const { pot } = L
  const surface = pot.y + pot.h
  const cx = pot.x + pot.w / 2

  // Counter plane.
  const g = ctx.createLinearGradient(0, surface - 8, 0, L.h)
  g.addColorStop(0, '#241c16')
  g.addColorStop(0.12, '#1d1712')
  g.addColorStop(1, '#14100d')
  ctx.fillStyle = g
  ctx.fillRect(0, surface - 8, L.w, L.h - surface + 8)

  // The lit edge where the counter meets the wall behind it.
  ctx.fillStyle = 'rgba(255,226,182,0.07)'
  ctx.fillRect(0, surface - 8, L.w, 1)

  // Reflection: the pot's warmth spilling onto the counter, fading downward.
  // Full width, so there are no side edges to give it away as a shape.
  ctx.save()
  const glow = pot.h * 0.3
  const heat = 0.12 + look.steam * 0.08
  const refl = ctx.createLinearGradient(0, surface, 0, surface + glow)
  refl.addColorStop(0, `rgba(206,156,94,${heat})`)
  refl.addColorStop(1, 'rgba(206,156,94,0)')
  ctx.fillStyle = refl
  ctx.fillRect(0, surface, L.w, glow)

  // Contact shadow, tight under the base. Drawn in a squashed space so the
  // gradient is elliptical too and has no edge where it meets its own shape.
  ctx.translate(cx, surface + 3)
  ctx.scale(1, 10 / (pot.w * 0.5))
  const sh = ctx.createRadialGradient(0, 0, 2, 0, 0, pot.w * 0.5)
  sh.addColorStop(0, 'rgba(0,0,0,0.5)')
  sh.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = sh
  ctx.beginPath()
  ctx.arc(0, 0, pot.w * 0.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** Warm bloom under the pot, so it sits in the scene rather than on top of it. */
function drawHeatGlow(ctx: CanvasRenderingContext2D, L: Layout, look: Look) {
  const { pot } = L
  const cx = pot.x + pot.w / 2
  const cy = pot.y + pot.h
  const heat = look.phase === 'pour' ? 0.35 : 0.5 + look.steam * 0.5
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, pot.w * 0.78)
  g.addColorStop(0, `rgba(224,138,74,${0.2 * heat})`)
  g.addColorStop(1, 'rgba(224,138,74,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, pot.y - 30, L.w, L.h - pot.y + 30)
}

function potPath(ctx: CanvasRenderingContext2D, p: Layout['pot'], inset = 0) {
  const r = Math.min(38, p.w * 0.16)
  const x = p.x + inset
  const y = p.y + inset
  const w = p.w - inset * 2
  const h = p.h - inset * 2
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x, y + h - r)
  ctx.quadraticCurveTo(x, y + h, x + r, y + h)
  ctx.lineTo(x + w - r, y + h)
  ctx.quadraticCurveTo(x + w, y + h, x + w, y + h - r)
  ctx.lineTo(x + w, y)
}

/** Interior: everything drawn after this sits inside the pot. */
function drawPotBack(ctx: CanvasRenderingContext2D, L: Layout) {
  const { pot } = L
  ctx.save()
  potPath(ctx, pot)
  const g = ctx.createLinearGradient(pot.x, pot.y, pot.x, pot.y + pot.h)
  g.addColorStop(0, '#0d0b09')
  g.addColorStop(0.4, '#191410')
  g.addColorStop(1, '#241b14')
  ctx.fillStyle = g
  ctx.fill()

  // Light from the open top, falling on the far wall.
  const side = ctx.createLinearGradient(pot.x, 0, pot.x + pot.w, 0)
  side.addColorStop(0, 'rgba(255,220,170,0.06)')
  side.addColorStop(0.5, 'rgba(0,0,0,0)')
  side.addColorStop(1, 'rgba(255,220,170,0.05)')
  ctx.fillStyle = side
  ctx.fill()
  ctx.restore()
}

/** Walls, rim and highlights, over the contents. */
function drawPotFront(ctx: CanvasRenderingContext2D, L: Layout, look: Look) {
  const { pot } = L
  ctx.save()

  // Inner shadow around the whole interior.
  ctx.save()
  potPath(ctx, pot)
  ctx.clip()
  ctx.lineWidth = 14
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'
  potPath(ctx, pot)
  ctx.stroke()
  ctx.restore()

  // The wall itself.
  ctx.lineWidth = 4.5
  const metal = ctx.createLinearGradient(pot.x, 0, pot.x + pot.w, 0)
  metal.addColorStop(0, '#6b5b4c')
  metal.addColorStop(0.14, '#a4907c')
  metal.addColorStop(0.5, '#6d5d4e')
  metal.addColorStop(0.86, '#9d8a76')
  metal.addColorStop(1, '#5f5142')
  ctx.strokeStyle = metal
  potPath(ctx, pot)
  ctx.stroke()

  // Rim: a short flat top face on each wall, which is all you would see of the
  // rim of a pot from side on.
  const rimY = pot.y
  ctx.lineWidth = 7
  ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(233,214,190,0.55)'
  ctx.beginPath()
  ctx.moveTo(pot.x - 5, rimY)
  ctx.lineTo(pot.x + 16, rimY)
  ctx.moveTo(pot.x + pot.w - 16, rimY)
  ctx.lineTo(pot.x + pot.w + 5, rimY)
  ctx.stroke()
  ctx.lineCap = 'butt'

  if (look.phase !== 'pour') {
    // Condensation, on the cool upper walls where it would actually collect.
    ctx.globalAlpha = Math.min(0.6, look.steam * 0.6)
    for (let i = 0; i < 16; i++) {
      const left = i % 2 === 0
      const x = left
        ? pot.x + 4 + ((i * 37) % 9)
        : pot.x + pot.w - 4 - ((i * 41) % 9)
      const y = pot.y + 10 + (((i * 53) % 40) / 40) * (pot.h * 0.42)
      const r = 0.9 + ((i * 29) % 5) / 5
      ctx.fillStyle = 'rgba(226,236,240,0.55)'
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * 1.7, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.beginPath()
      ctx.ellipse(x - r * 0.3, y - r * 0.6, r * 0.3, r * 0.4, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

function drawGrains(
  ctx: CanvasRenderingContext2D,
  L: Layout,
  field: Field,
  look: Look,
  sprites: Sprites,
) {
  const { pot } = L
  ctx.save()
  potPath(ctx, pot)
  ctx.clip()

  // Hydration lifts the whole bed away from the base of the pot.
  const swell = look.swell
  const base = L.bed.y + L.bed.h
  const wet = Math.round(look.hydration * (WETS - 1))
  const mushBucket = Math.min(2, Math.round(look.mush * 2.6))
  const off = sprites.offset

  // Lumps get a soft dark body drawn under them so a clump reads as one mass
  // rather than as grains that happen to be adjacent.
  const clumps = new Map<number, Grain[]>()
  for (const g of field.grains) {
    if (g.clump === -1) continue
    const list = clumps.get(g.clump)
    if (list) list.push(g)
    else clumps.set(g.clump, [g])
  }
  // Dark mass under the lump, wider than the grains, so the cluster has an
  // edge and reads as one object.
  if (clumps.size) {
    ctx.save()
    ctx.fillStyle = 'rgba(88,60,28,0.62)'
    for (const list of clumps.values()) {
      ctx.beginPath()
      for (const g of list) {
        const y = base - (base - g.y) * swell
        ctx.moveTo(g.x, y)
        ctx.arc(g.x, y, field.radius * 2.5, 0, Math.PI * 2)
      }
      ctx.fill()
    }
    ctx.restore()
  }

  for (const g of field.grains) {
    const y = base - (base - g.y) * swell
    const sizeBucket = g.size < 0.95 ? 0 : g.size < 1.05 ? 1 : 2
    const shade = Math.min(SHADES - 1, Math.floor(g.shade * SHADES))
    const sprite = sprites.get(shade, wet, mushBucket, sizeBucket)
    ctx.drawImage(sprite, g.x - off, y - off, off * 2, off * 2)
  }

  // Then a wet binder over the top of each lump, with a sheen on it. Without
  // this a clump is just grains that happen to be touching, and the player has
  // nothing to aim the fork at.
  for (const list of clumps.values()) {
    ctx.save()
    ctx.beginPath()
    for (const g of list) {
      const y = base - (base - g.y) * swell
      ctx.moveTo(g.x, y)
      ctx.arc(g.x, y, field.radius * 1.7, 0, Math.PI * 2)
    }
    // The shadow spills outside the shape onto the loose grains around it,
    // which is what makes a lump read as one raised mass rather than as a
    // stain. A stroke can't do this: the path is overlapping circles, so
    // stroking scribbles through the middle of it.
    // Kept thin so the grains still show through the paste — a lump is stuck
    // couscous, not a lid on top of it.
    ctx.shadowColor = 'rgba(18,10,1,1)'
    ctx.shadowBlur = 13
    ctx.fillStyle = 'rgba(184,132,62,0.34)'
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.clip()
    let top = Infinity
    let left = Infinity
    let right = -Infinity
    for (const g of list) {
      top = Math.min(top, base - (base - g.y) * swell)
      left = Math.min(left, g.x)
      right = Math.max(right, g.x)
    }
    // A single specular on the upper left of the mass. A gradient across the
    // whole lump just fogs it; wet things have a highlight, not a haze.
    const w = Math.max(24, right - left)
    const hx = left + w * 0.34
    const hy = top + 7
    const sheen = ctx.createRadialGradient(hx, hy, 1, hx, hy, w * 0.42)
    sheen.addColorStop(0, 'rgba(255,244,216,0.42)')
    sheen.addColorStop(1, 'rgba(255,244,216,0)')
    ctx.fillStyle = sheen
    ctx.fillRect(left - 30, top - 30, w + 60, 90)
    ctx.restore()
  }
  ctx.restore()
}

function drawWater(ctx: CanvasRenderingContext2D, L: Layout, look: Look) {
  if (look.waterLevel <= 0.001) return
  const { pot, bed } = L
  const top = bed.y + bed.h - look.waterLevel * (pot.h - 16)

  ctx.save()
  potPath(ctx, pot)
  ctx.clip()

  const g = ctx.createLinearGradient(0, top, 0, pot.y + pot.h)
  const t = hex(look.tint)
  g.addColorStop(0, `rgba(${t[0]},${t[1]},${t[2]},0.3)`)
  g.addColorStop(
    1,
    `rgba(${Math.round(t[0] * 0.62)},${Math.round(t[1] * 0.44)},${Math.round(t[2] * 0.3)},0.52)`,
  )
  ctx.fillStyle = g

  // A slow wobble on the surface: two sines so it never looks like a metronome.
  ctx.beginPath()
  ctx.moveTo(pot.x, pot.y + pot.h)
  ctx.lineTo(pot.x, top)
  for (let x = 0; x <= pot.w; x += 6) {
    const wob =
      Math.sin(x / 26 + look.t * 1.6) * 1.5 + Math.sin(x / 11 - look.t * 2.3) * 0.8
    ctx.lineTo(pot.x + x, top + wob)
  }
  ctx.lineTo(pot.x + pot.w, pot.y + pot.h)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = 'rgba(255,240,214,0.42)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  for (let x = 0; x <= pot.w; x += 6) {
    const wob =
      Math.sin(x / 26 + look.t * 1.6) * 1.5 + Math.sin(x / 11 - look.t * 2.3) * 0.8
    if (x === 0) ctx.moveTo(pot.x + x, top + wob)
    else ctx.lineTo(pot.x + x, top + wob)
  }
  ctx.stroke()
  ctx.restore()
}

/** The stream from the kettle, from off the top of the canvas into the pot. */
function drawStream(ctx: CanvasRenderingContext2D, L: Layout, look: Look) {
  const { pot, bed } = L
  const cx = pot.x + pot.w * 0.5
  const bottom = bed.y + bed.h - look.waterLevel * (pot.h - 16)
  const t = hex(look.tint)

  ctx.save()
  const g = ctx.createLinearGradient(cx, 0, cx, bottom)
  g.addColorStop(0, `rgba(${t[0]},${t[1]},${t[2]},0.5)`)
  g.addColorStop(1, `rgba(255,244,224,0.7)`)
  ctx.strokeStyle = g
  ctx.lineCap = 'round'

  // Three strands at slightly different widths and phases: one line looks like
  // a wire, three looks like water.
  for (const [i, width] of [3.4, 1.6, 1].entries()) {
    ctx.globalAlpha = i === 0 ? 0.85 : 0.5
    ctx.lineWidth = width
    ctx.beginPath()
    for (let y = 0; y <= bottom; y += 8) {
      const x = cx + Math.sin(y / 30 + look.t * 9 + i * 2) * (1.1 + i * 0.7)
      if (y === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  // Splash where it lands.
  ctx.globalAlpha = 0.5
  ctx.fillStyle = 'rgba(255,246,228,0.75)'
  for (let i = 0; i < 7; i++) {
    const a = look.t * 7 + i
    const r = 3 + (a % 1) * 11
    ctx.beginPath()
    ctx.ellipse(cx + Math.cos(i * 2.2) * r, bottom - Math.abs(Math.sin(i * 1.7)) * r * 0.5, 1.4, 1.4, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawSteam(ctx: CanvasRenderingContext2D, L: Layout, look: Look) {
  if (look.phase === 'pour' && look.steam < 0.05) return
  const { pot, bed } = L
  // Sealed pot: a thin leak at the rim. Open pot: the whole surface goes up.
  const escaping = look.covered ? 0.34 : 1
  const puffs = look.covered ? 8 : 12
  const strength = Math.max(look.steam, look.phase === 'fluff' ? 0.7 : 0) * escaping
  if (strength < 0.03) return
  // Room above the pot to fill; on a tall canvas the column should reach.
  const rise = Math.max(70, Math.min(pot.y - 6, 190))
  // An open pot steams off the surface of the grain, not off its rim.
  const from = look.covered ? pot.y - 4 : bed.y + bed.h - look.swell * bed.h

  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < puffs; i++) {
    const seed = i * 1.7
    const life = (look.t * 0.32 + i / puffs) % 1
    // Under a lid it escapes as a thin curl at the seam, drifting outward as it
    // goes; open, it comes off the whole surface.
    const drift = Math.sin(look.t * 0.9 + seed) * (2 + life * (look.covered ? 26 : 20))
    const x =
      pot.x +
      (look.covered
        ? i % 2
          ? pot.w - 4 + life * 5
          : 4 - life * 5
        : pot.w * (0.16 + (0.68 * ((i * 7) % puffs)) / puffs)) +
      drift
    const y = from - life * rise * (look.covered ? 0.55 : 0.9)
    const r = (look.covered ? 3.5 : 6) + life * rise * (look.covered ? 0.13 : 0.13)
    const a = (1 - life) * life * 4 * (look.covered ? 0.12 : 0.07) * strength
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(246,240,230,${a})`)
    g.addColorStop(1, 'rgba(246,240,230,0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawLid(ctx: CanvasRenderingContext2D, L: Layout, look: Look) {
  if (look.lid <= 0.001) return
  const { pot } = L
  const seated = pot.y - 5
  // Rattle: the lid is never quite still once there is pressure under it.
  const rattle =
    look.lid > 0.98 && look.steam > 0.55
      ? Math.sin(look.t * 22) * look.steam * 0.7
      : 0
  const y = L.lidY + (seated - L.lidY) * look.lid + rattle
  const w = pot.w + 14
  const x = pot.x - 7
  const h = 13

  ctx.save()
  ctx.globalAlpha = Math.min(1, look.lid * 1.4)

  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  ctx.beginPath()
  ctx.ellipse(pot.x + pot.w / 2, y + h - 1, w * 0.44, 4, 0, 0, Math.PI * 2)
  ctx.fill()

  const g = ctx.createLinearGradient(x, y, x + w, y + h)
  g.addColorStop(0, '#5e5044')
  g.addColorStop(0.2, '#b3a08a')
  g.addColorStop(0.45, '#7a6a5a')
  g.addColorStop(0.75, '#a08d78')
  g.addColorStop(1, '#544738')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, [7, 7, 4, 4])
  ctx.fill()

  ctx.strokeStyle = 'rgba(255,238,214,0.28)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(x + 6, y + 1.5)
  ctx.lineTo(x + w - 6, y + 1.5)
  ctx.stroke()

  // Knob.
  ctx.fillStyle = '#3b322a'
  ctx.beginPath()
  ctx.roundRect(pot.x + pot.w / 2 - 11, y - 7, 22, 8, 4)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,240,220,0.16)'
  ctx.beginPath()
  ctx.roundRect(pot.x + pot.w / 2 - 9, y - 6, 18, 2.5, 2)
  ctx.fill()
  ctx.restore()
}

function drawFork(
  ctx: CanvasRenderingContext2D,
  at: { x: number; y: number },
  t: number,
) {
  const tineW = 2.6
  const spread = 9
  const len = 26
  ctx.save()
  ctx.translate(at.x, at.y)
  ctx.rotate(0.12 + Math.sin(t * 6) * 0.03)

  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.beginPath()
  ctx.ellipse(2, 6, spread * 2.2, 5, 0, 0, Math.PI * 2)
  ctx.fill()

  const metal = ctx.createLinearGradient(-spread * 2, 0, spread * 2, 0)
  metal.addColorStop(0, '#8e8272')
  metal.addColorStop(0.35, '#e6ded0')
  metal.addColorStop(0.7, '#9a8e7e')
  metal.addColorStop(1, '#cfc4b4')
  ctx.fillStyle = metal

  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    ctx.beginPath()
    ctx.roundRect(k * spread - tineW / 2, -len, tineW, len + 4, tineW / 2)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.roundRect(-spread * 1.9, -len - 9, spread * 3.8, 10, 3)
  ctx.fill()
  ctx.fillStyle = '#3b322a'
  ctx.beginPath()
  ctx.roundRect(-4, -len - 34, 8, 26, 3)
  ctx.fill()
  ctx.restore()
}
