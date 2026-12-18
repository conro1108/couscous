import { BOUNCE, GRAIN, PEA, WALL, WATER, type Sand } from './sand'

// Palette entries 4–15 are material variants. The rest are surface lighting,
// dark edges and hardware for the interactive taps and drains.
const palette = [
  0x302941, 0xd7efff, 0xfc6aa3, 0xf44736, 0x74cf52, 0x56ae45, 0xb3e956,
  0x95d840, 0x3685de, 0x378ee4, 0x448fe6, 0x408ad9, 0xffbe27, 0xf89a18,
  0xffdc3b, 0xffeb77, 0x713f68, 0x463c57, 0xffffff, 0x79a4ca, 0x9beeff,
  0xfff6a6, 0xdfff78, 0xb52a59, 0x15142c, 0x747792, 0x30273c, 0xfda537,
].map((c) => [c >> 16, (c >> 8) & 255, c & 255])

export function renderer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  const frame = ctx.createImageData(width, height)
  const { data } = frame
  function pixel(i: number, color: number) {
    const rgb = palette[color]
    data[i * 4] = rgb[0]
    data[i * 4 + 1] = rgb[1]
    data[i * 4 + 2] = rgb[2]
    data[i * 4 + 3] = 255
  }
  function box(x: number, y: number, w: number, h: number, color: number) {
    for (let row = Math.max(0, y); row < Math.min(height, y + h); row++) {
      for (let col = Math.max(0, x); col < Math.min(width, x + w); col++)
        pixel(row * width + col, color)
    }
  }
  return (sand: Sand) => {
    const { cells } = sand
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i]
      const above = cells[i - width]
      const below = cells[i + width]
      let color = cell
      if (!cell) {
        if ((i % width) % 10 === 5 && Math.floor(i / width) % 10 === 5)
          color = 17
        if (above && above < PEA) color = 24
      } else if (cell === WALL) {
        if (below !== WALL) color = 19
        else if (above !== WALL) color = 18
      } else if (cell === BOUNCE) {
        if (above !== BOUNCE) color = 18
        else if (
          below !== BOUNCE ||
          ((i % width) + Math.floor(i / width)) % 5 < 2
        )
          color = 23
      } else if (cell >= PEA && !above) {
        color = cell >= GRAIN ? 21 : cell >= WATER ? 20 : 22
      }
      pixel(i, color)
    }
    for (const { type, x, y, ingredient } of sand.devices) {
      if (type === 'Spout') {
        box(x - 4, y - 5, 9, 10, 24)
        box(x - 6, y - 3, 13, 6, 24)
        box(x - 5, y - 2, 11, 4, 19)
        box(x - 5, y - 2, 11, 1, 18)
        box(x - 3, y - 4, 7, 8, 25)
        box(x - 2, y - 3, 5, 6, ingredient + 2)
        box(x - 1, y - 2, 2, 1, 18)
      } else {
        box(x - 6, y - 4, 13, 9, 24)
        box(x - 4, y - 6, 9, 13, 24)
        box(x - 5, y - 3, 11, 7, 25)
        box(x - 3, y - 5, 7, 11, 25)
        for (let k = -2; k <= 2; k++) {
          const h = 4 - Math.abs(k)
          box(x + 2 * k, y - h, 1, h * 2 + 1, 24)
        }
      }
    }
    ctx.putImageData(frame, 0, 0)
  }
}
