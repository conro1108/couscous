import { useCallback, useEffect, useRef, useState } from 'react'
import ModeFrame from '../../shell/ModeFrame'
import {
  advance,
  DISHES,
  dish,
  evaluate,
  FLUFF_SECONDS,
  initialState,
  MAX_WATER,
  POUR_RATE,
  record,
  SAVE_KEY,
  unlocked,
  type DishId,
  type Progress,
  type State,
} from './model'
import {
  assignClumps,
  bakeSwell,
  comb,
  createField,
  fluffMetrics,
  remapField,
  step,
  type Field,
} from './pot'
import { draw, layout, makeSprites, type Layout, type Look } from './render'
import './cooking.css'

/** Nobody wants to sit through five real minutes. */
const TIME_SCALE = 20

function loadProgress(): Progress {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY) ?? '{}') as Progress
  } catch {
    return {}
  }
}

export default function Cooking() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [progress, setProgress] = useState<Progress>(loadProgress)

  // The simulation lives in refs and runs at frame rate; React only sees a
  // throttled mirror of it, so the gauges update without re-rendering the tree
  // sixty times a second.
  const stateRef = useRef<State>(initialState('plain'))
  const fieldRef = useRef<Field | null>(null)
  const layoutRef = useRef<Layout | null>(null)
  const pouringRef = useRef(false)
  const forkRef = useRef<{ x: number; y: number } | null>(null)
  const lidRef = useRef(0)
  const [ui, setUi] = useState<State>(stateRef.current)
  const [pouring, setPouring] = useState(false)

  const sync = useCallback(() => setUi({ ...stateRef.current }), [])

  const reset = useCallback(
    (dishId: DishId) => {
      stateRef.current = initialState(dishId)
      lidRef.current = 0
      forkRef.current = null
      pouringRef.current = false
      const L = layoutRef.current
      if (L) fieldRef.current = createField(L.bed, L.radius, 3)
      sync()
    },
    [sync],
  )

  // The loop needs to be able to serve when the batch goes cold, but `serve`
  // closes over this render's state; a ref keeps the loop on the current one.
  const serveRef = useRef<() => void>(() => {})

  // Canvas, sprites and the render loop. Re-runs when the dish changes, since
  // grain size and colour are baked into the sprite cache.
  const dishId = ui.dishId
  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const d = dish(dishId)

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      if (r.width < 1 || r.height < 1) return
      canvas.width = Math.round(r.width * dpr)
      canvas.height = Math.round(r.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const L = layout(r.width, r.height, d.grainScale)
      const old = fieldRef.current
      layoutRef.current = L
      // The bed's positions are absolute, so a resize invalidates them — but
      // the batch has to survive it, so move the grains rather than replace.
      if (!old) fieldRef.current = createField(L.bed, L.radius, 3)
      else if (!sameBed(old.bed, L.bed)) remapField(old, L.bed, L.radius)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    // Grain size comes from the layout, so the sprites are built once it exists.
    const sprites = makeSprites(layoutRef.current!.radius, d.tint, dpr)

    let raf = 0
    let last = performance.now()
    let sinceSync = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min((now - last) / 1000, 1 / 20)
      last = now
      // ResizeObserver misses the first flex settle on some layouts, and the
      // bed is positioned absolutely, so check the box we were actually given.
      if (
        Math.abs(canvas.clientWidth - layoutRef.current!.w) > 0.5 ||
        Math.abs(canvas.clientHeight - layoutRef.current!.h) > 0.5
      )
        resize()
      const s = stateRef.current
      const L = layoutRef.current!
      const field = fieldRef.current!

      if (pouringRef.current && (s.phase === 'pour' || s.phase === 'pour2')) {
        s.water = Math.min(MAX_WATER, s.water + POUR_RATE * dt)
      }
      // Steeping runs on pot time; pouring and fluffing run on wall time.
      stateRef.current = advance(s, (s.phase === 'steep' || s.phase === 'steep2') ? dt * TIME_SCALE : dt)
      lidRef.current += ((stateRef.current.covered ? 1 : 0) - lidRef.current) * Math.min(1, dt * 7)
      step(field, dt)

      if ((stateRef.current.phase === 'fluff' || stateRef.current.phase === 'fluff2') && stateRef.current.fluffLeft <= 0) {
        serveRef.current()
      }

      draw(
        ctx,
        L,
        field,
        look(stateRef.current, {
          lid: lidRef.current,
          t: now / 1000,
          pouring: pouringRef.current,
          fork: forkRef.current,
        }),
        sprites,
      )

      sinceSync += dt
      if (sinceSync > 0.08) {
        sinceSync = 0
        sync()
      }
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dishId])

  /* Actions --------------------------------------------------------------- */

  const lidOn = () => {
    const s = stateRef.current
    if (s.phase === 'pour') {
      stateRef.current = { ...s, phase: s.dishId === 'saffron' ? 'bloom' : 'steep', covered: s.dishId !== 'saffron' }
      navigator.vibrate?.(12)
      sync()
    } else if (s.phase === 'bloom') {
      stateRef.current = { ...s, phase: 'steep', covered: true }
      navigator.vibrate?.(12)
      sync()
    } else if (s.phase === 'pour2') {
      stateRef.current = { ...s, phase: 'steep2', covered: true }
      navigator.vibrate?.(12)
      sync()
    }
  }

  const toggleLid = () => {
    const s = stateRef.current
    if (s.phase !== 'steep' && s.phase !== 'steep2') return
    stateRef.current = { ...s, covered: !s.covered }
    sync()
  }

  const startFluff = () => {
    const s = stateRef.current
    if (s.phase !== 'steep' && s.phase !== 'steep2') return
    const field = fieldRef.current!
    const d = dish(s.dishId)
    bakeSwell(field, swellOf(s))
    assignClumps(field, d.clumpiness * (0.5 + 0.5 * s.hydration), s.mush, 11)
    stateRef.current = { ...s, phase: s.phase === 'steep2' ? 'fluff2' : 'fluff', covered: false }
    navigator.vibrate?.(16)
    sync()
  }

  const serve = () => {
    const s = stateRef.current
    if (s.phase !== 'fluff' && s.phase !== 'fluff2') return
    
    if (s.dishId === 'coarse' && s.phase === 'fluff') {
      stateRef.current = { ...s, phase: 'pour2', fluffLeft: FLUFF_SECONDS, secondRound: true }
      sync()
      return
    }

    const { separated, overworked } = fluffMetrics(fieldRef.current!)
    const result = evaluate(s, separated, overworked)
    stateRef.current = { ...s, phase: 'done', result }
    forkRef.current = null
    setProgress((p) => {
      const next = record(p, s.dishId, result.stars)
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(next))
      } catch {
        /* private mode — the stars are a nicety */
      }
      return next
    })
    navigator.vibrate?.([12, 40, 18])
    sync()
  }
  serveRef.current = serve

  /* Pointer --------------------------------------------------------------- */

  const toLayout = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (stateRef.current.phase !== 'fluff' && stateRef.current.phase !== 'fluff2') return
    e.currentTarget.setPointerCapture(e.pointerId)
    forkRef.current = toLayout(e)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    if (stateRef.current.phase !== 'fluff' || !forkRef.current) return
    const to = toLayout(e)
    comb(fieldRef.current!, forkRef.current, to)
    forkRef.current = to
  }

  const onPointerUp = () => {
    forkRef.current = null
  }

  /* Render ---------------------------------------------------------------- */

  const d = dish(ui.dishId)
  const waterFrac = ui.water / MAX_WATER
  const waterState =
    ui.water > d.ratio + d.tolerance * 0.55
      ? 'over'
      : Math.abs(ui.water - d.ratio) < d.tolerance * 0.3
        ? 'good'
        : ''

  return (
    <ModeFrame
      title="Make It Properly"
      accent="var(--cooking)"
      actions={<Stars n={progress[ui.dishId] ?? 0} />}
    >
      <div className="cook">
        {ui.phase === 'butter' && (
            <>
              <p className="cook-hint">Rub the butter in until every grain is coated.</p>
              <Gauge label="butter" value={ui.butterLevel} text="" />
              <button
                className="btn btn-primary"
                onPointerDown={() => {
                   let b = stateRef.current.butterLevel + 0.1
                   if (b >= 1) {
                     stateRef.current = { ...stateRef.current, butterLevel: 1, phase: 'pour' }
                   } else {
                     stateRef.current = { ...stateRef.current, butterLevel: b }
                   }
                   sync()
                }}
              >
                Rub Butter
              </button>
            </>
          )}
          {ui.phase === 'bloom' && (
            <>
              <p className="cook-hint">Wait for the saffron to bloom and colour the water.</p>
              <Gauge label="bloom" value={ui.bloomLevel} text="" />
              <button
                className="btn btn-primary btn-hold"
                onPointerDown={() => {
                  let b = stateRef.current.bloomLevel + 0.1
                  if (b >= 1) {
                    stateRef.current = { ...stateRef.current, bloomLevel: 1 }
                  } else {
                    stateRef.current = { ...stateRef.current, bloomLevel: b }
                  }
                  sync()
                }}
              >
                Stir / Bloom
              </button>
              <button className="btn" disabled={ui.bloomLevel < 0.9} onClick={lidOn}>
                Lid on, heat off
              </button>
            </>
          )}
          {(ui.phase === 'pour' || ui.phase === 'pour2') && (
          <div className="chip-row">
            {DISHES.map((x) => {
              const open = unlocked(progress, x.id)
              return (
                <button
                  key={x.id}
                  className={`chip ${x.id === ui.dishId ? 'on' : ''}`}
                  disabled={!open || ui.water > 0}
                  onClick={() => reset(x.id)}
                >
                  <span>{x.name}</span>
                  {open ? (
                    <Stars n={progress[x.id] ?? 0} />
                  ) : (
                    <span className="chip-locked">locked</span>
                  )}
                </button>
              )
            })}
          </div>
        )}

        <canvas
          ref={canvasRef}
          className={`cook-canvas ${ui.phase === 'fluff' || ui.phase === 'fluff2' ? 'combing' : ''}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />

        <div className="cook-panel">
          {ui.phase === 'pour' && (
            <>
              <p className="cook-hint">{d.hint}</p>
              <Gauge
                label="water"
                value={waterFrac}
                text=""
                tone={waterState}
              />
              <button
                className={`btn btn-primary btn-hold ${pouring ? 'holding' : ''}`}
                style={{ ['--fill' as string]: waterFrac }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  pouringRef.current = true
                  setPouring(true)
                }}
                onPointerUp={() => {
                  pouringRef.current = false
                  setPouring(false)
                }}
                onPointerCancel={() => {
                  pouringRef.current = false
                  setPouring(false)
                }}
              >
                Hold to pour
              </button>
              <button className="btn" disabled={ui.water <= 0.05} onClick={lidOn}>
                Lid on, heat off
              </button>
            </>
          )}

          {(ui.phase === 'steep' || ui.phase === 'steep2') && (
            <>
              <Gauge
                label="hydration"
                value={ui.hydration}
                text=""
                tone={ui.hydration > 0.92 ? 'good' : ''}
              />
              <Gauge
                label={ui.mush > 0.02 ? 'going gluey' : 'steam'}
                value={ui.mush > 0.02 ? ui.mush : ui.steam}
                text=""
                tone={ui.mush > 0.02 ? 'over' : ''}
              />
              <div className="cook-row">
                <button className={`btn ${ui.covered ? '' : 'on'}`} onClick={toggleLid}>
                  {ui.covered ? 'Peek' : 'Lid back on'}
                </button>
                <button className="btn btn-primary" onClick={startFluff}>
                  Fluff it
                </button>
              </div>
            </>
          )}

          {(ui.phase === 'fluff' || ui.phase === 'fluff2') && (
            <>
              <p className="cook-hint big">Comb the fork through it. Break up every lump.</p>
              <Gauge
                label="cooling"
                value={ui.fluffLeft / FLUFF_SECONDS}
                text=""
                tone={ui.fluffLeft < 4 ? 'over' : ''}
              />
              <button className="btn btn-primary" onClick={serve}>
                Serve it
              </button>
            </>
          )}

          {ui.phase === 'done' && ui.result && (
            <div className="card result">
              <div className="result-head">
                <span className="result-title">{ui.result.title}</span>
                <Stars n={ui.result.stars} big />
              </div>
              <p className="result-note">{ui.result.note}</p>
              <div className="parts">
                {ui.result.parts.map((p) => (
                  <div className="part" key={p.label}>
                    <span className="part-label">{p.label}</span>
                    <span className="part-track">
                      <span className="part-fill" style={{ width: `${p.value * 100}%` }} />
                    </span>
                    <span className="part-note">{p.note}</span>
                  </div>
                ))}
              </div>
              <button className="btn btn-primary again" onClick={() => reset(ui.dishId)}>
                Again
              </button>
              {nextDish(progress, ui.dishId) && (
                <button className="btn" onClick={() => reset(nextDish(progress, ui.dishId)!)}>
                  Try {dish(nextDish(progress, ui.dishId)!).name.toLowerCase()}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </ModeFrame>
  )
}

function sameBed(a: Field['bed'], b: Field['bed']) {
  return a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h
}

/** The next dish along, if it is unlocked and not the one just cooked. */
function nextDish(progress: Progress, current: DishId): DishId | null {
  const i = DISHES.findIndex((x) => x.id === current)
  const next = DISHES[i + 1]
  return next && unlocked(progress, next.id) ? next.id : null
}

type Frame = {
  lid: number
  t: number
  pouring: boolean
  fork: { x: number; y: number } | null
}

/** Bed lift from hydration — 1 once `bakeSwell` has folded it into the field. */
function swellOf(s: State) {
  return s.phase === 'fluff' || s.phase === 'done' ? 1 : 1 + s.hydration * 0.42
}

function look(s: State, f: Frame): Look {
  const d = dish(s.dishId)
  const free = Math.max(0, s.water - s.hydration * d.ratio)
  return {
    hydration: s.hydration,
    mush: s.mush,
    steam: s.steam,
    water: s.water,
    waterLevel: Math.min(1, free * 0.36),
    tint: d.tint,
    covered: s.covered,
    lid: f.lid,
    swell: swellOf(s),
    phase: s.phase === 'pour2' ? 'pour' : s.phase === 'steep2' ? 'steep' : s.phase === 'fluff2' ? 'fluff' : s.phase as Look['phase'],
    pouring: f.pouring && (s.phase === 'pour' || s.phase === 'pour2'),
    fork: f.fork,
    t: f.t,
  }
}

function Gauge({
  label,
  value,
  text,
  zone,
  tone = '',
}: {
  label: string
  value: number
  text: string
  zone?: { from: number; to: number }
  tone?: string
}) {
  return (
    <div className={`gauge ${tone}`}>
      <span>{label}</span>
      <span className="gauge-val">{text}</span>
      <span className="gauge-track">
        <span className="gauge-fill" style={{ width: `${Math.min(1, value) * 100}%` }} />
        {zone && (
          <span
            className="gauge-zone"
            style={{
              left: `${zone.from * 100}%`,
              width: `${(zone.to - zone.from) * 100}%`,
            }}
          />
        )}
      </span>
    </div>
  )
}

function Stars({ n, big = false }: { n: number; big?: boolean }) {
  return (
    <span className={`stars ${big ? 'big' : ''}`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= n ? '' : 'off'}>
          ★
        </span>
      ))}
    </span>
  )
}
