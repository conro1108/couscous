/**
 * Couscous, modelled honestly — and simulated continuously, so the player can
 * watch it happen rather than being graded on it afterwards.
 *
 * Real instant couscous wants roughly 1:1 to 1.25:1 water to grain by volume,
 * off the heat, covered, left alone for about five minutes, then fluffed with a
 * fork. The model turns that into four live quantities:
 *
 * - `hydration` climbs while there is water and steam. It cannot pass the cap
 *   set by how much water you poured, which is why under-watering can never be
 *   fixed by waiting: the grains simply stop.
 * - `mush` climbs only when there is water left over after the grains are full.
 *   That is the paste failure, and it needs both too much water and too much
 *   time.
 * - `steam` builds under a lid and vents without one. It sets the absorption
 *   rate, so a lidless pot is slow rather than instantly ruined.
 * - `evenness` decays while the lid is off, because the top dries while the
 *   bottom sits in the water.
 *
 * Everything here is pure. Time comes in through `advance`, the fluffing
 * results come in through `evaluate`, and the canvas reads the same numbers the
 * gauges do.
 */

export type DishId = 'plain' | 'buttered' | 'saffron' | 'coarse'

export type Dish = {
  id: DishId
  name: string
  /** Shown before the pour — the one thing that is different about this one. */
  hint: string
  /** Ideal water-to-grain ratio by volume. */
  ratio: number
  /** Ratio error, either way, that costs the whole hydration mark. */
  tolerance: number
  /** Seconds of fully-steamed steeping to reach full hydration. */
  steep: number
  /** How much of the batch sticks together by the time the lid comes off. */
  clumpiness: number
  /** Grain size multiplier, for the renderer. */
  grainScale: number
  /** Hue of the water and of a fully hydrated grain, for the renderer. */
  tint: string
}

export const DISHES: Dish[] = [
  {
    id: 'plain',
    name: 'Plain',
    hint: 'Water just over the grain, lid on, five minutes, fork. Nothing else.',
    ratio: 1.15,
    tolerance: 0.5,
    steep: 300,
    clumpiness: 0.34,
    grainScale: 1,
    tint: '#e8bd72',
  },
  {
    id: 'buttered',
    name: 'Buttered',
    hint: 'Fat coats every grain, so it drinks slower — but almost nothing sticks.',
    ratio: 1.2,
    tolerance: 0.5,
    steep: 380,
    clumpiness: 0.16,
    grainScale: 1,
    tint: '#f0c878',
  },
  {
    id: 'saffron',
    name: 'Saffron',
    hint: 'The water is the expensive part. Measure it like it cost something.',
    ratio: 1.1,
    tolerance: 0.32,
    steep: 260,
    clumpiness: 0.3,
    grainScale: 1,
    tint: '#eda63c',
  },
  {
    id: 'coarse',
    name: 'Coarse',
    hint: 'Bigger grain. Twice the water, twice the wait, and it clings.',
    ratio: 1.9,
    tolerance: 0.6,
    steep: 520,
    clumpiness: 0.62,
    grainScale: 1.45,
    tint: '#dfae62',
  },
]

export function dish(id: DishId): Dish {
  return DISHES.find((d) => d.id === id) ?? DISHES[0]
}

export type Phase = 'butter' | 'bloom' | 'pour' | 'steep' | 'fluff' | 'pour2' | 'steep2' | 'fluff2' | 'done'

export type State = {
  dishId: DishId
  phase: Phase
  /** Water poured so far, as a ratio to the grain. */
  water: number
  covered: boolean
  /** Seconds since the lid went on. */
  elapsed: number
  hydration: number
  mush: number
  steam: number
  evenness: number
  /** Seconds of fluffing left before it is too cold to bother. */
  fluffLeft: number
  butterLevel: number
  bloomLevel: number
  secondRound: boolean
  result: Result | null
}

export type Part = { label: string; value: number; note: string }

export type Result = {
  title: string
  note: string
  /** 0..1. */
  score: number
  /** 1..3. */
  stars: number
  parts: Part[]
}

/** Seconds of fluffing before the batch is served whether you like it or not. */
export const FLUFF_SECONDS = 14
/** Pouring rate, in ratio units per second of holding. */
export const POUR_RATE = 0.42
export const MAX_WATER = 2.6

export function initialState(dishId: DishId = 'plain'): State {
  return {
    dishId,
    phase: dishId === 'buttered' ? 'butter' : dishId === 'saffron' ? 'bloom' : 'pour',
    water: 0,
    covered: false,
    elapsed: 0,
    hydration: 0,
    mush: 0,
    steam: 0,
    evenness: 1,
    fluffLeft: FLUFF_SECONDS,
    butterLevel: 0,
    bloomLevel: 0,
    secondRound: false,
    result: null,
  }
}

/** The most hydration the water in the pot can possibly support. */
export function capacity(s: State): number {
  return clamp01(s.water / dish(s.dishId).ratio)
}

/**
 * Advances the simulation by `dt` seconds of *pot* time. The component scales
 * wall-clock time up so a five minute steep takes fifteen seconds to play.
 */
export function advance(s: State, dt: number): State {
  if (s.phase === 'butter' || s.phase === 'bloom') {
    return s
  }
  if (s.phase === 'pour' || s.phase === 'pour2') {
    return s.covered ? { ...s, steam: Math.min(1, s.steam + dt / 6) } : s
  }
  if (s.phase === 'fluff' || s.phase === 'fluff2') {
    return { ...s, fluffLeft: Math.max(0, s.fluffLeft - dt) }
  }
  if (s.phase !== 'steep' && s.phase !== 'steep2') return s

  const d = dish(s.dishId)

  // Steam is the engine. A lid builds it in a few seconds; without one it
  // bleeds off to a floor set by the pot still being hot.
  const steam = s.covered
    ? Math.min(1, s.steam + dt / 6)
    : Math.max(0.18, s.steam - dt / 3)

  const rate = ((0.35 + 0.65 * steam) / d.steep) * dt
  const hydration = Math.min(capacity(s), s.hydration + rate)

  // Water the grains cannot take is water that turns the batch to paste, and it
  // only gets the chance once they are close to full.
  const spare = Math.max(0, s.water - d.ratio)
  const soak = hydration > 0.86 ? (spare / d.ratio) * (dt / d.steep) * 2.2 : 0
  const mush = clamp01(s.mush + soak)

  const evenness = s.covered
    ? s.evenness
    : Math.max(0, s.evenness - (dt / d.steep) * 0.9)

  return { ...s, elapsed: s.elapsed + dt, steam, hydration, mush, evenness }
}

/**
 * Grades the batch. `separated` and `overworked` come out of the fluffing
 * minigame: the fraction of grains combed apart, and how much combing happened
 * after there was anything left to separate.
 */
export function evaluate(
  s: State,
  separated: number,
  overworked: number,
): Result {
  const d = dish(s.dishId)

  const ratioErr = Math.abs(s.water - d.ratio)
  const ratioMark = clamp01(1 - ratioErr / d.tolerance)
  // Hydration is what the player actually tastes; the ratio only matters
  // through it, so it counts for less on its own.
  const hydrationMark = clamp01(1 - (1 - s.hydration) * 1.7) * (0.55 + 0.45 * ratioMark)
  const textureMark = clamp01(1 - s.mush * 1.3)
  const separateMark = clamp01(separated * 1.05) * clamp01(1 - overworked * 0.55)
  const evenMark = 0.35 + 0.65 * s.evenness

  // A weighted mean, not a product: one slip should cost a star, not the batch.
  // The floor is instead enforced by the failure cases in `describe`.
  let score = clamp01(
    hydrationMark * 0.36 +
      textureMark * 0.24 +
      separateMark * 0.26 +
      evenMark * 0.14,
  )
  if (s.dishId === 'buttered' && s.butterLevel < 0.9) score *= 0.5
  if (s.dishId === 'saffron' && s.bloomLevel < 0.9) score *= 0.5
  if (s.dishId === 'coarse' && !s.secondRound) score *= 0.5

  const parts: Part[] = [
    { label: 'hydration', value: hydrationMark, note: hydrationNote(s, d) },
    { label: 'texture', value: textureMark, note: textureNote(s) },
    { label: 'separation', value: separateMark, note: separateNote(separated, overworked) },
    { label: 'evenness', value: evenMark, note: s.evenness > 0.9 ? 'lid stayed on' : 'steam got out' },
  ]

  const { title, note } = describe(s, d, separated, score)
  return { title, note, score, stars: starsFor(score), parts }
}

export function starsFor(score: number): number {
  return score >= 0.88 ? 3 : score >= 0.68 ? 2 : 1
}

function describe(s: State, d: Dish, separated: number, score: number) {
  // Lead with the specific failure when there is one — a grade alone teaches
  // the player nothing.
  if (s.mush > 0.45)
    return {
      title: 'Paste',
      note: 'Too much water, left to sit in it. This is wallpaper adhesive with ambitions.',
    }
  if (s.hydration < 0.55)
    return {
      title: 'Crunchy',
      note:
        capacity(s) < 0.75
          ? 'Never enough water in there to finish the job. The middle of every grain is still a small dry rock.'
          : 'Off the heat too early. The middle of every grain is still a small dry rock.',
    }
  if (separated < 0.35)
    return {
      title: 'One Large Unit',
      note: 'Barely combed. It arrives at the table as a single sad slab.',
    }
  if (s.evenness < 0.5)
    return {
      title: 'Uneven',
      note: 'The lid spent too long off. The top is dry and the bottom is not.',
    }
  if (score >= 0.88)
    return {
      title: 'Perfect',
      note: `Separate, tender, steaming. Every grain its own grain. ${d.name}, done properly.`,
    }
  if (score >= 0.68)
    return {
      title: 'Very good',
      note: 'Genuinely good couscous. A touch off ideal, but nobody at the table would say so.',
    }
  return {
    title: 'Fine',
    note: 'It is couscous. It is on the plate. Nobody is upset.',
  }
}

function hydrationNote(s: State, d: Dish) {
  if (s.water < d.ratio * 0.8) return 'not enough water'
  if (s.water > d.ratio * 1.35) return 'drowned'
  if (s.hydration < 0.9) return 'wanted longer'
  return 'drank exactly what it needed'
}

function textureNote(s: State) {
  if (s.mush > 0.4) return 'gluey'
  if (s.mush > 0.12) return 'a little claggy'
  return 'each grain intact'
}

function separateNote(separated: number, overworked: number) {
  if (overworked > 0.4) return 'over-combed'
  if (separated < 0.6) return 'clumps left in'
  if (separated < 0.95) return 'nearly all loose'
  return 'not one clump left'
}

function clamp01(n: number) {
  return n < 0 ? 0 : n > 1 ? 1 : n
}

/* Progress -------------------------------------------------------------- */

export const SAVE_KEY = 'couscous.cooking.v2'

/** Best stars per dish. A dish unlocks once the one before it earns two. */
export type Progress = Record<string, number>

export function unlocked(progress: Progress, id: DishId): boolean {
  const i = DISHES.findIndex((d) => d.id === id)
  if (i <= 0) return true
  return (progress[DISHES[i - 1].id] ?? 0) >= 2
}

export function record(progress: Progress, id: DishId, stars: number): Progress {
  return stars > (progress[id] ?? 0) ? { ...progress, [id]: stars } : progress
}
