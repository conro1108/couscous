// One cell per pixel. The moving ingredients each have four shades, ordered
// by density so a grain sinks through water and a pea rises to the surface.
export const WIDTH = 240
export const HEIGHT = 144
export const WALL = 1
export const BOUNCE = 2
export const STRIPE = 3
export const PEA = 4
export const WATER = 8
export const GRAIN = 12

export const tools = [
  'Pour',
  'Water',
  'Peas',
  'Stir',
  'Blast',
  'Wall',
  'Bounce',
  'Spout',
  'Drain',
  'Erase',
] as const
export type Tool = (typeof tools)[number]
export type Point = { x: number; y: number }
export type Device = Point & { type: 'Spout' | 'Drain'; ingredient: number }
type Flight = Point & { vx: number; vy: number }
const materials = { Pour: GRAIN, Water: WATER, Peas: PEA }
const shade = () => Math.floor(Math.random() * 4)

export function radiusFor(tool: Tool, size = 1) {
  if (tool === 'Spout' || tool === 'Drain') return 6
  if (tool === 'Blast' || tool === 'Stir') return [11, 19, 32][size]
  if (tool === 'Wall' || tool === 'Bounce') return [1, 2, 4][size]
  if (tool === 'Erase') return [3, 7, 14][size]
  return [1, 4, 8][size]
}

export class Sand {
  readonly width: number
  readonly height: number
  readonly cells: Uint8Array
  private flights = new Map<number, Flight>()
  devices: Device[] = []
  grains = 0
  awake = true
  gx = 0
  gy = 1

  constructor(width = WIDTH, height = HEIGHT) {
    this.width = width
    this.height = height
    this.cells = new Uint8Array(width * height)
  }

  copy() {
    const next = new Sand(this.width, this.height)
    next.cells.set(this.cells)
    next.grains = this.grains
    next.devices = this.devices.map((d) => ({ ...d }))
    for (const [index, flight] of this.flights)
      next.flights.set(index, { ...flight })
    next.tilt(this.gx, this.gy)
    return next
  }

  tilt(x: number, y: number) {
    if (this.gx === x && this.gy === y) return
    this.gx = x
    this.gy = y
    this.awake = true
  }

  flip() {
    this.tilt(-this.gx, -this.gy)
  }

  private put(index: number, cell: number) {
    if (this.cells[index] >= GRAIN) this.grains--
    if (cell >= GRAIN) this.grains++
    this.flights.delete(index)
    this.cells[index] = cell
    this.awake = true
  }

  private place(x: number, y: number, type: Device['type']) {
    const existing = this.devices.find((d) => Math.hypot(x - d.x, y - d.y) < 10)
    if (existing) {
      if (existing.type !== type) existing.type = type
      else if (type === 'Spout') {
        existing.ingredient =
          existing.ingredient === GRAIN
            ? WATER
            : existing.ingredient === WATER
              ? PEA
              : GRAIN
      }
      return
    }
    this.devices.push({ x, y, type, ingredient: GRAIN })
  }

  dab(x: number, y: number, tool: Tool, size = 1, dx = 0, dy = 0) {
    this.awake = true
    const radius = radiusFor(tool, size)
    if (tool === 'Spout' || tool === 'Drain') {
      this.place(x, y, tool)
      return
    }
    if (tool === 'Blast') {
      this.blast(x, y, radius)
      return
    }
    if (tool === 'Erase') {
      this.devices = this.devices.filter(
        (d) => Math.hypot(x - d.x, y - d.y) > radius + 5,
      )
    }
    for (let j = -radius; j <= radius; j++) {
      for (let i = -radius; i <= radius; i++) {
        if (i * i + j * j > radius * radius) continue
        const col = x + i,
          row = y + j
        if (col < 0 || col >= this.width || row < 0 || row >= this.height)
          continue
        const index = col + row * this.width
        const cell = this.cells[index]
        if (tool === 'Pour' || tool === 'Peas' || tool === 'Water') {
          if (!cell && Math.random() < 0.72)
            this.put(index, materials[tool] + shade())
        } else if (tool === 'Stir') {
          if (cell < PEA) continue
          const speed = Math.min(1, 3.6 / (Math.hypot(dx, dy) || 1))
          this.launch(
            index,
            dx * speed - (j * 2 + i * 0.5) / radius,
            dy * speed + (i * 2 - j * 0.5) / radius,
          )
        } else {
          this.put(
            index,
            tool === 'Wall' ? WALL : tool === 'Bounce' ? BOUNCE : 0,
          )
        }
      }
    }
  }

  line(x: number, y: number, toX: number, toY: number, tool: Tool, size = 1) {
    const dx = toX - x,
      dy = toY - y
    const spacing = Math.max(1, radiusFor(tool, size) * 0.65)
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / spacing))
    for (let k = 0; k <= n; k++) {
      this.dab(
        Math.round(x + (dx * k) / n),
        Math.round(y + (dy * k) / n),
        tool,
        size,
        dx,
        dy,
      )
    }
  }

  // Impulses keep subpixel velocity until a particle lands. Trace fast
  // paths a cell at a time so even a blast can't cross a thin wall.
  private launch(index: number, vx: number, vy: number) {
    this.flights.set(index, {
      x: index % this.width,
      y: Math.floor(index / this.width),
      vx,
      vy,
    })
  }

  private fly() {
    const next = new Map<number, Flight>()
    const { width, height, cells } = this
    for (const [start, f] of this.flights) {
      f.vx = 0.989 * f.vx + this.gx * 0.077
      f.vy = 0.989 * f.vy + this.gy * 0.077
      const steps = Math.ceil(Math.max(Math.abs(f.vx), Math.abs(f.vy), 1))
      let at = start
      let stopped = false
      for (let k = 0; k < steps; k++) {
        f.x += f.vx / steps
        f.y += f.vy / steps
        const x = Math.round(f.x),
          y = Math.round(f.y)
        const target = x + y * width
        if (x < 0 || y < 0 || x >= width || y >= height) {
          stopped = true
          break
        }
        if (target !== at && cells[target]) {
          // Transmit a buried shock through the pile to its free surface.
          // Solid walls terminate the pulse, regardless of its speed.
          if (
            cells[target] >= PEA &&
            !next.has(target) &&
            f.vx * f.vx + f.vy * f.vy > 1
          ) {
            next.set(target, { x, y, vx: f.vx * 0.99, vy: f.vy * 0.99 })
          }
          stopped = true
          break
        }
        if (target !== at) {
          cells[target] = cells[at]
          cells[at] = 0
          at = target
        }
      }
      if (at !== start) next.delete(start)
      if (!stopped && (this.gx || this.gy || Math.hypot(f.vx, f.vy) > 0.08))
        next.set(at, f)
    }
    this.flights = next
  }

  // A blast under a dense heap vents at the surface. Walk each column
  // up to open air and launch its outer layers first, without crossing walls.
  private blast(x: number, y: number, radius: number) {
    const { width, height, cells, gx } = this
    const gy = gx || this.gy ? this.gy : 1
    const vertical = Math.abs(gy) >= Math.abs(gx)
    const direction = Math.sign(vertical ? gy : gx) || 1
    const index = (u: number, v: number) =>
      vertical ? v * width + u : u * width + v
    for (let offset = -radius; offset <= radius; offset++) {
      const u = (vertical ? x : y) + offset
      if (u < 0 || u >= (vertical ? width : height)) continue
      const reach = Math.floor(Math.sqrt(radius * radius - offset * offset))
      const end = vertical ? height : width
      const pos = vertical ? y : x
      let v = pos
      while (
        v >= 0 &&
        v < end &&
        !cells[index(u, v)] &&
        Math.abs(v - pos) < reach
      )
        v += direction
      if (v < 0 || v >= end || cells[index(u, v)] < PEA) continue
      while (v >= 0 && v < end && cells[index(u, v)] >= PEA) v -= direction
      const spread = offset / radius
      for (let k = 0; k < reach * 0.72; k++) {
        v += direction
        if (v < 0 || v >= end || cells[index(u, v)] < PEA) break
        const lift = 4.6 - 1.6 * Math.abs(spread) - k * 0.09 + Math.random()
        const side = 3.2 * spread + Math.random() - 0.5
        this.launch(
          index(u, v),
          -gx * lift + (vertical ? side : 0),
          -gy * lift + (vertical ? 0 : side),
        )
      }
    }
  }

  shake() {
    this.awake = true
    for (let i = 0; i < this.cells.length; i++) {
      if (this.cells[i] < PEA) continue
      const lift = 3.5 + Math.random(),
        side = (Math.random() - 0.5) * 2
      if (this.gx || this.gy)
        this.launch(
          i,
          -lift * this.gx + side * this.gy,
          -lift * this.gy - side * this.gx,
        )
      else this.launch(i, side, (Math.random() - 0.5) * 4)
    }
  }

  private runDevices() {
    for (const { type, x, y, ingredient } of this.devices) {
      const r = type === 'Spout' ? 1 : 6
      for (
        let j = Math.max(0, y - r);
        j <= Math.min(this.height - 1, y + r);
        j++
      ) {
        for (
          let i = Math.max(0, x - r);
          i <= Math.min(this.width - 1, x + r);
          i++
        ) {
          const index = i + j * this.width
          if (type === 'Drain') {
            if (this.cells[index] >= PEA) this.put(index, 0)
          } else if (!this.cells[index]) this.put(index, ingredient + shade())
        }
      }
    }
  }

  step() {
    if (!this.awake) return
    const { cells, gx, gy, width, height } = this
    if (this.flights.size) this.fly()
    this.runDevices()
    this.awake = this.devices.length > 0 || this.flights.size > 0
    if (!gx && !gy) return

    // Sweep against the dominant axis. The secondary component determines
    // the fraction of steps taken diagonally, including slide along edges.
    const vertical = Math.abs(gy) >= Math.abs(gx)
    const rows = vertical ? height : width
    const cols = vertical ? width : height
    const major = vertical ? gy : gx
    const minor = vertical ? gx : gy
    const slope = Math.abs(minor / major)
    const across = vertical ? 1 : width
    const down = (vertical ? width : 1) * Math.sign(major)
    const first = down > 0 ? (rows - 1) * down : 0

    for (let r = 0; r < rows; r++) {
      const start = first - r * down
      const sign =
        slope > 0.03 ? Math.sign(minor) : Math.random() < 0.5 ? -1 : 1
      const side = across * sign
      // Start at the low edge, so a lateral slide is processed only once.
      for (let j = 0; j < cols; j++) {
        const from = start + (sign > 0 ? cols - 1 - j : j) * across
        const cell = cells[from]
        if (cell < PEA || this.flights.has(from)) continue
        const kind = cell & ~3
        const below = from + down
        let to = from
        if (r > 0 && cells[below] === BOUNCE) {
          const force = 2.4 + Math.random() * 1.8,
            drift = (Math.random() - 0.5) * 3
          this.launch(from, -force * gx + drift * gy, -force * gy - drift * gx)
          this.awake = true
          continue
        }
        if (r > 0) {
          if (j > 0 && slope && Math.random() < slope && !cells[below + side])
            to = below + side
          else if (
            !cells[below] ||
            (cells[below] >= PEA &&
              cells[below] < kind &&
              !this.flights.has(below))
          )
            to = below
          else if (j > 0 && !cells[below + side]) to = below + side
          else if (j < cols - 1 && slope < 0.42 && !cells[below - side])
            to = below - side
        }
        if (kind === WATER && to === from && r > 0) {
          // Look both ways for a lower surface. Only cross open cells,
          // and stop moving when the pool has actually levelled out.
          for (let direction = 1; direction >= -1; direction -= 2) {
            if (direction < 0 && slope > 0.05) break
            const limit = direction > 0 ? j : cols - 1 - j
            const step = side * direction
            for (let k = 1; k <= limit; k++) {
              const candidate = from + k * step
              if (cells[candidate]) break
              if (!cells[candidate + down]) {
                to = candidate + down
                break
              }
            }
            if (to !== from) break
          }
        }
        if (
          to === from &&
          j > 0 &&
          !cells[from + side] &&
          slope > (kind === WATER ? 0.04 : 0.12)
        ) {
          if (Math.random() < slope) to = from + side
          else this.awake = true
        }
        if (to !== from) {
          cells[from] = cells[to]
          cells[to] = cell
          this.awake = true
        }
      }
    }
  }
}
