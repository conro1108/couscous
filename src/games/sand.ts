// A cell stores either empty space, a barrier or a grain's palette index.
// Sweep from the destination toward the source so grains move at most once.
export const WIDTH = 240
export const HEIGHT = 132
export const WALL = 1
export const tools = ['Pour', 'Wall', 'Erase'] as const
export type Tool = (typeof tools)[number]

export class Sand {
  cells = new Uint8Array(WIDTH * HEIGHT)
  gravity = 1
  grains = 0
  awake = true

  dab(x: number, y: number, tool: Tool) {
    this.awake = true
    const radius = tool === 'Erase' ? 6 : tool === 'Wall' ? 2 : 4
    for (let j = -radius; j <= radius; j++) {
      for (let i = -radius; i <= radius; i++) {
        if (i * i + j * j > radius * radius) continue
        const col = x + i,
          row = y + j
        if (col < 0 || col >= WIDTH || row < 0 || row >= HEIGHT) continue
        const index = col + row * WIDTH
        if (tool === 'Pour') {
          if (this.cells[index] || Math.random() < 0.35) continue
          this.cells[index] = Math.floor(Math.random() * 5) + 2
          this.grains++
        } else {
          if (this.cells[index] > WALL) this.grains--
          this.cells[index] = tool === 'Wall' ? WALL : 0
        }
      }
    }
  }

  line(x: number, y: number, toX: number, toY: number, tool: Tool) {
    const n = Math.max(1, Math.abs(toX - x), Math.abs(toY - y))
    for (let k = 0; k <= n; k++) {
      this.dab(
        Math.round(x + ((toX - x) * k) / n),
        Math.round(y + ((toY - y) * k) / n),
        tool,
      )
    }
  }

  step() {
    if (!this.awake) return
    this.awake = false
    const { cells, gravity } = this
    const dy = gravity * WIDTH
    for (let row = 1; row < HEIGHT; row++) {
      const start = (gravity === 1 ? HEIGHT - 1 - row : row) * WIDTH
      const left = Math.random() < 0.5
      for (let col = 0; col < WIDTH; col++) {
        const x = left ? col : WIDTH - 1 - col
        const from = start + x
        if (cells[from] <= WALL) continue
        let to = from + dy
        if (cells[to]) {
          const a = x > 0 && !cells[to - 1]
          const b = x < WIDTH - 1 && !cells[to + 1]
          if (!a && !b) continue
          to += a && (!b || Math.random() < 0.5) ? -1 : 1
        }
        this.awake = true
        cells[to] = cells[from]
        cells[from] = 0
      }
    }
  }

  flip() {
    this.gravity *= -1
    this.awake = true
  }

  shake() {
    this.awake = true
    for (let i = 0; i < this.cells.length; i++) {
      if (this.cells[i] <= WALL) continue
      const to = Math.floor(Math.random() * this.cells.length)
      if (this.cells[to] === 0) {
        this.cells[to] = this.cells[i]
        this.cells[i] = 0
      }
    }
  }
}

export function starter() {
  const sand = new Sand()
  sand.line(12, 42, 85, 72, 'Wall')
  sand.line(155, 72, 228, 42, 'Wall')
  sand.line(73, 93, 92, 115, 'Wall')
  sand.line(92, 115, 148, 115, 'Wall')
  sand.line(148, 115, 167, 93, 'Wall')
  for (let i = 0; i < 220; i++) {
    sand.dab(38 + Math.round(Math.random() * 164), 6, 'Pour')
    sand.step()
  }
  return sand
}
