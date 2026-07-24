import { useCallback, useEffect, useRef, useState } from 'react'
import ModeFrame from '../../shell/ModeFrame'
import {
  applyOffline,
  buy,
  costOf,
  emptySave,
  fmt,
  migrate,
  pendingPrestige,
  perTap,
  prestige,
  ratePerSecond,
  SAVE_KEY,
  UPGRADES,
  type Save,
} from './economy'
import './idle.css'

function load(): { save: Save; offline: number } {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return { save: emptySave(), offline: 0 }
    const { save, earned } = applyOffline(migrate(JSON.parse(raw)), Date.now())
    return { save, offline: earned }
  } catch {
    return { save: emptySave(), offline: 0 }
  }
}

type Pop = { id: number; x: number; y: number; text: string }

export default function Idle() {
  const [{ save: initial, offline }] = useState(load)
  const [save, setSave] = useState<Save>(initial)
  const [pops, setPops] = useState<Pop[]>([])
  const [showOffline, setShowOffline] = useState(offline > 1)

  // The loop mutates through a ref so it never needs to re-subscribe.
  const saveRef = useRef(save)
  saveRef.current = save

  // Accrue passive income.
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = (now - last) / 1000
      last = now
      const s = saveRef.current
      const gain = ratePerSecond(s) * dt
      if (gain > 0) setSave({ ...s, grains: s.grains + gain })
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Persist periodically and on the way out.
  useEffect(() => {
    const write = () => {
      try {
        localStorage.setItem(
          SAVE_KEY,
          JSON.stringify({ ...saveRef.current, lastSeen: Date.now() }),
        )
      } catch {
        /* private mode / quota — not worth interrupting play over */
      }
    }
    const t = setInterval(write, 5000)
    window.addEventListener('pagehide', write)
    return () => {
      clearInterval(t)
      window.removeEventListener('pagehide', write)
      write()
    }
  }, [])

  const tap = useCallback((e: React.PointerEvent) => {
    const s = saveRef.current
    const gain = perTap(s)
    setSave({ ...s, grains: s.grains + gain })

    const r = e.currentTarget.getBoundingClientRect()
    const pop: Pop = {
      id: Date.now() + Math.random(),
      x: e.clientX - r.left,
      y: e.clientY - r.top,
      text: `+${fmt(gain)}`,
    }
    setPops((p) => [...p.slice(-12), pop])
    setTimeout(() => setPops((p) => p.filter((q) => q.id !== pop.id)), 750)
    navigator.vibrate?.(8)
  }, [])

  const rate = ratePerSecond(save)
  const pending = pendingPrestige(save)

  return (
    <ModeFrame
      title="Couscous Inc."
      accent="var(--idle)"
      actions={
        save.goldenGrains > 0 ? (
          <span className="golden">★ {save.goldenGrains}</span>
        ) : null
      }
    >
      <div className="idle">
        <div className="idle-head">
          <div className="total">{fmt(save.grains)}</div>
          <div className="rate">{fmt(rate)} / sec</div>
        </div>

        <div className="tap-zone" onPointerDown={tap}>
          <div className="grain-blob" aria-hidden>
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="tap-label">tap</div>
          {pops.map((p) => (
            <span key={p.id} className="pop" style={{ left: p.x, top: p.y }}>
              {p.text}
            </span>
          ))}
        </div>

        <div className="shop">
          {UPGRADES.map((u) => {
            const level = save.levels[u.id]
            const cost = costOf(u, level)
            const locked = save.grains < cost
            return (
              <button
                key={u.id}
                className={`shop-row ${locked ? 'locked' : ''}`}
                disabled={locked}
                onClick={() => setSave((s) => buy(s, u.id))}
              >
                <span className="shop-main">
                  <span className="shop-name">
                    {u.name}
                    {level > 0 && <b>×{level}</b>}
                  </span>
                  <span className="shop-blurb">{u.blurb}</span>
                </span>
                <span className="shop-cost">{fmt(cost)}</span>
              </button>
            )
          })}

          {pending > 0 && (
            <button
              className="prestige"
              onClick={() => {
                if (confirm(`Start over for ${pending} golden grains?`)) {
                  setSave((s) => prestige(s))
                }
              }}
            >
              Ascend for ★ {pending}
            </button>
          )}
        </div>
      </div>

      {showOffline && (
        <div className="offline-toast" onClick={() => setShowOffline(false)}>
          While you were gone: <b>{fmt(offline)}</b> grains
        </div>
      )}
    </ModeFrame>
  )
}
