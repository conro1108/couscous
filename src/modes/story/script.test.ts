import { describe, expect, it } from 'vitest'
import { SCRIPT, START } from './script'

describe('story graph', () => {
  it('has a start node', () => {
    expect(SCRIPT[START]).toBeDefined()
  })

  it('points every choice at a real node', () => {
    for (const [id, node] of Object.entries(SCRIPT)) {
      for (const c of node.choices ?? []) {
        expect(SCRIPT[c.to], `${id} -> ${c.to}`).toBeDefined()
      }
    }
  })

  it('gives every node either choices or an ending', () => {
    for (const [id, node] of Object.entries(SCRIPT)) {
      const terminal = Boolean(node.ending)
      const branching = (node.choices?.length ?? 0) > 0
      expect(terminal || branching, `${id} is a dead end`).toBe(true)
      expect(node.text.length, `${id} has no text`).toBeGreaterThan(0)
    }
  })

  it('can reach every node from the start', () => {
    const seen = new Set<string>([START])
    const queue = [START]
    while (queue.length) {
      for (const c of SCRIPT[queue.pop()!].choices ?? []) {
        if (!seen.has(c.to)) {
          seen.add(c.to)
          queue.push(c.to)
        }
      }
    }
    const orphans = Object.keys(SCRIPT).filter((id) => !seen.has(id))
    expect(orphans).toEqual([])
  })

  it('has several distinct endings', () => {
    const endings = Object.values(SCRIPT)
      .map((n) => n.ending)
      .filter(Boolean)
    expect(new Set(endings).size).toBeGreaterThanOrEqual(3)
  })

  it('reaches an ending from the start within a sane number of steps', () => {
    let id = START
    for (let i = 0; i < 30; i++) {
      const node = SCRIPT[id]
      if (node.ending) return
      id = node.choices![0].to
    }
    throw new Error('no ending reached following first choices')
  })
})
