import { describe, expect, it } from 'vitest'
import {
  applyOffline,
  buy,
  costOf,
  emptySave,
  fmt,
  MAX_OFFLINE_SECONDS,
  migrate,
  pendingPrestige,
  prestige,
  ratePerSecond,
  UPGRADES,
  type Save,
} from './economy'

const spoon = UPGRADES[0]

describe('economy', () => {
  it('scales cost with level', () => {
    expect(costOf(spoon, 0)).toBe(15)
    expect(costOf(spoon, 5)).toBeGreaterThan(costOf(spoon, 4))
  })

  it('refuses purchases the player cannot afford', () => {
    const s = emptySave()
    expect(buy(s, 'spoon')).toBe(s)
  })

  it('deducts cost and raises the level on a valid purchase', () => {
    const s = { ...emptySave(), grains: 100 }
    const after = buy(s, 'spoon')
    expect(after.levels.spoon).toBe(1)
    expect(after.grains).toBe(100 - costOf(spoon, 0))
    expect(ratePerSecond(after)).toBeGreaterThan(0)
  })

  it('applies the prestige multiplier to rate', () => {
    const base: Save = { ...emptySave(), levels: { ...emptySave().levels, spoon: 10 } }
    const ascended: Save = { ...base, goldenGrains: 4 }
    expect(ratePerSecond(ascended)).toBeCloseTo(ratePerSecond(base) * 2)
  })

  it('only offers prestige past the threshold', () => {
    expect(pendingPrestige({ ...emptySave(), grains: 999_999 })).toBe(0)
    expect(pendingPrestige({ ...emptySave(), grains: 4e6 })).toBe(2)
  })

  it('resets progress but banks golden grains on ascend', () => {
    const s: Save = {
      ...emptySave(),
      grains: 9e6,
      levels: { ...emptySave().levels, spoon: 30 },
      goldenGrains: 1,
    }
    const after = prestige(s)
    expect(after.grains).toBe(0)
    expect(after.levels.spoon).toBe(0)
    expect(after.goldenGrains).toBe(4)
  })

  it('caps offline earnings', () => {
    const s: Save = {
      ...emptySave(),
      levels: { ...emptySave().levels, basket: 1 },
      lastSeen: 0,
    }
    const { earned } = applyOffline(s, 1000 * 3600 * 24 * 30)
    expect(earned).toBeCloseTo(ratePerSecond(s) * MAX_OFFLINE_SECONDS)
  })

  it('ignores a clock that has gone backwards', () => {
    const s = { ...emptySave(), lastSeen: Date.now() + 1e9 }
    expect(applyOffline(s, Date.now()).earned).toBe(0)
  })

  describe('migrate', () => {
    it('falls back to a fresh save on junk input', () => {
      for (const junk of [null, undefined, 'nope', 42, {}, { grains: NaN }]) {
        expect(migrate(junk).grains).toBe(0)
      }
    })

    it('preserves a valid save', () => {
      const s = { ...emptySave(), grains: 5000, goldenGrains: 3 }
      const out = migrate(JSON.parse(JSON.stringify(s)))
      expect(out.grains).toBe(5000)
      expect(out.goldenGrains).toBe(3)
    })

    it('drops unknown upgrade keys and repairs bad levels', () => {
      const out = migrate({
        grains: 10,
        levels: { spoon: 3, ghost: 99, basket: -5, fluffer: 'x' },
      })
      expect(out.levels.spoon).toBe(3)
      expect(out.levels.basket).toBe(0)
      expect(out.levels.fluffer).toBe(0)
      expect('ghost' in out.levels).toBe(false)
    })

    it('never yields a negative balance', () => {
      expect(migrate({ grains: -500 }).grains).toBe(0)
    })
  })

  describe('fmt', () => {
    it('formats across magnitudes', () => {
      expect(fmt(0)).toBe('0')
      expect(fmt(999)).toBe('999')
      expect(fmt(1500)).toBe('1.50K')
      expect(fmt(1_420_000)).toBe('1.42M')
      expect(fmt(Infinity)).toBe('∞')
    })
  })
})
