/**
 * Generates the app icons from a 32x32 pixel-art grid.
 *
 * Writes the SVG sources to public/ and, if Chrome is available, rasterizes the
 * PNGs too. Run by hand when the icon changes — not part of the build:
 *   node scripts/gen-icon.mjs
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const N = 32
const BG = '#5b3a22'
const P = {
  o: '#2a1c12', // outline
  g: '#e5c07b', // grain
  h: '#f6e3b8', // grain highlight
  l: '#c19a55', // grain shadow
  d: '#9a7538', // grain deep shadow
  w: '#f4ece0', // bowl
  W: '#cfc2ae', // bowl shadow
  V: '#b0a390', // bowl deep shadow
}

const grid = Array.from({ length: N }, () => Array(N).fill(null))
const ell = (cx, cy, rx, ry) => (x, y) =>
  ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1
const fill = (pred, c) => {
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) if (pred(x, y)) grid[y][x] = c
}
const rect = (x0, y0, x1, y1, c) => {
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) if (grid[y]?.[x] !== undefined) grid[y][x] = c
}

// --- heaped couscous: 2x2 pearls in three tones, lit from the top left ---
const mound = (x, y) => ell(16, 17, 9, 8)(x, y) && y < 17
const TONES = ['g', 'g', 'h', 'g', 'l', 'g', 'h', 'l']
for (let by = 0; by < N; by += 2)
  for (let bx = 0; bx < N; bx += 2) {
    // hash the block position so neighbouring pearls rarely share a tone
    const n = Math.sin(bx * 12.9898 + by * 78.233) * 43758.5453
    const tone = TONES[Math.floor((n - Math.floor(n)) * TONES.length)]
    for (let y = by; y < by + 2; y++)
      for (let x = bx; x < bx + 2; x++) if (mound(x, y)) grid[y][x] = tone
  }
fill((x, y) => mound(x, y) && x + y > 36, 'l')
fill((x, y) => mound(x, y) && x + y > 42, 'd')

// --- bowl: rim lip over a deep half-ellipse ---
const cup = (x, y) => ell(16, 17, 12, 11)(x, y) && y >= 19
fill(cup, 'w')
fill((x, y) => cup(x, y) && x + y > 44, 'W')
fill((x, y) => cup(x, y) && x + y > 52, 'V')
rect(4, 17, 27, 18, 'w')
rect(22, 17, 27, 18, 'W')
rect(5, 17, 15, 17, 'h')
rect(7, 19, 23, 19, 'W')

// --- outline every exposed edge in one dark brown ---
const art = grid.map((r) => r.slice())
for (let y = 0; y < N; y++)
  for (let x = 0; x < N; x++) {
    if (grid[y][x]) continue
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(
      ([dx, dy]) => grid[y + dy]?.[x + dx]
    )
    if (edge) art[y][x] = 'o'
  }

/** @param {{ scale?: number, rx?: number }} opts */
function svg({ scale = 1, rx = 0 } = {}) {
  const px = 512 / N
  let body = ''
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const c = art[y][x]
      if (c)
        body += `<rect x="${x * px}" y="${y * px}" width="${px}" height="${px}" fill="${P[c]}"/>`
    }
  const inset = (512 * (1 - scale)) / 2
  const g =
    scale === 1
      ? body
      : `<g transform="translate(${inset} ${inset}) scale(${scale})">${body}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" shape-rendering="crispEdges"><rect width="512" height="512"${rx ? ` rx="${rx}"` : ''} fill="${BG}"/>${g}</svg>`
}

const pub = new URL('../public/', import.meta.url).pathname
writeFileSync(join(pub, 'favicon.svg'), svg({ rx: 112 }))
writeFileSync(join(pub, 'icon.svg'), svg())
// Maskable icons get cropped to a circle, so pull the art inside the safe area.
const maskable = svg({ scale: 0.72 })

const CHROME =
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const targets = [
  ['pwa-512.png', 512, svg()],
  ['pwa-192.png', 192, svg()],
  ['apple-touch-icon.png', 180, svg()],
  ['pwa-512-maskable.png', 512, maskable],
]
const tmp = mkdtempSync(join(tmpdir(), 'couscous-icon-'))
for (const [name, size, source] of targets) {
  const src = join(tmp, `${name}.svg`)
  writeFileSync(src, source.replace(/width="512" height="512"/, `width="${size}" height="${size}"`))
  execFileSync(CHROME, [
    '--headless',
    '--disable-gpu',
    `--screenshot=${join(pub, name)}`,
    `--window-size=${size},${size}`,
    src,
  ], { stdio: 'ignore' })
  console.log(`wrote public/${name}`)
}
