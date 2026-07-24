import { describe, expect, it } from 'vitest'
import { evaluate, IDEAL_RATIO, IDEAL_TIME, initialState, type State } from './model'

const base = (over: Partial<State> = {}): State => ({
  ...initialState(),
  ratio: IDEAL_RATIO,
  covered: true,
  elapsed: IDEAL_TIME,
  stirs: 0,
  ...over,
})

describe('cooking', () => {
  it('rewards the textbook batch', () => {
    const r = evaluate(base())
    expect(r.grade).toBe('perfect')
    expect(r.score).toBeGreaterThan(0.9)
  })

  it('calls out drowning it', () => {
    const r = evaluate(base({ ratio: 2.4 }))
    expect(r.grade).toBe('bad')
    expect(r.title).toBe('Paste')
  })

  it('calls out fluffing early', () => {
    const r = evaluate(base({ elapsed: 60 }))
    expect(r.grade).toBe('bad')
    expect(r.title).toBe('Crunchy')
  })

  it('punishes stirring', () => {
    const r = evaluate(base({ stirs: 2 }))
    expect(r.grade).toBe('bad')
    expect(r.note).toMatch(/fluffed, never stirred/i)
  })

  it('penalises an uncovered pot without failing it outright', () => {
    const r = evaluate(base({ covered: false }))
    expect(r.grade).toBe('edible')
    expect(r.score).toBeLessThan(evaluate(base()).score)
  })

  it('forgives overshooting the time more than undershooting it', () => {
    const late = evaluate(base({ elapsed: IDEAL_TIME + 120 }))
    const early = evaluate(base({ elapsed: IDEAL_TIME - 120 }))
    expect(late.score).toBeGreaterThan(early.score)
  })

  it('keeps score within 0..1 across the whole input space', () => {
    for (let ratio = 0.5; ratio <= 2.5; ratio += 0.1) {
      for (let elapsed = 0; elapsed <= 1200; elapsed += 60) {
        for (const covered of [true, false]) {
          for (const stirs of [0, 1, 5]) {
            const { score } = evaluate(base({ ratio, elapsed, covered, stirs }))
            expect(score).toBeGreaterThanOrEqual(0)
            expect(score).toBeLessThanOrEqual(1)
          }
        }
      }
    }
  })
})
