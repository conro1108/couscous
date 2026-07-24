/**
 * The grain world, in plain matter.js.
 *
 * There is no abstraction over the engine here — callers get the `Engine` and
 * the grain `Composite` and use matter.js directly. Grain colour lives in the
 * native `body.render.fillStyle` slot rather than a parallel array.
 *
 * Grains are deliberately larger than real couscous relative to the viewport.
 * matter.js is built around bodies of a few tens of pixels; below roughly 5px
 * its default `slop` and solver tolerances become a large fraction of the body
 * and stacks start to sink and interpenetrate.
 */

import { Bodies, Body, Composite, Engine, type Vector } from 'matter-js'

export const GRAIN_RADIUS = 10
export const WALL_THICKNESS = 80

export const GRAIN_SHADES = [
  '#f0dcae',
  '#e5c07b',
  '#d8ae66',
  '#c99d55',
  '#eed296',
]

const GRAIN_OPTIONS = {
  restitution: 0.02,
  friction: 0.4,
  frictionStatic: 0.55,
  frictionAir: 0.01,
  density: 0.001,
  slop: 0.02,
}

export type GrainWorld = {
  engine: Engine
  /** Grains only — walls live directly on the world. */
  grains: Composite
  walls: Body[]
  width: number
  height: number
}

export function createGrainWorld(width: number, height: number): GrainWorld {
  const engine = Engine.create()
  engine.gravity.x = 0
  engine.gravity.y = 1
  // Down from the 6/4 default: with hundreds of bodies the iteration count is
  // the dominant per-frame cost, and a heap of grains hides the imprecision.
  engine.positionIterations = 6
  engine.velocityIterations = 4
  engine.constraintIterations = 1

  const grains = Composite.create({ label: 'grains' })
  Composite.add(engine.world, grains)

  const world: GrainWorld = {
    engine,
    grains,
    walls: [],
    width,
    height,
  }
  buildWalls(world)
  return world
}

function buildWalls(world: GrainWorld) {
  const { engine, width, height } = world
  if (world.walls.length) Composite.remove(engine.world, world.walls)

  const opts = { isStatic: true, friction: 0.6, restitution: 0.02 }
  const t = WALL_THICKNESS
  world.walls = [
    Bodies.rectangle(width / 2, height + t / 2, width + t * 2, t, opts),
    Bodies.rectangle(-t / 2, height / 2, t, height * 3, opts),
    Bodies.rectangle(width + t / 2, height / 2, t, height * 3, opts),
  ]
  Composite.add(engine.world, world.walls)
}

export function resizeGrainWorld(
  world: GrainWorld,
  width: number,
  height: number,
) {
  world.width = width
  world.height = height
  buildWalls(world)

  // Anything now outside the new walls gets pulled back in, so a rotate or a
  // resize can't strand grains in the void.
  for (const body of Composite.allBodies(world.grains)) {
    const x = clamp(body.position.x, GRAIN_RADIUS, width - GRAIN_RADIUS)
    const y = clamp(body.position.y, GRAIN_RADIUS, height - GRAIN_RADIUS)
    if (x !== body.position.x || y !== body.position.y) {
      Body.setPosition(body, { x, y })
    }
  }
}

export function grainCount(world: GrainWorld): number {
  return world.grains.bodies.length
}

export function addGrain(
  world: GrainWorld,
  x: number,
  y: number,
  velocity: Vector = { x: 0, y: 0 },
): Body {
  const shade = GRAIN_SHADES[(Math.random() * GRAIN_SHADES.length) | 0]
  const body = Bodies.circle(x, y, GRAIN_RADIUS, {
    ...GRAIN_OPTIONS,
    render: { fillStyle: shade },
  })
  Body.setVelocity(body, velocity)
  Composite.add(world.grains, body)
  return body
}

/** Pours `n` grains from a point, with a little spread so they don't stack. */
export function pour(world: GrainWorld, x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    addGrain(
      world,
      x + (Math.random() - 0.5) * GRAIN_RADIUS * 5,
      y + (Math.random() - 0.5) * GRAIN_RADIUS * 2,
      { x: (Math.random() - 0.5) * 0.6, y: 1.5 },
    )
  }
}

/** Removes grains below `y`. Returns how many went. */
export function drainBelow(world: GrainWorld, y: number): number {
  const doomed = Composite.allBodies(world.grains).filter(
    (b) => b.position.y > y,
  )
  for (const body of doomed) Composite.remove(world.grains, body)
  return doomed.length
}

export function clearGrains(world: GrainWorld) {
  Composite.clear(world.grains, false, true)
}

/** Kicks every grain — the "shake" gesture. */
export function shake(world: GrainWorld, power: number) {
  for (const body of Composite.allBodies(world.grains)) {
    Body.setVelocity(body, {
      x: body.velocity.x + (Math.random() - 0.5) * power,
      y: body.velocity.y + (Math.random() - 0.5) * power,
    })
  }
}

export function setGravity(world: GrainWorld, x: number, y: number) {
  world.engine.gravity.x = x
  world.engine.gravity.y = y
}

/** Mean body speed. Tests use this to assert a heap actually comes to rest. */
export function meanSpeed(world: GrainWorld): number {
  const bodies = Composite.allBodies(world.grains)
  if (!bodies.length) return 0
  let sum = 0
  for (const b of bodies) sum += b.speed
  return sum / bodies.length
}

function clamp(n: number, lo: number, hi: number) {
  return n < lo ? lo : n > hi ? hi : n
}
