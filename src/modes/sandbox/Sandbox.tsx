import { useEffect, useRef, useState } from 'react'
import { Composite, Engine } from 'matter-js'
import ModeFrame from '../../shell/ModeFrame'
import {
  clearGrains,
  createGrainWorld,
  drainBelow,
  GRAIN_RADIUS,
  GRAIN_SHADES,
  grainCount,
  pour,
  resizeGrainWorld,
  setGravity,
  shake,
  type GrainWorld,
} from './world'
import { makeGrainSprites } from './sprites'
import { useTilt } from './useTilt'
import './sandbox.css'

/** Enough to bury the viewport at this grain size; the adaptive cap in the
 *  loop trims further on whatever device is actually running. */
const CAP_DESKTOP = 1300
const CAP_MOBILE = 600
const POUR_PER_SEC = 120
const FIXED_DT = 1000 / 60

const isTouch = matchMedia('(pointer: coarse)').matches

export default function Sandbox() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const worldRef = useRef<GrainWorld | null>(null)
  const [count, setCount] = useState(0)
  const tilt = useTilt()
  // Stable across renders, so toggling tilt never tears down the render loop.
  const tiltVec = tilt.vec

  // Pour target in CSS px relative to the canvas. Null when not pouring.
  const pourRef = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d', { alpha: false })!
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const sprites = makeGrainSprites(GRAIN_SHADES, GRAIN_RADIUS, dpr)

    const rect = canvas.getBoundingClientRect()
    let w = rect.width
    let h = rect.height
    const world = createGrainWorld(w, h)
    worldRef.current = world

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      w = r.width
      h = r.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      resizeGrainWorld(world, w, h)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    // Adaptive budget: if we can't hold frame time, stop letting the heap grow.
    let softCap = isTouch ? CAP_MOBILE : CAP_DESKTOP
    let slowFrames = 0

    let raf = 0
    let last = performance.now()
    let acc = 0
    let pourDebt = 0
    let uiTick = 0

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const elapsed = now - last
      last = now

      const n = grainCount(world)
      if (elapsed > 24 && n > 200) {
        if (++slowFrames > 30) {
          softCap = Math.max(250, Math.min(softCap, n) - 100)
          slowFrames = 0
        }
      } else if (slowFrames > 0) {
        slowFrames--
      }

      const g = tiltVec.current
      setGravity(world, g.x, g.y)

      // Fixed timestep: matter.js is explicitly documented as unstable under a
      // varying delta.
      acc = Math.min(acc + elapsed, 100)
      while (acc >= FIXED_DT) {
        const target = pourRef.current
        if (target && grainCount(world) < softCap) {
          pourDebt += POUR_PER_SEC * (FIXED_DT / 1000)
          const batch = Math.floor(pourDebt)
          if (batch > 0) {
            pourDebt -= batch
            pour(world, target.x, target.y, batch)
          }
        }
        Engine.update(world.engine, FIXED_DT)
        acc -= FIXED_DT
      }

      ctx.fillStyle = '#151210'
      ctx.fillRect(0, 0, w, h)

      const off = sprites.offset
      for (const body of Composite.allBodies(world.grains)) {
        const sprite = sprites.get(body.render.fillStyle!)
        ctx.drawImage(sprite, body.position.x - off, body.position.y - off)
      }

      if (++uiTick % 10 === 0) setCount(grainCount(world))
    }
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      Engine.clear(world.engine)
      worldRef.current = null
    }
  }, [tiltVec])

  const toLocal = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  return (
    <ModeFrame
      title="The Pile"
      accent="var(--sandbox)"
      actions={<span className="grain-count">{count.toLocaleString()}</span>}
    >
      <div className="sandbox-stage">
        <canvas
          ref={canvasRef}
          className="sandbox-canvas"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            pourRef.current = toLocal(e)
          }}
          onPointerMove={(e) => {
            if (pourRef.current) pourRef.current = toLocal(e)
          }}
          onPointerUp={() => (pourRef.current = null)}
          onPointerCancel={() => (pourRef.current = null)}
        />
        {count === 0 && (
          <div className="sandbox-hint">
            <span>touch and drag to pour</span>
          </div>
        )}
      </div>

      <div className="sandbox-bar">
        <button
          onClick={() => worldRef.current && shake(worldRef.current, 9)}
        >
          Shake
        </button>
        <button
          onClick={() => {
            const w = worldRef.current
            if (w) drainBelow(w, w.height * 0.55)
          }}
        >
          Dump
        </button>
        <button onClick={() => worldRef.current && clearGrains(worldRef.current)}>
          Clear
        </button>
        {tilt.supported && (
          <button
            className={tilt.enabled ? 'on' : ''}
            onClick={() => tilt.toggle()}
          >
            Tilt
          </button>
        )}
      </div>
    </ModeFrame>
  )
}
