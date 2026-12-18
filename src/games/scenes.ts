import {
  HEIGHT,
  Sand,
  WIDTH,
  WALL,
  STRIPE,
  GRAIN,
  PEA,
  type Tool,
} from './sand'

export const scenes = [
  'Big bowl',
  'Hourglass',
  'Pinball',
  'Pea soup',
  'Cascade',
] as const
export type Scene = (typeof scenes)[number]

export function starter(
  scene: Scene = scenes[0],
  width = WIDTH,
  height = HEIGHT,
) {
  const sand = new Sand(width, height)
  const x = (u: number) => Math.round((width - 1) * u)
  const y = (v: number) => Math.round((height - 1) * v)
  function dot(u: number, v: number, tool: Tool, size = 1) {
    sand.dab(x(u), y(v), tool, size)
  }
  function line(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    tool: Tool = 'Wall',
    size = 1,
  ) {
    sand.line(x(ax), y(ay), x(bx), y(by), tool, size)
  }
  function run(steps: number) {
    for (let i = 0; i < steps; i++) sand.step()
  }

  switch (scene) {
    case 'Big bowl': {
      // Cross-section of a porcelain bowl. Every part can be erased.
      // Rasterize both curves at cell resolution so there are no gaps
      // along the near-vertical sides, even on a square phone board.
      for (let row = 0; row < height; row++) {
        for (let col = 0; col < width; col++) {
          const u = Math.abs((col + 0.5) / width - 0.5),
            v = row / height
          const i = row * width + col
          const inside =
            Math.hypot(u / 0.295, Math.max(0, v - 0.435) / 0.36) < 1
          const outside =
            v >= 0.435 && Math.hypot(u / 0.326, (v - 0.435) / 0.416) < 1
          const rim = u < 0.34 && u > 0.286 && v >= 0.417 && v < 0.47
          const foot = u < 0.114 && v >= 0.82 && v < 0.89
          if (rim || (outside && !inside) || foot) {
            sand.cells[i] =
              (v > 0.46 && v < 0.49) || (v > 0.857 && v < 0.879) ? STRIPE : WALL
          } else if (inside && v > 0.28 + 2.95 * u * u) {
            sand.cells[i] = GRAIN + Math.floor(Math.random() * 4)
            sand.grains++
          } else if (
            u < 0.06 &&
            v > 0.23 + u * 0.7 &&
            v <= 0.28 + 2.95 * u * u
          ) {
            sand.cells[i] = PEA + Math.floor(Math.random() * 4)
          }
        }
      }
      for (const side of [0.083, 0.917]) {
        line(side - 0.05, 0.91, side + 0.05, 0.91, 'Pour')
      }
      run(26)
      break
    }
    case 'Hourglass':
      for (const side of [0, 1]) {
        const tip = 0.5 + ((side ? 1 : -1) * 4) / width
        line(side, 0.12, tip, 0.48)
        line(tip, 0.48, tip, 0.52)
        line(tip, 0.52, side, 0.88)
      }
      for (let j = 0; j < 6; j++)
        line(
          0.08 + j * 0.053,
          0.035 + j * 0.04,
          0.92 - j * 0.053,
          0.035 + j * 0.04,
          j === 3 ? 'Peas' : 'Pour',
        )
      run(Math.floor(0.55 * height))
      break
    case 'Pinball':
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 7 - (j % 2); i++) {
          dot(
            (i + 1 + (j % 2) / 2) / 8,
            0.21 + j * 0.16,
            (j === 0 && i % 2 === 1) || (j === 2 && i % 2 === 0)
              ? 'Bounce'
              : 'Wall',
            2,
          )
        }
      }
      for (const u of [0.25, 0.5, 0.75]) dot(u, 0.08, 'Spout')
      dot(0.5, 0.08, 'Spout')
      dot(0.5, 0.08, 'Spout')
      for (const u of [0.16, 0.5, 0.84]) {
        line(u - 0.17, 0.78, u - 0.032, 0.94)
        line(u + 0.032, 0.94, u + 0.17, 0.78)
        dot(u, 0.94, 'Drain')
      }
      run(height)
      break
    case 'Pea soup':
      for (let j = 0; j < 6; j++)
        line(0.03, 0.6 + j * 0.065, 0.97, 0.6 + j * 0.065, 'Water')
      for (const u of [0.16, 0.48, 0.84]) dot(u, 0.73, 'Peas', 2)
      line(0.3, 0.1, 0.68, 0.1, 'Pour', 2)
      run(height)
      break
    case 'Cascade':
      line(0.05, 0.32, 0.36, 0.53)
      line(0.64, 0.53, 0.95, 0.32)
      line(0.3, 0.73, 0.39, 0.88)
      line(0.39, 0.88, 0.61, 0.88)
      line(0.61, 0.88, 0.7, 0.73)
      for (let i = 0; i < 150; i++) {
        dot(0.15 + Math.random() * 0.7, 0.08, 'Pour')
        run(1)
      }
  }
  return sand
}
