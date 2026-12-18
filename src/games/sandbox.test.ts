import { describe, expect, it } from 'vitest'
import {
  orientationGravity,
  screenGravity,
  smoothGravity,
  tiltGravity,
  manualGravity,
} from './gravity'
import { BOUNCE, GRAIN, PEA, Sand, WALL, WATER } from './sand'
import { scenes, starter } from './scenes'

function run(board: Sand, frames: number) {
  for (let i = 0; i < frames; i++) board.step()
}

describe('tilt', () => {
  it('points toward the low edge, including after screen rotation', () => {
    const right = orientationGravity(0, 90, 0)
    expect(right.x).toBeCloseTo(1)
    expect(right.y).toBeCloseTo(0)
    expect(orientationGravity(90, 0, 0).y).toBeCloseTo(1)
    expect(orientationGravity(-90, 0, 0).y).toBeCloseTo(-1)
    expect(orientationGravity(0, 90, 90).y).toBeCloseTo(1)
    expect(orientationGravity(0, -90, 270).y).toBeCloseTo(1)
    expect(screenGravity(0, 1, 180).y).toBeCloseTo(-1)
    expect(screenGravity(1, 0, -90).y).toBeCloseTo(-1)
  })
  it('holds at rest, filters noise and responds proportionally to tilt', () => {
    expect(tiltGravity({ x: 0.02, y: -0.02 })).toEqual({ x: 0, y: 0 })
    const gentle = tiltGravity(orientationGravity(10, 0, 0))
    expect(gentle.y).toBeGreaterThan(0)
    expect(gentle.y).toBeLessThan(0.5)
    expect(tiltGravity({ x: 2, y: 0 })).toEqual({ x: 1, y: 0 })
    const left = { x: -1, y: 0 }
    const smooth = smoothGravity(left, { x: 1, y: 0 }, 16)
    expect(smooth.x).toBeLessThan(0)
    expect(smooth.x).toBeGreaterThan(-1)
    expect(manualGravity(1, -100).x).toBe(0)
  })
  it('sweeps without wrapping in every direction', () => {
    for (const [x, y] of [
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ]) {
      const s = new Sand(40, 22)
      s.cells[10 * 40 + 20] = GRAIN
      s.tilt(x, y)
      run(s, 60)
      const index =
        (y === 0 ? 10 : y > 0 ? 21 : 0) * 40 + (x === 0 ? 20 : x > 0 ? 39 : 0)
      expect(s.cells[index]).toBe(GRAIN)
    }
  })
})

describe('playing with food', () => {
  it('sorts food by density and spreads water across a vessel', () => {
    const s = new Sand(1, 3)
    s.cells.set([GRAIN, WATER, PEA])
    run(s, 6)
    expect([...s.cells]).toEqual([PEA, WATER, GRAIN])
    const pool = new Sand(9, 10)
    for (let j = 0; j < 9; j++) pool.cells[j * 9 + 4] = WATER
    run(pool, 50)
    expect(pool.cells.slice(-9).every((c) => c === WATER)).toBe(true)
  })
  it('lets the same spout pour three ingredients and erase it without residue', () => {
    const s = new Sand()
    for (const kind of [GRAIN, WATER, PEA]) {
      s.dab(15, 10, 'Spout')
      expect(s.devices).toHaveLength(1)
      expect(s.devices[0].ingredient).toBe(kind)
      s.step()
      expect(s.cells.some((c) => (c & ~3) === kind)).toBe(true)
    }
    s.dab(15, 10, 'Erase')
    expect(s.devices).toHaveLength(0)
    s.dab(15, 10, 'Drain')
    s.dab(15, 10, 'Pour')
    s.step()
    expect(s.grains).toBe(0)
  })
  it('keeps a snapshot independent of subsequent edits and motion', () => {
    const s = new Sand()
    s.dab(7, 8, 'Spout')
    s.dab(70, 70, 'Pour')
    s.shake()
    const before = s.copy()
    const cells = before.cells.slice()
    s.dab(7, 8, 'Spout')
    s.dab(100, 100, 'Bounce')
    run(s, 30)
    expect(before.cells).toEqual(cells)
    expect(before.devices[0].ingredient).toBe(GRAIN)
    expect(s.devices[0].ingredient).toBe(WATER)
  })
  it('bounces off pads and launches a buried blast without crossing a wall', () => {
    const s = new Sand(31, 50)
    s.cells[40 * 31 + 15] = BOUNCE
    s.cells[39 * 31 + 15] = GRAIN
    run(s, 3)
    expect(s.cells.indexOf(GRAIN)).toBeLessThan(39 * 31)
    const pit = new Sand(64, 70)
    pit.line(0, 5, 63, 5, 'Wall', 0)
    pit.cells.fill(GRAIN, 25 * 64)
    pit.dab(32, 52, 'Blast')
    run(pit, 4)
    expect(pit.cells.slice(7 * 64, 22 * 64).some((c) => c === GRAIN)).toBe(true)
    expect(pit.cells.slice(0, 4 * 64).every((c) => !c)).toBe(true)
    expect(pit.cells[5 * 64 + 10]).toBe(WALL)
  })
  it('conserves every ingredient during stirring, blasting and rotating', () => {
    const s = new Sand(60, 60)
    s.line(0, 21, 59, 21, 'Pour')
    s.line(0, 0, 59, 0, 'Water')
    s.line(0, 40, 59, 40, 'Peas')
    const counts = () =>
      [GRAIN, WATER, PEA].map(
        (k) => s.cells.filter((c) => (c & ~3) === k).length,
      )
    const expected = counts()
    for (let i = 0; i < 12; i++) {
      s.tilt(Math.sin(i), Math.cos(i))
      s.dab(30, 30, 'Blast', 2)
      s.line(30, 50, 20, 20, 'Stir', 1)
      run(s, 10)
      expect(counts()).toEqual(expected)
    }
    expect(s.grains).toBe(expected[0])
  })
  it('provides playable scenes and a watertight bowl on both grids', () => {
    for (const scene of scenes) {
      const s = starter(scene)
      expect(s.grains).toBeGreaterThan(0)
      expect(s.cells.filter((c) => c >= GRAIN)).toHaveLength(s.grains)
    }
    for (const s of [starter(), starter('Big bowl', 168, 168)]) {
      s.cells.fill(0, s.width * Math.floor(s.height * 0.9))
      run(s, 100)
      expect(s.cells.slice(-s.width).some(Boolean)).toBe(false)
    }
  })
})
