export const shop = [
  { id: 'spoon', label: 'Spoon', price: 10, output: 1, icon: 'grain' },
  { id: 'basket', label: 'Bucket', price: 60, output: 5, icon: 'bucket' },
  { id: 'fluffer', label: 'Steam engine', price: 440, output: 32, icon: 'pot' },
  {
    id: 'semolinary',
    label: 'Pasta patent',
    price: 3500,
    output: 210,
    icon: 'book',
  },
  {
    id: 'rift',
    label: 'Grain exchange',
    price: 32000,
    output: 1700,
    icon: 'coin',
  },
] as const

type Item = (typeof shop)[number]
export type Factory = {
  levels: Record<Item['id'], number>
  grains: number
  goldenGrains: number
  lastSeen: number
}

function nonnegative(x: unknown) {
  return typeof x === 'number' && Number.isFinite(x) ? Math.max(0, x) : 0
}

// Keep level IDs compatible with the original clicker's local save.
export function restore(raw: Partial<Factory> | null, now: number): Factory {
  const levels = { spoon: 0, basket: 0, fluffer: 0, semolinary: 0, rift: 0 }
  for (const item of shop) {
    levels[item.id] = Math.floor(nonnegative(raw?.levels?.[item.id]))
  }
  return {
    levels,
    grains: nonnegative(raw?.grains),
    goldenGrains: Math.floor(nonnegative(raw?.goldenGrains)),
    lastSeen: nonnegative(raw?.lastSeen) || now,
  }
}

export function multiplier(f: Factory) {
  return 1 + f.goldenGrains * 0.25
}
export function tap(f: Factory) {
  return (1 + f.levels.spoon) * multiplier(f)
}
export function rate(f: Factory) {
  return (
    multiplier(f) *
    shop.reduce((n, item) => n + f.levels[item.id] * item.output, 0)
  )
}
export function price(f: Factory, item: Item) {
  return Math.ceil(item.price * Math.pow(1.2, f.levels[item.id]))
}
export function purchase(f: Factory, item: Item) {
  const cost = price(f, item)
  if (f.grains < cost) return f
  return {
    ...f,
    grains: f.grains - cost,
    levels: { ...f.levels, [item.id]: f.levels[item.id] + 1 },
  }
}

export function accrue(f: Factory, now: number) {
  const elapsed = Math.min(14400, Math.max(0, now - f.lastSeen) / 1000)
  return { ...f, lastSeen: now, grains: f.grains + rate(f) * elapsed }
}

export function bonus(f: Factory) {
  return Math.floor(Math.sqrt(f.grains / 1e6))
}
export function retire(f: Factory) {
  const count = bonus(f)
  if (!count) return f
  return restore({ goldenGrains: f.goldenGrains + count }, f.lastSeen)
}

export function number(amount: number) {
  if (amount < 1000) return Math.floor(amount).toString()
  const units = ['', 'K', 'M', 'B', 'T']
  const power = Math.min(4, Math.floor(Math.log10(amount) / 3))
  return Math.floor((amount / 1000 ** power) * 100) / 100 + units[power]
}
