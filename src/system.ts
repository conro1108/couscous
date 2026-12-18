export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Plays normally without persistence in restricted browsers.
  }
}

let audio: AudioContext | undefined
export let sound = read('couscous.sound', true)
export function toggleSound() {
  sound = !sound
  save('couscous.sound', sound)
  if (sound) play('choose')
}

const jingles = {
  tap: [530, 740],
  move: [440],
  choose: [523, 659, 784],
  back: [523, 392],
  buy: [784, 988, 1318],
  win: [523, 659, 784, 1047, 1318],
  miss: [294, 220, 147],
  shake: [262, 330, 262, 330],
}

export function play(cue: keyof typeof jingles, pitch = 1) {
  if (!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  const ctx = audio
  if (ctx.state === 'suspended') void ctx.resume()
  jingles[cue].forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const at = ctx.currentTime + i * (cue === 'tap' ? 0.035 : 0.075)
    osc.type = 'square'
    osc.frequency.value = freq * pitch
    gain.gain.setValueAtTime(0.035, at)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.17)
  })
}
