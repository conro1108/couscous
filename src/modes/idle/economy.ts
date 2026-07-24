/** Couscous Inc. — the numbers. */

export type UpgradeId = 'spoon' | 'basket' | 'fluffer' | 'semolinary' | 'rift'

export type Upgrade = {
  id: UpgradeId
  name: string
  blurb: string
  baseCost: number
  /** Grains per second added per level. */
  rate: number
}

export const UPGRADES: Upgrade[] = [
  {
    id: 'spoon',
    name: 'Wooden Spoon',
    blurb: 'A spoon. It does spoon things.',
    baseCost: 15,
    rate: 0.3,
  },
  {
    id: 'basket',
    name: 'Steam Basket',
    blurb: 'Traditional. Slow. Correct.',
    baseCost: 220,
    rate: 4,
  },
  {
    id: 'fluffer',
    name: 'Auto-Fluffer',
    blurb: 'Tireless. Slightly menacing.',
    baseCost: 4_800,
    rate: 52,
  },
  {
    id: 'semolinary',
    name: 'The Semolinary',
    blurb: 'Where grains are trained.',
    baseCost: 92_000,
    rate: 780,
  },
  {
    id: 'rift',
    name: 'Semolina Rift',
    blurb: 'It should not be open. It pays well.',
    baseCost: 1_900_000,
    rate: 11_000,
  },
]

const COST_GROWTH = 1.16
export const SAVE_VERSION = 2
export const SAVE_KEY = 'couscous.idle'
/** Offline earnings are capped so a long absence can't trivialise the game. */
export const MAX_OFFLINE_SECONDS = 4 * 3600

export type Save = {
  version: number
  grains: number
  levels: Record<UpgradeId, number>
  goldenGrains: number
  lastSeen: number
}

export function emptySave(): Save {
  return {
    version: SAVE_VERSION,
    grains: 0,
    levels: { spoon: 0, basket: 0, fluffer: 0, semolinary: 0, rift: 0 },
    goldenGrains: 0,
    lastSeen: Date.now(),
  }
}

export function costOf(u: Upgrade, level: number): number {
  return Math.ceil(u.baseCost * Math.pow(COST_GROWTH, level))
}

/** Prestige currency gives a flat multiplier to everything. */
export function multiplier(save: Save): number {
  return 1 + save.goldenGrains * 0.25
}

export function ratePerSecond(save: Save): number {
  let r = 0
  for (const u of UPGRADES) r += u.rate * save.levels[u.id]
  return r * multiplier(save)
}

export function perTap(save: Save): number {
  return 1 * multiplier(save)
}

/** Golden grains awarded if the player prestiged right now. */
export function pendingPrestige(save: Save): number {
  if (save.grains < 1e6) return 0
  return Math.floor(Math.sqrt(save.grains / 1e6))
}

export function buy(save: Save, id: UpgradeId): Save {
  const u = UPGRADES.find((x) => x.id === id)!
  const cost = costOf(u, save.levels[id])
  if (save.grains < cost) return save
  return {
    ...save,
    grains: save.grains - cost,
    levels: { ...save.levels, [id]: save.levels[id] + 1 },
  }
}

export function prestige(save: Save): Save {
  const gained = pendingPrestige(save)
  if (gained <= 0) return save
  return { ...emptySave(), goldenGrains: save.goldenGrains + gained }
}

/**
 * Accepts anything that was in localStorage and returns a valid save.
 * Corrupt or unknown data resets rather than throwing — losing a clicker save
 * is better than a white screen.
 */
export function migrate(raw: unknown): Save {
  if (!raw || typeof raw !== 'object') return emptySave()
  const r = raw as Partial<Save>
  if (typeof r.grains !== 'number' || !Number.isFinite(r.grains)) {
    return emptySave()
  }

  const base = emptySave()
  const levels = { ...base.levels }
  if (r.levels && typeof r.levels === 'object') {
    for (const u of UPGRADES) {
      const v = (r.levels as Record<string, unknown>)[u.id]
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        levels[u.id] = Math.floor(v)
      }
    }
  }

  return {
    version: SAVE_VERSION,
    grains: Math.max(0, r.grains),
    levels,
    goldenGrains:
      typeof r.goldenGrains === 'number' && r.goldenGrains >= 0
        ? Math.floor(r.goldenGrains)
        : 0,
    lastSeen: typeof r.lastSeen === 'number' ? r.lastSeen : Date.now(),
  }
}

/** Grains banked while the tab was closed. */
export function applyOffline(
  save: Save,
  now: number,
): { save: Save; earned: number } {
  const seconds = Math.min(
    Math.max((now - save.lastSeen) / 1000, 0),
    MAX_OFFLINE_SECONDS,
  )
  const earned = ratePerSecond(save) * seconds
  return { save: { ...save, grains: save.grains + earned, lastSeen: now }, earned }
}

const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx']

export function fmt(n: number): string {
  if (!Number.isFinite(n)) return '∞'
  if (n < 1000) return Math.floor(n).toString()
  const tier = Math.min(Math.floor(Math.log10(n) / 3), UNITS.length - 1)
  const scaled = n / Math.pow(1000, tier)
  return `${scaled.toFixed(scaled < 10 ? 2 : scaled < 100 ? 1 : 0)}${UNITS[tier]}`
}
