import { describe, expect, it } from 'vitest'
import {
  assignClumps,
  bakeSwell,
  clumpedCount,
  comb,
  createField,
  fluffMetrics,
  remapField,
  step,
  tinesFor,
  type Field,
} from './pot'

const BED = { x: 20, y: 100, w: 280, h: 60 }
const make = () => createField(BED, 4.6, 3)

/** Sweeps the fork back and forth over the whole bed, settling as it goes. */
function combAll(field: Field, passes = 4) {
  const { x, y, w, h } = field.bed
  for (let p = 0; p < passes; p++) {
    for (let ly = y - 4; ly <= y + h + 4; ly += field.radius * 1.6) {
      const from = { x: x - 10, y: ly }
      const to = { x: x + w + 10, y: ly }
      comb(field, p % 2 ? to : from, p % 2 ? from : to)
      step(field, 1 / 60)
    }
  }
}

describe('the bed', () => {
  it('lays out a full bed inside its bounds', () => {
    const field = make()
    expect(field.grains.length).toBeGreaterThan(150)
    for (const g of field.grains) {
      expect(g.x).toBeGreaterThanOrEqual(BED.x - field.radius)
      expect(g.x).toBeLessThanOrEqual(BED.x + BED.w + field.radius)
      expect(g.y).toBeGreaterThan(BED.y - field.radius * 2)
      expect(g.y).toBeLessThanOrEqual(BED.y + BED.h + field.radius)
    }
  })

  it('lays out identically for the same seed and differently for another', () => {
    const a = createField(BED, 4.6, 3).grains.map((g) => g.x)
    const b = createField(BED, 4.6, 3).grains.map((g) => g.x)
    const c = createField(BED, 4.6, 9).grains.map((g) => g.x)
    expect(a).toEqual(b)
    expect(c).not.toEqual(a)
  })

  it('keeps grains in the pot no matter how hard it is combed', () => {
    const field = make()
    assignClumps(field, 0.6, 0.3)
    for (let i = 0; i < 40; i++) {
      comb(field, { x: 30, y: 120 }, { x: 290, y: 150 })
      comb(field, { x: 290, y: 110 }, { x: 30, y: 160 })
      step(field, 1 / 60)
    }
    for (let i = 0; i < 240; i++) step(field, 1 / 60)
    for (const g of field.grains) {
      expect(Number.isFinite(g.x)).toBe(true)
      expect(g.x).toBeGreaterThanOrEqual(BED.x)
      expect(g.x).toBeLessThanOrEqual(BED.x + BED.w)
      expect(g.y).toBeLessThanOrEqual(BED.y + BED.h + field.radius)
    }
  })

  it('comes to rest when left alone', () => {
    const field = make()
    comb(field, { x: 40, y: 130 }, { x: 260, y: 130 })
    for (let i = 0; i < 600; i++) step(field, 1 / 60)
    const moving = field.grains.filter((g) => Math.abs(g.vx) + Math.abs(g.vy) > 0.6)
    expect(moving.length).toBe(0)
  })
})

describe('surviving a resize', () => {
  it('keeps every grain, its clump and its place in the bed', () => {
    const field = make()
    assignClumps(field, 0.5, 0.1)
    const clumpedBefore = clumpedCount(field)
    // Fractional position of one grain within the bed, to compare after.
    const g = field.grains[40]
    const fx = (g.x - BED.x) / BED.w
    const fy = (g.y - BED.y) / BED.h

    const bigger = { x: 30, y: 140, w: 340, h: 90 }
    remapField(field, bigger, 5)

    expect(field.grains.length).toBe(make().grains.length)
    expect(clumpedCount(field)).toBe(clumpedBefore)
    expect(field.radius).toBe(5)
    expect((g.x - bigger.x) / bigger.w).toBeCloseTo(fx, 6)
    expect((g.y - bigger.y) / bigger.h).toBeCloseTo(fy, 6)
  })

  it('leaves the grains combable in their new home', () => {
    const field = make()
    assignClumps(field, 0.6, 0.1)
    const bigger = { x: 30, y: 140, w: 340, h: 90 }
    remapField(field, bigger, 5)
    const before = clumpedCount(field)
    comb(
      field,
      { x: bigger.x, y: bigger.y + bigger.h / 2 },
      { x: bigger.x + bigger.w, y: bigger.y + bigger.h / 2 },
    )
    expect(clumpedCount(field)).toBeLessThan(before)
  })
})

describe('baking the swell', () => {
  it('lifts the bed off its base without moving the base', () => {
    const field = make()
    const base = BED.y + BED.h
    const before = field.grains.map((g) => g.y)
    bakeSwell(field, 1.4)
    field.grains.forEach((g, i) => {
      expect(base - g.y).toBeCloseTo((base - before[i]) * 1.4, 6)
    })
  })

  it('puts the fork and the drawn bed in the same place', () => {
    // The whole point: comb where the swollen bed is drawn and it must connect.
    const field = make()
    assignClumps(field, 0.8, 0)
    bakeSwell(field, 1.4)
    const top = Math.min(...field.grains.map((g) => g.y))
    const before = clumpedCount(field)
    for (let y = top; y < BED.y + BED.h; y += field.radius * 1.6)
      comb(field, { x: BED.x - 10, y }, { x: BED.x + BED.w + 10, y })
    expect(before).toBeGreaterThan(0)
    expect(clumpedCount(field)).toBe(0)
  })
})

describe('clumping', () => {
  it('clumps roughly the fraction it was asked for', () => {
    const field = make()
    assignClumps(field, 0.4, 0)
    const frac = clumpedCount(field) / field.grains.length
    expect(frac).toBeGreaterThan(0.25)
    expect(frac).toBeLessThan(0.55)
  })

  it('clumps a wetter batch harder', () => {
    const dry = make()
    const wet = make()
    assignClumps(dry, 0.3, 0)
    assignClumps(wet, 0.3, 0.8)
    expect(clumpedCount(wet)).toBeGreaterThan(clumpedCount(dry))
  })

  it('leaves a butter-slick batch nearly loose', () => {
    const field = make()
    assignClumps(field, 0.05, 0)
    expect(clumpedCount(field) / field.grains.length).toBeLessThan(0.15)
  })

  it('resets clumps between batches', () => {
    const field = make()
    assignClumps(field, 0.8, 0.5)
    assignClumps(field, 0, 0)
    expect(clumpedCount(field)).toBe(0)
    expect(field.clumpedAtStart).toBe(0)
  })
})

describe('the fluffing', () => {
  it('presents four tines across the direction of travel', () => {
    const across = tinesFor(100, 100, 10, 0, 8)
    expect(across).toHaveLength(4)
    // Moving horizontally, the tines spread vertically.
    expect(new Set(across.map((t) => Math.round(t.x))).size).toBe(1)
    expect(new Set(across.map((t) => Math.round(t.y))).size).toBe(4)
  })

  it('frees the grains the tines pass through', () => {
    const field = make()
    assignClumps(field, 1, 0)
    const before = clumpedCount(field)
    comb(field, { x: BED.x, y: BED.y + BED.h / 2 }, { x: BED.x + BED.w, y: BED.y + BED.h / 2 })
    expect(clumpedCount(field)).toBeLessThan(before)
  })

  it('scores a fully combed bed as separated', () => {
    const field = make()
    assignClumps(field, 0.7, 0.2)
    combAll(field, 5)
    const { separated } = fluffMetrics(field)
    expect(separated).toBeGreaterThan(0.98)
  })

  it('scores an untouched bed as unseparated', () => {
    const field = make()
    assignClumps(field, 0.7, 0.2)
    expect(fluffMetrics(field).separated).toBe(0)
  })

  it('treats a batch with nothing to separate as already fluffed', () => {
    const field = make()
    assignClumps(field, 0, 0)
    expect(fluffMetrics(field).separated).toBe(1)
  })

  it('does not punish combing until the bed is loose', () => {
    const field = make()
    assignClumps(field, 0.7, 0.2)
    // Comb only until the job is done, the way a player would.
    while (clumpedCount(field) > 0) combAll(field, 1)
    // The last pass carries on a little past the final clump, which is exactly
    // what the grace allowance is for.
    expect(fluffMetrics(field).overworked).toBeLessThan(0.05)
  })

  it('punishes combing on well past the point of it', () => {
    const field = make()
    assignClumps(field, 0.7, 0.2)
    while (clumpedCount(field) > 0) combAll(field, 1)
    combAll(field, 20)
    expect(fluffMetrics(field).overworked).toBe(1)
  })
})
