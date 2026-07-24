import { describe, expect, it } from 'vitest'
import { Composite, Engine } from 'matter-js'
import {
  addGrain,
  clearGrains,
  createGrainWorld,
  drainBelow,
  GRAIN_RADIUS,
  grainCount,
  meanSpeed,
  pour,
  resizeGrainWorld,
  setGravity,
  shake,
  type GrainWorld,
} from './world'

const W = 240
const H = 360
const STEP = 1000 / 60

function run(world: GrainWorld, steps: number) {
  for (let i = 0; i < steps; i++) Engine.update(world.engine, STEP)
}

function positions(world: GrainWorld) {
  return Composite.allBodies(world.grains).map((b) => b.position)
}

describe('grain world', () => {
  it('starts empty with walls in place', () => {
    const world = createGrainWorld(W, H)
    expect(grainCount(world)).toBe(0)
    expect(world.walls).toHaveLength(3)
    expect(world.walls.every((b) => b.isStatic)).toBe(true)
  })

  it('adds grains as circular bodies carrying their own shade', () => {
    const world = createGrainWorld(W, H)
    const body = addGrain(world, 100, 50)
    expect(body.circleRadius).toBeCloseTo(GRAIN_RADIUS)
    expect(body.render.fillStyle).toMatch(/^#[0-9a-f]{6}$/i)
    expect(grainCount(world)).toBe(1)
  })

  it('pours the requested number of grains', () => {
    const world = createGrainWorld(W, H)
    pour(world, 120, 20, 40)
    expect(grainCount(world)).toBe(40)
  })

  it('keeps every grain inside the walls', () => {
    const world = createGrainWorld(W, H)
    for (let i = 0; i < 250; i++) {
      addGrain(world, 20 + Math.random() * (W - 40), Math.random() * 200)
    }
    run(world, 600)

    for (const p of positions(world)) {
      expect(p.x).toBeGreaterThan(0)
      expect(p.x).toBeLessThan(W)
      expect(p.y).toBeLessThan(H)
    }
  })

  it('never produces NaN, even under a violent shake', () => {
    const world = createGrainWorld(W, H)
    for (let i = 0; i < 150; i++) addGrain(world, 120, 40 + i)
    for (let i = 0; i < 120; i++) {
      shake(world, 30)
      Engine.update(world.engine, STEP)
    }
    for (const p of positions(world)) {
      expect(Number.isFinite(p.x)).toBe(true)
      expect(Number.isFinite(p.y)).toBe(true)
    }
  })

  it('settles into a resting heap', () => {
    const world = createGrainWorld(W, H)
    for (let i = 0; i < 200; i++) {
      addGrain(world, 40 + Math.random() * (W - 80), Math.random() * 150)
    }
    run(world, 900)
    expect(meanSpeed(world)).toBeLessThan(0.2)
  })

  it('holds a heap shape instead of slumping flat', () => {
    // Friction gives granular material its angle of repose. Absolute height
    // proves nothing, so compare the heap at the centre against the edge, with
    // few enough grains that the container is nowhere near full.
    // Poured in batches rather than spawned all at once: dropping 180 bodies
    // into one small region starts them interpenetrated and they blow apart.
    const world = createGrainWorld(W, H)
    for (let batch = 0; batch < 15; batch++) {
      pour(world, W / 2, 20, 8)
      run(world, 45)
    }
    run(world, 900)

    const topWithin = (lo: number, hi: number) => {
      let top = H
      for (const p of positions(world)) {
        if (p.x >= lo && p.x < hi) top = Math.min(top, p.y)
      }
      return H - top
    }

    expect(topWithin(W / 2 - 20, W / 2 + 20)).toBeGreaterThan(
      topWithin(0, 40) + 20,
    )
  })

  it('does not let settled grains interpenetrate', () => {
    // Laid out on a grid wider than a grain, so nothing starts overlapping —
    // coincident spawns give a degenerate collision normal and can lock.
    const world = createGrainWorld(W, H)
    const pitch = GRAIN_RADIUS * 2.4
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 15; col++) {
        addGrain(world, 20 + col * pitch, 30 + row * pitch)
      }
    }
    run(world, 900)

    const ps = positions(world)
    let worst = 0
    for (let i = 0; i < ps.length; i++) {
      for (let j = i + 1; j < ps.length; j++) {
        const d = Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y)
        worst = Math.max(worst, GRAIN_RADIUS * 2 - d)
      }
    }
    // Measured matter.js behaviour for a deep stack of circles, not an
    // aspiration: a typical contact sits ~6% of a diameter deep, and the worst
    // case near the bottom of the heap reaches ~25%. That is the solver's
    // convergence limit, and at grain scale it is invisible. This guards
    // against a regression into gross interpenetration, nothing finer.
    expect(worst).toBeLessThan(GRAIN_RADIUS * 0.6)
  })

  it('drains only the grains below the cut line', () => {
    const world = createGrainWorld(W, H)
    for (let i = 0; i < 30; i++) addGrain(world, 120, 40)
    for (let i = 0; i < 30; i++) addGrain(world, 120, 300)

    expect(drainBelow(world, 200)).toBe(30)
    expect(grainCount(world)).toBe(30)
    for (const p of positions(world)) expect(p.y).toBeLessThan(200)
  })

  it('clears every grain but leaves the walls', () => {
    const world = createGrainWorld(W, H)
    pour(world, 120, 40, 25)
    clearGrains(world)
    expect(grainCount(world)).toBe(0)
    expect(Composite.allBodies(world.engine.world)).toHaveLength(3)
  })

  it('redirects the heap when gravity changes', () => {
    const world = createGrainWorld(W, H)
    for (let i = 0; i < 80; i++) addGrain(world, W / 2, 40 + i)
    run(world, 400)

    setGravity(world, -1, 0)
    run(world, 700)

    const meanX =
      positions(world).reduce((a, p) => a + p.x, 0) / grainCount(world)
    expect(meanX).toBeLessThan(W / 3)
  })

  it('pulls stranded grains back in when the world shrinks', () => {
    const world = createGrainWorld(W, H)
    for (let i = 0; i < 40; i++) addGrain(world, W - 10, H - 10)
    resizeGrainWorld(world, 120, 120)

    expect(world.width).toBe(120)
    for (const p of positions(world)) {
      expect(p.x).toBeLessThanOrEqual(120 - GRAIN_RADIUS + 0.01)
      expect(p.y).toBeLessThanOrEqual(120 - GRAIN_RADIUS + 0.01)
    }
  })
})
