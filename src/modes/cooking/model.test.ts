import { describe, expect, it } from 'vitest'
import {
  advance,
  capacity,
  DISHES,
  dish,
  evaluate,
  initialState,
  record,
  starsFor,
  unlocked,
  type DishId,
  type State,
} from './model'

/** Steeps a batch of `water` for `seconds` of pot time, lid optionally off. */
function cook(
  water: number,
  seconds: number,
  { dishId = 'plain' as DishId, covered = true } = {},
): State {
  let s: State = { ...initialState(dishId), water, phase: 'steep', covered }
  for (let i = 0; i < seconds * 10; i++) s = advance(s, 0.1)
  return s
}

const perfectish = (dishId: DishId = 'plain') =>
  cook(dish(dishId).ratio, dish(dishId).steep * 1.05, { dishId })

describe('the steep', () => {
  it('hydrates a textbook batch fully', () => {
    const s = perfectish()
    expect(s.hydration).toBeGreaterThan(0.97)
    expect(s.mush).toBeLessThan(0.05)
  })

  it('caps hydration at the water available, however long it sits', () => {
    const d = dish('plain')
    const s = cook(d.ratio * 0.6, d.steep * 4)
    expect(capacity(s)).toBeCloseTo(0.6, 2)
    expect(s.hydration).toBeLessThanOrEqual(capacity(s) + 1e-6)
    expect(s.hydration).toBeGreaterThan(0.55)
  })

  it('only turns to paste when there is spare water and time to soak in it', () => {
    const d = dish('plain')
    const drownedBriefly = cook(d.ratio * 2, d.steep * 0.4)
    const drownedFully = cook(d.ratio * 2, d.steep * 2)
    expect(drownedBriefly.mush).toBeLessThan(0.1)
    expect(drownedFully.mush).toBeGreaterThan(0.5)
    // Correct water can never go gluey, no matter how long it is left.
    expect(cook(d.ratio, d.steep * 3).mush).toBeLessThan(0.05)
  })

  it('slows absorption without a lid rather than stopping it', () => {
    const d = dish('plain')
    const open = cook(d.ratio, d.steep, { covered: false })
    const shut = cook(d.ratio, d.steep)
    expect(open.hydration).toBeGreaterThan(0.3)
    expect(open.hydration).toBeLessThan(shut.hydration)
    expect(open.evenness).toBeLessThan(0.4)
  })

  it('leaves evenness alone while the lid stays on', () => {
    expect(perfectish().evenness).toBe(1)
  })

  it('builds steam under a lid and vents it without one', () => {
    const covered = cook(1.15, 10)
    expect(covered.steam).toBeGreaterThan(0.9)
    let s = { ...covered, covered: false }
    for (let i = 0; i < 100; i++) s = advance(s, 0.1)
    expect(s.steam).toBeLessThan(0.3)
  })

  it('only advances the phase it was given', () => {
    const pouring = advance({ ...initialState(), phase: 'pour' }, 5)
    expect(pouring.hydration).toBe(0)
    expect(pouring.elapsed).toBe(0)

    const fluffing = advance({ ...initialState(), phase: 'fluff' }, 3)
    expect(fluffing.fluffLeft).toBeCloseTo(11, 5)
    expect(advance({ ...initialState(), phase: 'done' }, 3).fluffLeft).toBe(14)
  })
})

describe('grading', () => {
  it('gives three stars to a textbook batch, fully fluffed', () => {
    const r = evaluate(perfectish(), 1, 0)
    expect(r.title).toBe('Perfect')
    expect(r.stars).toBe(3)
  })

  it('calls out drowning it', () => {
    const d = dish('plain')
    const r = evaluate(cook(d.ratio * 2, d.steep * 2), 1, 0)
    expect(r.title).toBe('Paste')
    expect(r.stars).toBeLessThan(3)
  })

  it('calls out taking it off the heat early, and says why', () => {
    const d = dish('plain')
    const early = evaluate(cook(d.ratio, d.steep * 0.25), 1, 0)
    expect(early.title).toBe('Crunchy')
    expect(early.note).toMatch(/too early/i)

    const dry = evaluate(cook(d.ratio * 0.4, d.steep * 3), 1, 0)
    expect(dry.title).toBe('Crunchy')
    expect(dry.note).toMatch(/never enough water/i)
  })

  it('calls out serving it as a slab', () => {
    expect(evaluate(perfectish(), 0.1, 0).title).toBe('One Large Unit')
  })

  it('punishes combing a separated batch to death', () => {
    const good = evaluate(perfectish(), 1, 0)
    const mashed = evaluate(perfectish(), 1, 1)
    expect(mashed.score).toBeLessThan(good.score)
    expect(mashed.parts.find((p) => p.label === 'separation')!.note).toMatch(/over-combed/)
  })

  it('costs a star for one slip rather than the whole batch', () => {
    const d = dish('plain')
    // Lid off the whole way: slow, uneven, but still recognisably dinner.
    const sloppy = evaluate(cook(d.ratio, d.steep * 1.6, { covered: false }), 0.9, 0)
    expect(sloppy.score).toBeGreaterThan(0.4)
    expect(sloppy.stars).toBeGreaterThanOrEqual(1)
  })

  it('keeps every score and part inside 0..1', () => {
    for (const d of DISHES)
      for (let water = 0; water <= 2.6; water += 0.2)
        for (const time of [0, 0.3, 1, 3])
          for (const covered of [true, false])
            for (const sep of [0, 0.5, 1])
              for (const over of [0, 1]) {
                const r = evaluate(
                  cook(water, d.steep * time, { dishId: d.id, covered }),
                  sep,
                  over,
                )
                expect(r.score).toBeGreaterThanOrEqual(0)
                expect(r.score).toBeLessThanOrEqual(1)
                expect(r.stars).toBeGreaterThanOrEqual(1)
                expect(r.stars).toBeLessThanOrEqual(3)
                for (const p of r.parts) {
                  expect(p.value).toBeGreaterThanOrEqual(0)
                  expect(p.value).toBeLessThanOrEqual(1)
                }
              }
  })

  it('is winnable on every dish', () => {
    for (const d of DISHES) {
      const r = evaluate(perfectish(d.id), 1, 0)
      expect(r.stars, d.id).toBe(3)
    }
  })

  it('holds each dish to its own water and time', () => {
    // Cooking coarse to the plain recipe should not pass, and vice versa.
    const plain = dish('plain')
    const coarse = dish('coarse')
    const wrong = evaluate(
      cook(plain.ratio, plain.steep, { dishId: 'coarse' }),
      1,
      0,
    )
    expect(wrong.stars).toBeLessThan(3)
    expect(coarse.ratio).toBeGreaterThan(plain.ratio * 1.4)
  })

  it('grades on a curve that leaves room between fine and perfect', () => {
    expect(starsFor(0.95)).toBe(3)
    expect(starsFor(0.7)).toBe(2)
    expect(starsFor(0.3)).toBe(1)
  })
})

describe('progress', () => {
  it('opens the first dish and gates the rest behind two stars', () => {
    expect(unlocked({}, 'plain')).toBe(true)
    expect(unlocked({}, 'buttered')).toBe(false)
    expect(unlocked({ plain: 1 }, 'buttered')).toBe(false)
    expect(unlocked({ plain: 2 }, 'buttered')).toBe(true)
    expect(unlocked({ plain: 3 }, 'saffron')).toBe(false)
  })

  it('keeps only a personal best', () => {
    const p = record(record({}, 'plain', 3), 'plain', 1)
    expect(p.plain).toBe(3)
  })

  it('can be walked end to end', () => {
    let p = {}
    for (const d of DISHES) {
      expect(unlocked(p, d.id), d.id).toBe(true)
      p = record(p, d.id, 3)
    }
  })
})
