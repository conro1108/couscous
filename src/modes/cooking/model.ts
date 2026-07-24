/**
 * Couscous, modelled honestly.
 *
 * Real instant couscous wants roughly 1:1 to 1.25:1 water to grain by volume,
 * off the heat, covered, left alone for about five minutes, then fluffed with
 * a fork. The two classic failures are both impatience: too much water plus
 * stirring gives you paste, and fluffing early releases the steam that was
 * still doing the work.
 */

export type Phase = 'setup' | 'steeping' | 'done'

export type State = {
  phase: Phase
  /** Water-to-grain ratio the player dialled in. */
  ratio: number
  /** Whether the lid went on. */
  covered: boolean
  /** Seconds elapsed since steeping began. */
  elapsed: number
  /** Times the player stirred during steeping. Each one costs texture. */
  stirs: number
  result: Result | null
}

export type Result = {
  grade: 'perfect' | 'good' | 'edible' | 'bad'
  title: string
  note: string
  /** 0..1, drives the meter. */
  score: number
}

export const IDEAL_RATIO = 1.15
export const IDEAL_TIME = 300 // 5 minutes
const MIN_TIME = 180

export function initialState(): State {
  return {
    phase: 'setup',
    ratio: 1.5,
    covered: false,
    elapsed: 0,
    stirs: 0,
    result: null,
  }
}

/**
 * Scores a finished batch. Each factor is a 0..1 penalty-free fraction; the
 * final score is their product so any single bad decision is enough to ruin it,
 * which is how couscous actually behaves.
 */
export function evaluate(s: State): Result {
  const ratioErr = Math.abs(s.ratio - IDEAL_RATIO)
  const ratioScore = clamp01(1 - ratioErr / 0.85)

  // Undershooting the steep is punished harder than overshooting: couscous
  // forgives a few extra minutes, it does not forgive being served crunchy.
  const timeErr = s.elapsed - IDEAL_TIME
  const timeScore =
    timeErr < 0 ? clamp01(1 - -timeErr / 200) : clamp01(1 - timeErr / 900)

  const coverScore = s.covered ? 1 : 0.45
  const stirScore = clamp01(1 - s.stirs * 0.3)

  const score = ratioScore * timeScore * coverScore * stirScore

  return { ...describe(s, score), score }
}

function describe(s: State, score: number): Omit<Result, 'score'> {
  // Lead with the specific failure when there is one — a grade alone teaches
  // the player nothing.
  if (s.ratio > IDEAL_RATIO + 0.5 || s.stirs >= 2) {
    return {
      grade: 'bad',
      title: 'Paste',
      note:
        s.stirs >= 2
          ? 'You stirred it into a single sad unit. Couscous is fluffed, never stirred.'
          : 'Too much water. This is wallpaper adhesive with ambitions.',
    }
  }
  if (s.elapsed < MIN_TIME) {
    return {
      grade: 'bad',
      title: 'Crunchy',
      note: 'Fluffed early. The middle of every grain is still a small dry rock.',
    }
  }
  if (!s.covered) {
    return {
      grade: 'edible',
      title: 'Uneven',
      note: 'No lid, so the steam left. The top is dry and the bottom is not.',
    }
  }
  if (score > 0.9) {
    return {
      grade: 'perfect',
      title: 'Perfect',
      note: 'Separate, tender, steaming. Every grain its own grain. This is the one.',
    }
  }
  if (score > 0.7) {
    return {
      grade: 'good',
      title: 'Very good',
      note: 'Genuinely good couscous. A touch off ideal, but nobody at the table would say so.',
    }
  }
  return {
    grade: 'edible',
    title: 'Fine',
    note: 'It is couscous. It is on the plate. Nobody is upset.',
  }
}

function clamp01(n: number) {
  return n < 0 ? 0 : n > 1 ? 1 : n
}
