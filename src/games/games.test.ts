import { describe, expect, it } from 'vitest'
import { cursor, judge, order } from './cook'
import {
  accrue,
  bonus,
  purchase,
  rate,
  restore,
  retire,
  shop,
  tap,
} from './factory'
import { HEIGHT, Sand, WALL, WIDTH } from './sand'
import { endings, tale } from './tale'

describe('sandbox', () => {
  it('preserves grains across gravity changes and shaking, including at edges', () => {
    const world = new Sand()
    world.line(0, 10, WIDTH - 1, 10, 'Pour')
    const count = world.grains
    expect(count).toBeGreaterThan(0)
    world.shake()
    for (const gravity of [1, -1]) {
      if (world.gravity !== gravity) world.flip()
      for (let i = 0; i < HEIGHT + 25; i++) world.step()
      expect(world.cells.filter((c) => c > WALL)).toHaveLength(count)
      const emptyRow = gravity === 1 ? 0 : HEIGHT - 1
      expect(
        world.cells
          .slice(emptyRow * WIDTH, (emptyRow + 1) * WIDTH)
          .every((c) => !c),
      ).toBe(true)
    }
  })
  it('keeps a barrier solid until erased', () => {
    const world = new Sand()
    world.line(0, 50, WIDTH - 1, 50, 'Wall')
    world.line(110, 5, 130, 5, 'Pour')
    for (let i = 0; i < 100; i++) world.step()
    expect(world.cells.slice(53 * WIDTH).some(Boolean)).toBe(false)
    world.line(0, 50, WIDTH - 1, 50, 'Erase')
    world.line(110, 5, 130, 5, 'Pour')
    for (let i = 0; i < HEIGHT; i++) world.step()
    expect(world.cells.slice(-WIDTH).some(Boolean)).toBe(true)
    expect(world.cells.filter((c) => c > WALL)).toHaveLength(world.grains)
  })
})

describe('dinner rush', () => {
  it('bounces smoothly and scores both edges of the target', () => {
    expect([0, 25, 50, 75, 100].map((t) => cursor(t, 100))).toEqual([
      0, 50, 100, 50, 0,
    ])
    expect(judge(0, 10)).toBe('Perfect!')
    expect(judge(-10, 10)).toBe('Nice!')
    expect(judge(10, 10)).toBe('Nice!')
    expect(judge(11, 10)).toBe('Too much!')
  })
  it('advances every three hits and keeps late orders playable', () => {
    expect(order(3).plate).toBe(2)
    expect(order(3).period).toBeLessThan(order(0).period)
    for (let i = 0; i < 500; i++) {
      const { period, tolerance, center } = order(i)
      expect(period).toBeGreaterThan(1000)
      expect(center - tolerance).toBeGreaterThan(0)
      expect(center + tolerance).toBeLessThan(100)
    }
  })
})

describe('Couscous Inc.', () => {
  it('respects the price and scales spoons', () => {
    const f = restore({ grains: 10 }, 1000)
    const bought = purchase(f, shop[0])
    expect(bought.grains).toBe(0)
    expect(purchase(bought, shop[0])).toBe(bought)
    expect(tap(bought)).toBe(2)
    expect(accrue(bought, 2000).grains).toBe(1)
  })
  it('loads old saves and caps offline earnings at four hours', () => {
    const legacy = {
      version: 2,
      levels: { spoon: 2, basket: 1, fluffer: 0, semolinary: 0, rift: 0 },
      grains: 500,
      goldenGrains: 2,
      lastSeen: 1000,
    }
    const f = restore(legacy, 2000)
    expect(rate(f)).toBe(10.5)
    expect(accrue(f, 0).grains).toBe(500)
    const later = accrue(f, 86400000)
    expect(later.grains).toBe(500 + 10.5 * 14400)
    expect(accrue(later, 86400000)).toEqual(later)
  })
  it('only retires when funded and keeps permanent bonuses', () => {
    const rich = restore({ grains: 4000000 }, 1)
    expect(bonus(rich)).toBe(2)
    const reset = retire(rich)
    expect(reset.grains).toBe(0)
    expect(tap(reset)).toBe(1.5)
    expect(retire(reset)).toEqual(reset)
  })
})

it('every story choice leads to a real, reachable ending', () => {
  const visited = new Set<string>()
  function walk(id: string, ancestors: string[]) {
    expect(ancestors).not.toContain(id)
    visited.add(id)
    expect(tale[id]).toBeDefined()
    if (endings.includes(id)) return
    const choices = tale[id].choices!
    expect(choices.length).toBeGreaterThan(0)
    choices.forEach(([, next]) => walk(next, [...ancestors, id]))
  }
  walk('start', [])
  expect(visited.size).toBe(Object.keys(tale).length)
  expect(endings.length).toBe(10)
})
