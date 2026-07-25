import { describe, expect, it } from 'vitest'
import { available, ENDINGS, SCRIPT, START, type Flag } from './script'

/** Every node id reachable from `start`, ignoring flag gates. */
function reachable(): Set<string> {
  const seen = new Set([START])
  const queue = [START]
  while (queue.length) {
    for (const c of SCRIPT[queue.pop()!].choices ?? []) {
      if (!seen.has(c.to)) {
        seen.add(c.to)
        queue.push(c.to)
      }
    }
  }
  return seen
}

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
      if (node.again) expect(node.again.length, `${id} has empty again`).toBeGreaterThan(0)
      if (terminal) expect(branching, `${id} both ends and branches`).toBe(false)
    }
  })

  it('can reach every node from the start', () => {
    const seen = reachable()
    expect(Object.keys(SCRIPT).filter((id) => !seen.has(id))).toEqual([])
  })

  it('leaves no node without at least one route to an ending', () => {
    // Reverse edges, then flood outward from the endings. Anything the flood
    // misses is a pocket of the graph a player can get permanently stuck in.
    const back = new Map<string, string[]>()
    for (const [id, node] of Object.entries(SCRIPT))
      for (const c of node.choices ?? []) back.set(c.to, [...(back.get(c.to) ?? []), id])

    const ok = new Set(Object.entries(SCRIPT).filter(([, n]) => n.ending).map(([id]) => id))
    const queue = [...ok]
    while (queue.length) {
      for (const from of back.get(queue.pop()!) ?? []) {
        if (!ok.has(from)) {
          ok.add(from)
          queue.push(from)
        }
      }
    }
    expect(Object.keys(SCRIPT).filter((id) => !ok.has(id))).toEqual([])
  })

  it('always offers a choice with no flags collected', () => {
    // Ungated escape hatch: an unflagged player must never hit a node whose
    // every choice is gated off.
    const none = new Set<Flag>()
    for (const [id, node] of Object.entries(SCRIPT)) {
      if (node.ending) continue
      expect(available(node, none).length, `${id} has no ungated choice`).toBeGreaterThan(0)
    }
  })

  it('only gates on flags that something sets', () => {
    const settable = new Set<Flag>()
    for (const node of Object.values(SCRIPT))
      for (const c of node.choices ?? []) if (c.set) settable.add(c.set)

    for (const [id, node] of Object.entries(SCRIPT))
      for (const c of node.choices ?? []) {
        if (c.if) expect(settable.has(c.if), `${id} gates on unsettable ${c.if}`).toBe(true)
        if (c.ifNot)
          expect(settable.has(c.ifNot), `${id} gates on unsettable ${c.ifNot}`).toBe(true)
      }
  })

  it('reaches every ending through a legally playable run', () => {
    // Structural reachability is not enough: an ending behind a flag gate is
    // only real if some run can both set the flag and arrive at the gate. Walk
    // the graph pseudo-randomly (fixed seed, so a failure is reproducible) and
    // insist every ending turns up.
    let seed = 20260725
    const rnd = (n: number) => {
      // xorshift32 — an LCG's low bits are too regular to explore a graph whose
      // nodes mostly have two or four choices.
      seed ^= seed << 13
      seed ^= seed >>> 17
      seed ^= seed << 5
      return ((seed >>> 0) % n) | 0
    }

    const hit = new Set<string>()
    for (let run = 0; run < 20000; run++) {
      let id = START
      const flags = new Set<Flag>()
      for (let step = 0; step < 60; step++) {
        const node = SCRIPT[id]
        if (node.ending) {
          hit.add(node.ending)
          break
        }
        const options = available(node, flags)
        const c = options[rnd(options.length)]
        if (c.set) flags.add(c.set)
        id = c.to
      }
    }
    expect(ENDINGS.filter((e) => !hit.has(e))).toEqual([])
  })

  it('has a wide spread of endings, all distinct', () => {
    const all = Object.values(SCRIPT).flatMap((n) => (n.ending ? [n.ending] : []))
    expect(all.length).toBe(new Set(all).size)
    expect(ENDINGS.length).toBeGreaterThanOrEqual(20)
  })

  it('has real depth between the start and the endings', () => {
    // Shortest-path depth per node, so we can assert the graph is not a fan of
    // two-step branches off the start.
    const depth = new Map([[START, 0]])
    const queue = [START]
    while (queue.length) {
      const id = queue.shift()!
      for (const c of SCRIPT[id].choices ?? [])
        if (!depth.has(c.to)) {
          depth.set(c.to, depth.get(id)! + 1)
          queue.push(c.to)
        }
    }
    const deepest = Math.max(...[...depth.values()])
    expect(deepest).toBeGreaterThanOrEqual(9)
    expect(Object.keys(SCRIPT).length).toBeGreaterThanOrEqual(55)
  })
})
