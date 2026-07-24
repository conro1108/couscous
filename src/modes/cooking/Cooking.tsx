import { useEffect, useReducer, useRef } from 'react'
import ModeFrame from '../../shell/ModeFrame'
import { evaluate, initialState, IDEAL_TIME, type State } from './model'
import './cooking.css'

/** Nobody wants to sit through five real minutes. */
const TIME_SCALE = 20

type Action =
  | { t: 'ratio'; v: number }
  | { t: 'cover' }
  | { t: 'start' }
  | { t: 'tick'; dt: number }
  | { t: 'stir' }
  | { t: 'fluff' }
  | { t: 'reset' }

function reducer(s: State, a: Action): State {
  switch (a.t) {
    case 'ratio':
      return s.phase === 'setup' ? { ...s, ratio: a.v } : s
    case 'cover':
      return s.phase === 'done' ? s : { ...s, covered: !s.covered }
    case 'start':
      return { ...s, phase: 'steeping' }
    case 'tick':
      return s.phase === 'steeping'
        ? { ...s, elapsed: s.elapsed + a.dt * TIME_SCALE }
        : s
    case 'stir':
      return s.phase === 'steeping' ? { ...s, stirs: s.stirs + 1 } : s
    case 'fluff': {
      if (s.phase !== 'steeping') return s
      const done = { ...s, phase: 'done' as const }
      return { ...done, result: evaluate(done) }
    }
    case 'reset':
      return initialState()
  }
}

export default function Cooking() {
  const [s, dispatch] = useReducer(reducer, undefined, initialState)
  const raf = useRef(0)

  useEffect(() => {
    if (s.phase !== 'steeping') return
    let last = performance.now()
    const loop = (now: number) => {
      raf.current = requestAnimationFrame(loop)
      dispatch({ t: 'tick', dt: (now - last) / 1000 })
      last = now
    }
    raf.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf.current)
  }, [s.phase])

  const mins = Math.floor(s.elapsed / 60)
  const secs = Math.floor(s.elapsed % 60)
  const doneness = Math.min(s.elapsed / IDEAL_TIME, 1.35)

  return (
    <ModeFrame title="Make It Properly" accent="var(--cooking)">
      <div className="cook">
        <Pot state={s} doneness={doneness} />

        {s.phase === 'setup' && (
          <div className="cook-panel">
            <label className="field">
              <span className="field-label">
                water to grain
                <b>{s.ratio.toFixed(2)} : 1</b>
              </span>
              <input
                type="range"
                min={0.5}
                max={2.5}
                step={0.05}
                value={s.ratio}
                onChange={(e) =>
                  dispatch({ t: 'ratio', v: Number(e.target.value) })
                }
              />
              <span className="field-hint">
                too little and it stays hard, too much and it turns to paste
              </span>
            </label>

            <button
              className={`toggle ${s.covered ? 'on' : ''}`}
              onClick={() => dispatch({ t: 'cover' })}
            >
              {s.covered ? 'Lid on' : 'Lid off'}
            </button>

            <button className="primary" onClick={() => dispatch({ t: 'start' })}>
              Add water, kill the heat
            </button>
          </div>
        )}

        {s.phase === 'steeping' && (
          <div className="cook-panel">
            <div className="timer">
              {mins}:{String(secs).padStart(2, '0')}
            </div>
            <div className="timer-sub">
              {s.covered ? 'steeping, covered' : 'steam is escaping'}
            </div>

            <div className="cook-row">
              <button
                className={`toggle ${s.covered ? 'on' : ''}`}
                onClick={() => dispatch({ t: 'cover' })}
              >
                {s.covered ? 'Lid on' : 'Lid off'}
              </button>
              <button className="toggle" onClick={() => dispatch({ t: 'stir' })}>
                Stir
              </button>
            </div>

            <button className="primary" onClick={() => dispatch({ t: 'fluff' })}>
              Fluff with a fork
            </button>
          </div>
        )}

        {s.phase === 'done' && s.result && (
          <div className="cook-panel">
            <div className={`result ${s.result.grade}`}>
              <div className="result-title">{s.result.title}</div>
              <div className="meter">
                <span style={{ width: `${Math.round(s.result.score * 100)}%` }} />
              </div>
              <p className="result-note">{s.result.note}</p>
            </div>
            <button className="primary" onClick={() => dispatch({ t: 'reset' })}>
              Again
            </button>
          </div>
        )}
      </div>
    </ModeFrame>
  )
}

function Pot({ state, doneness }: { state: State; doneness: number }) {
  const swell = 1 + Math.min(doneness, 1) * 0.22
  return (
    <div className="pot-wrap">
      {state.phase === 'steeping' && state.covered === false && (
        <div className="steam">
          <span />
          <span />
          <span />
        </div>
      )}
      <div className={`pot ${state.covered ? 'covered' : ''}`}>
        <div className="pot-lid" />
        <div className="pot-body">
          <div
            className="pot-grain"
            style={{ transform: `scaleY(${swell})` }}
            data-wet={state.ratio > 1.7 ? 'true' : 'false'}
          />
        </div>
      </div>
    </div>
  )
}
