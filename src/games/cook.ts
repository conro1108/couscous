export const stages = [
  { title: 'Add the water', action: 'Pour', target: 65 },
  { title: 'Let it steam', action: 'Lift lid', target: 32 },
  { title: 'Fluff with a fork', action: 'Fluff', target: 53 },
]

export function order(hits: number) {
  const plate = Math.floor(hits / stages.length)
  const step = hits % stages.length
  const speed = Math.min(12, plate + step * 0.45)
  return {
    ...stages[step],
    plate: plate + 1,
    step,
    center: 20 + ((stages[step].target - 20 + 23 * plate) % 60),
    tolerance: 14 - speed * 0.65,
    period: 2500 - speed * 118,
  }
}

export function cursor(ms: number, period: number) {
  return 100 - Math.abs(((ms % period) / period) * 200 - 100)
}

export function judge(distance: number, tolerance: number) {
  if (Math.abs(distance) <= tolerance / 3) return 'Perfect!'
  if (Math.abs(distance) <= tolerance) return 'Nice!'
  return distance < 0 ? 'Too little!' : 'Too much!'
}
