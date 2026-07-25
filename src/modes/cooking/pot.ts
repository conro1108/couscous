/**
 * The bed of grains in the pot.
 *
 * Not a physics sim — matter.js would be the wrong tool here, because the bed
 * spends most of its life motionless and the one moment that matters is the
 * fork going through it. Instead every grain has a home it springs back to, and
 * combing gives it a new home slightly away from its old one. A few hundred
 * grains tousled that way reads convincingly as fluffing, for a fraction of the
 * cost.
 *
 * Clumps are assigned once, when the lid comes off, by growing clusters from
 * random seeds. A grain in a cluster is drawn merged with its neighbours and
 * counts against the separation score until a tine passes through it.
 */

export type Grain = {
  x: number
  y: number
  /** Where it settles back to. */
  hx: number
  hy: number
  vx: number
  vy: number
  /** 0..1 along the shade ramp, so the bed is not uniform. */
  shade: number
  /** Radius multiplier, 0.85..1.15. */
  size: number
  /** Cluster id, or -1 for a grain that is on its own. */
  clump: number
  /** Row from the bottom of the bed, 0-based. Drives the swell. */
  row: number
}

export type Bed = {
  x: number
  y: number
  w: number
  h: number
}

export type Field = {
  grains: Grain[]
  bed: Bed
  /** Grain radius at rest, before hydration swell. */
  radius: number
  /** Clumped grains at the moment the fork arrived, for scoring the fluff. */
  clumpedAtStart: number
  /** Total distance the fork has travelled since everything came apart. */
  wastedStroke: number
}

/** Deterministic noise, so a field with the same seed lays out the same way. */
function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Fills `bed` with a jittered staggered packing. The bed is the *dry* volume;
 * hydration swells it upward from the base at draw time.
 */
export function createField(bed: Bed, radius: number, seed = 1): Field {
  const rnd = mulberry(seed)
  const step = radius * 1.72
  const cols = Math.max(4, Math.floor(bed.w / step))
  const rows = Math.max(3, Math.floor(bed.h / (step * 0.82)))
  const grains: Grain[] = []

  const lo = bed.x + radius * 0.5
  const hi = bed.x + bed.w - radius * 0.5
  for (let row = 0; row < rows; row++) {
    const stagger = (row % 2) * step * 0.5
    for (let col = 0; col < cols; col++) {
      // A poured bed mounds in the middle and thins at the walls. Without this
      // the top of the bed is a suspiciously straight line.
      const across = cols < 2 ? 0.5 : col / (cols - 1)
      const dome = 1 - 0.42 * (2 * across - 1) ** 2
      if (row > (rows - 1) * dome + rnd() * 0.6) continue
      // Clamped rather than dropped, so the bed reaches the walls and stays
      // inside the same bounds `step` enforces once things start moving.
      const x = Math.max(
        lo,
        Math.min(hi, bed.x + stagger + col * step + (rnd() - 0.5) * step * 0.45),
      )
      const y = bed.y + bed.h - row * step * 0.82 - (rnd() - 0.5) * step * 0.3
      grains.push({
        x,
        y,
        hx: x,
        hy: y,
        vx: 0,
        vy: 0,
        shade: rnd(),
        size: 0.85 + rnd() * 0.3,
        clump: -1,
        row,
      })
    }
  }

  return { grains, bed, radius, clumpedAtStart: 0, wastedStroke: 0 }
}

/**
 * Groups `clumpiness` of the batch into lumps. Wetter batches clump harder, so
 * `mush` widens each lump rather than adding more of them.
 */
export function assignClumps(
  field: Field,
  clumpiness: number,
  mush: number,
  seed = 7,
): void {
  const rnd = mulberry(seed)
  const target = Math.round(field.grains.length * Math.min(0.95, clumpiness + mush * 0.5))
  for (const g of field.grains) g.clump = -1
  if (target <= 0) {
    field.clumpedAtStart = 0
    return
  }

  // Seed until the target is met rather than dividing it up in advance: the
  // number of grains a seed picks up depends on where it lands, so a fixed
  // seed count lands anywhere between half and double the intended fraction.
  let assigned = 0

  for (let c = 0; c < 80 && assigned < target; c++) {
    const start = field.grains[Math.floor(rnd() * field.grains.length)]
    // Grow outward from the seed by distance, which gives blobs rather than the
    // rectangles a row/column walk would produce.
    const reach = field.radius * (4.4 + rnd() * 3.4) * (1 + mush)
    for (const g of field.grains) {
      if (g.clump !== -1 || assigned >= target) continue
      const dx = g.x - start.x
      const dy = (g.y - start.y) * 1.4
      if (dx * dx + dy * dy <= reach * reach) {
        g.clump = c
        assigned++
      }
    }
  }

  field.clumpedAtStart = assigned
  field.wastedStroke = 0
}

/**
 * Moves an existing bed into a new one, keeping every grain's clump, shade and
 * motion. The panel below the pot changes height between phases, which resizes
 * the canvas mid-batch; rebuilding the field there would silently throw away
 * the lumps the player is halfway through breaking up.
 */
export function remapField(field: Field, bed: Bed, radius: number): void {
  const sx = bed.w / field.bed.w
  const sy = bed.h / field.bed.h
  for (const g of field.grains) {
    g.x = bed.x + (g.x - field.bed.x) * sx
    g.hx = bed.x + (g.hx - field.bed.x) * sx
    g.y = bed.y + (g.y - field.bed.y) * sy
    g.hy = bed.y + (g.hy - field.bed.y) * sy
    g.vx *= sx
    g.vy *= sy
  }
  field.bed = bed
  field.radius = radius
}

/**
 * Bakes the hydration swell into the grain positions.
 *
 * The renderer lifts the bed as it hydrates, but the fork hit-tests against the
 * field. Baking the swell in when the lid comes off puts drawing and combing
 * back in the same space, so the fork catches the grains it looks like it is
 * catching.
 */
export function bakeSwell(field: Field, swell: number): void {
  const base = field.bed.y + field.bed.h
  for (const g of field.grains) {
    g.y = base - (base - g.y) * swell
    g.hy = base - (base - g.hy) * swell
  }
}

export type Tine = { x: number; y: number }

/** Four tines, spread across the direction of travel. */
export function tinesFor(x: number, y: number, dx: number, dy: number, spread: number): Tine[] {
  const len = Math.hypot(dx, dy) || 1
  // Perpendicular to the stroke, so the fork always presents its full width.
  const px = -dy / len
  const py = dx / len
  return [-1.5, -0.5, 0.5, 1.5].map((k) => ({
    x: x + px * k * spread,
    y: y + py * k * spread,
  }))
}

/**
 * Drags the fork from one point to the next. Grains the tines pass through come
 * loose, get lifted, and are given a new home a little away from the old one —
 * which is what makes a combed bed look tousled instead of raked.
 */
export function comb(
  field: Field,
  from: { x: number; y: number },
  to: { x: number; y: number },
): void {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const dist = Math.hypot(dx, dy)
  if (dist < 0.01) return

  const spread = field.radius * 3.4
  const reach = field.radius * 2.5
  // Sub-step long drags so a fast swipe cannot tunnel through the bed.
  const steps = Math.max(1, Math.ceil(dist / (field.radius * 1.5)))
  let freedAny = false

  for (let i = 1; i <= steps; i++) {
    const t = i / steps
    const x = from.x + dx * t
    const y = from.y + dy * t
    for (const tine of tinesFor(x, y, dx, dy, spread)) {
      for (const g of field.grains) {
        const gx = g.x - tine.x
        const gy = g.y - tine.y
        const d2 = gx * gx + gy * gy
        if (d2 > reach * reach) continue

        if (g.clump !== -1) {
          g.clump = -1
          freedAny = true
        }
        const d = Math.sqrt(d2) || 0.001
        const push = (1 - d / reach) * field.radius
        g.vx += (gx / d) * push * 2.2 + (dx / dist) * push * 1.4
        g.vy += (gy / d) * push * 1.1 - push * 3.4 // lift
        g.hx += (gx / d) * push * 0.5
      }
    }
  }

  // Combing an already-separated bed is how you turn couscous into mash.
  if (!freedAny && clumpedCount(field) === 0) field.wastedStroke += dist
}

/** Settles disturbed grains back onto the bed. */
export function step(field: Field, dt: number): void {
  const d = Math.min(dt, 1 / 30)
  const { bed, radius } = field
  for (const g of field.grains) {
    if (g.vx === 0 && g.vy === 0 && g.x === g.hx && g.y === g.hy) continue

    g.vy += 620 * d // gravity, in px/s²
    g.x += g.vx * d
    g.y += g.vy * d

    // Spring home horizontally only; vertically the floor does the work, so a
    // lifted grain falls rather than being yanked back down.
    g.vx += (g.hx - g.x) * 14 * d
    g.vx *= 1 - 5 * d
    g.hx = Math.max(bed.x + radius, Math.min(bed.x + bed.w - radius, g.hx))

    const floor = g.hy
    if (g.y >= floor) {
      g.y = floor
      g.vy *= -0.18
      g.vx *= 0.62
      if (Math.abs(g.vy) < 6) g.vy = 0
      if (Math.abs(g.vx) < 2 && Math.abs(g.x - g.hx) < 0.4) {
        g.x = g.hx
        g.vx = 0
      }
    }
    g.x = Math.max(bed.x + radius * 0.5, Math.min(bed.x + bed.w - radius * 0.5, g.x))
  }
}

export function clumpedCount(field: Field): number {
  let n = 0
  for (const g of field.grains) if (g.clump !== -1) n++
  return n
}

/** How well the fluffing went: 0..1 separated, plus an over-combing measure. */
export function fluffMetrics(field: Field): { separated: number; overworked: number } {
  const clumped = clumpedCount(field)
  const separated =
    field.clumpedAtStart === 0 ? 1 : 1 - clumped / field.clumpedAtStart
  // A few free passes over a loose bed — a cook checking their work is not
  // making mash. Past that it starts to count.
  const grace = field.bed.w * 4
  const span = field.bed.w * 14
  return {
    separated,
    overworked: Math.max(0, Math.min(1, (field.wastedStroke - grace) / span)),
  }
}
