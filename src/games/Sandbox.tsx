import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from 'react'
import { play } from '../system'
import { Sand, tools, radiusFor, type Tool, type Point } from './sand'
import { starter, scenes, type Scene } from './scenes'
import { renderer } from './drawSand'
import { SandIcon, SymbolIcon } from './SandIcon'
import { down, manualGravity } from './gravity'
import { useTilt } from './useTilt'
import './sandbox.css'

const hints: Record<Tool, string> = {
  Pour: 'Hold to pour couscous',
  Water: 'Pour water over the grains',
  Peas: 'Peas float in water',
  Stir: 'Drag through a pile to fling it',
  Blast: 'Tap a pile to send it flying',
  Wall: 'Draw a ramp or a bowl',
  Bounce: 'Draw a trampoline',
  Spout: 'Tap to place. Tap again to cycle.',
  Drain: 'Tap to place a drain',
  Erase: 'Rub out walls, taps and grains',
}

function GravityControl({ gravity }: { gravity: RefObject<Point> }) {
  const [direction, setDirection] = useState(down)
  const drag = useRef<Point | null>(null)
  const moved = useRef(false)
  function apply(value: Point) {
    gravity.current = value
    setDirection(value)
  }
  const tilt = useTilt(apply)
  const enabled = tilt.status !== 'off'
  const flat = !direction.x && !direction.y
  function manual(value: Point) {
    tilt.stop()
    apply(value)
  }
  return (
    <>
      <button
        className={'key tilt ' + (enabled ? 'active' : '')}
        aria-pressed={enabled}
        aria-label="Tilt"
        onClick={() => {
          play('move')
          if (enabled) manual(down)
          else void tilt.start()
        }}
      >
        <SymbolIcon name="tilt" />
        {tilt.status === 'starting' ? '...' : 'Tilt'}
      </button>
      <button
        className="key flip"
        aria-label="Flip"
        title="Tap to flip gravity or drag the arrow to aim"
        onPointerDown={(e) => {
          if (!e.isPrimary) return
          moved.current = false
          drag.current = { x: e.clientX, y: e.clientY }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (!e.isPrimary || !drag.current) return
          const x = e.clientX - drag.current.x,
            y = e.clientY - drag.current.y
          if (Math.hypot(x, y) < 6) return
          moved.current = true
          manual(manualGravity(x, y))
        }}
        onLostPointerCapture={() => {
          drag.current = null
        }}
        onClick={(e) => {
          if (moved.current && e.detail) return
          manual(flat ? down : { x: -direction.x, y: -direction.y })
          play('tap')
        }}
      >
        Flip
        <span
          className="compass"
          style={{
            transform: `rotate(${Math.atan2(-direction.x, direction.y)}rad)`,
            opacity: flat ? 0.35 : 1,
          }}
        >
          <SymbolIcon name="flip" />
        </span>
      </button>
      {tilt.notice && (
        <span className="sensor-note" role="status">
          {tilt.notice}
        </span>
      )}
    </>
  )
}

type Board = { sand: Sand; scene: Scene }
type Stroke = Point & { tool: Tool; size: number; id: number }

export default function Sandbox() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [{ sand, scene }, setBoard] = useState<Board>(() => ({
    sand: matchMedia('(orientation: portrait)').matches
      ? starter('Big bowl', 168, 168)
      : starter(),
    scene: scenes[0],
  }))
  const { width, height } = sand
  const gravity = useRef(down)
  const history = useRef<Board[]>([])
  const [canUndo, setCanUndo] = useState(false)
  const [tool, setTool] = useState<Tool>('Pour')
  const [size, setSize] = useState(1)
  const [paused, setPaused] = useState(false)
  const [slow, setSlow] = useState(false)
  const [count, setCount] = useState(sand.grains)
  const [cursor, setCursor] = useState<Point | null>(null)
  const pointer = useRef<Stroke | null>(null)
  const dirty = useRef(true)

  function checkpoint() {
    history.current.push({ sand: sand.copy(), scene })
    if (history.current.length > 16) history.current.shift()
    setCanUndo(true)
  }
  function replace(board: Board) {
    pointer.current = null
    dirty.current = true
    setBoard(board)
    setCount(board.sand.grains)
  }
  function switchScene(offset: number) {
    checkpoint()
    const next =
      scenes[(scenes.indexOf(scene) + scenes.length + offset) % scenes.length]
    replace({ sand: starter(next, width, height), scene: next })
    play('choose')
  }
  function undo() {
    const prev = history.current.pop()
    if (!prev) return
    replace(prev)
    setCanUndo(history.current.length > 0)
    play('back')
  }

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    const draw = renderer(ctx, width, height)
    let last = performance.now(),
      carry = 0,
      id = 0
    const cancel = () => {
      pointer.current = null
      setCursor(null)
    }
    window.addEventListener('blur', cancel)
    function loop(now: number) {
      const dt = Math.min(50, now - last)
      last = now
      const { x, y } = gravity.current
      const strength = Math.hypot(x, y)
      sand.tilt(x / (strength || 1), y / (strength || 1))
      if (!paused) {
        carry += dt * 0.12 * (strength || 1) * (slow ? 0.25 : 1)
        while (carry >= 1) {
          const p = pointer.current
          if (
            p &&
            (p.tool === 'Pour' ||
              p.tool === 'Peas' ||
              p.tool === 'Water' ||
              p.tool === 'Stir')
          ) {
            sand.dab(p.x, p.y, p.tool, p.size)
          }
          if (sand.awake) {
            sand.step()
            dirty.current = true
          }
          carry--
        }
      }
      if (dirty.current) {
        draw(sand)
        setCount(sand.grains)
        dirty.current = false
      }
      id = requestAnimationFrame(loop)
    }
    dirty.current = true
    id = requestAnimationFrame(loop)
    return () => {
      window.removeEventListener('blur', cancel)
      cancelAnimationFrame(id)
    }
  }, [sand, width, height, paused, slow])

  function point(e: PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left) * width) / rect.width)
    const y = Math.floor(((e.clientY - rect.top) * height) / rect.height)
    return {
      x: Math.max(0, Math.min(width - 1, x)),
      y: Math.max(0, Math.min(height - 1, y)),
    }
  }
  function start(at: Point, id: number, brush: Tool) {
    checkpoint()
    pointer.current = { ...at, tool: brush, size, id }
    sand.dab(at.x, at.y, brush, size)
    dirty.current = true
    play(brush === 'Blast' ? 'shake' : 'tap', brush === 'Blast' ? 0.6 : 1)
    setCursor(at)
  }
  function move(at: Point, id: number) {
    const p = pointer.current
    if (p && p.id === id && (p.x !== at.x || p.y !== at.y)) {
      if (p.tool !== 'Spout' && p.tool !== 'Drain') {
        sand.line(p.x, p.y, at.x, at.y, p.tool, p.size)
        dirty.current = true
      }
      Object.assign(p, at)
    }
    setCursor(at)
  }
  function end(id: number) {
    if (pointer.current?.id === id) pointer.current = null
  }
  const diameter = 2 * radiusFor(pointer.current?.tool ?? tool, size) + 1
  return (
    <section className={'panel sand' + (width === height ? ' square' : '')}>
      <div className="sand-head">
        <div className="scene-picker">
          <button aria-label="Previous scene" onClick={() => switchScene(-1)}>
            <span className="arrow" />
          </button>
          <button
            aria-label={'Restart ' + scene}
            title="Restart scene"
            onClick={() => switchScene(0)}
          >
            {scene}
            <SymbolIcon name="reset" />
          </button>
          <button aria-label="Next scene" onClick={() => switchScene(1)}>
            <span className="arrow" />
          </button>
        </div>
        <GravityControl gravity={gravity} />
      </div>
      <div className="tank">
        <canvas
          ref={canvas}
          width={width}
          height={height}
          aria-label="Couscous playground"
          tabIndex={0}
          aria-description="Move with arrow keys. Hold Space to use a tool. Press Z to undo."
          onFocus={(e) => {
            if (e.currentTarget.matches(':focus-visible'))
              setCursor({ x: width / 2, y: 12 })
          }}
          onBlur={() => {
            end(-1)
            setCursor(null)
          }}
          onKeyDown={(e) => {
            const at = cursor ?? { x: width / 2, y: 12 }
            if (e.key === 'ArrowRight')
              move({ ...at, x: Math.min(width - 1, at.x + 3) }, -1)
            else if (e.key === 'ArrowLeft')
              move({ ...at, x: Math.max(0, at.x - 3) }, -1)
            else if (e.key === 'ArrowDown')
              move({ ...at, y: Math.min(height - 1, at.y + 3) }, -1)
            else if (e.key === 'ArrowUp')
              move({ ...at, y: Math.max(0, at.y - 3) }, -1)
            else if (e.key === ' ') {
              if (!e.repeat && !pointer.current) start(at, -1, tool)
            } else if (e.key === 'z') undo()
            else return
            e.preventDefault()
          }}
          onKeyUp={(e) => {
            if (e.key === ' ') end(-1)
          }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            if (!e.isPrimary || pointer.current) return
            e.currentTarget.setPointerCapture(e.pointerId)
            start(point(e), e.pointerId, e.button === 2 ? 'Erase' : tool)
          }}
          onPointerMove={(e) => {
            if (e.isPrimary) move(point(e), e.pointerId)
          }}
          onPointerUp={(e) => end(e.pointerId)}
          onPointerCancel={(e) => end(e.pointerId)}
          onPointerLeave={() => setCursor(null)}
          onLostPointerCapture={(e) => {
            end(e.pointerId)
            setCursor(null)
          }}
        />
        {cursor && (
          <span
            className="brush-preview"
            style={{
              width: (diameter / width) * 100 + '%',
              height: (diameter / height) * 100 + '%',
              left: ((cursor.x + 0.5) / width) * 100 + '%',
              top: ((cursor.y + 0.5) / height) * 100 + '%',
            }}
          />
        )}
      </div>
      <div className="sand-info">
        <span>{hints[tool]}</span>
        <output aria-live="off">{count.toLocaleString()} grains</output>
      </div>
      <div className="sizes" role="group" aria-label="Brush size">
        Size
        {['Small', 'Medium', 'Large'].map((label, i) => (
          <button
            key={label}
            className={size === i ? 'chosen' : ''}
            aria-label={label + ' brush'}
            aria-pressed={size === i}
            onClick={() => {
              setSize(i)
              play('move', 0.9 + 0.2 * i)
            }}
          >
            <span style={{ width: 7 + 6 * i }} />
          </button>
        ))}
      </div>
      <div className="sand-tools" role="group" aria-label="Tools">
        {tools.map((t) => (
          <button
            className={'key' + (t === tool ? ' gold' : '')}
            key={t}
            aria-pressed={t === tool}
            onClick={() => {
              setTool(t)
              play('move')
            }}
          >
            <SandIcon tool={t} />
            {t}
          </button>
        ))}
      </div>
      <div className="sand-actions">
        <button
          className={'key' + (paused ? ' gold' : '')}
          aria-pressed={paused}
          onClick={() => {
            setPaused(!paused)
            play('move')
          }}
        >
          <SymbolIcon name={paused ? 'play' : 'pause'} />
          {paused ? 'Play' : 'Pause'}
        </button>
        <button
          className={'key' + (slow ? ' gold' : '')}
          aria-pressed={slow}
          title="Quarter speed"
          onClick={() => {
            setSlow(!slow)
            play('move', 0.75)
          }}
        >
          Slow
        </button>
        <button
          className="key"
          onClick={() => {
            checkpoint()
            sand.shake()
            play('shake')
          }}
        >
          <SymbolIcon name="shake" />
          Shake
        </button>
        <button className="key" disabled={!canUndo} onClick={undo}>
          <SymbolIcon name="undo" />
          Undo
        </button>
        <button
          className="key"
          onClick={() => {
            checkpoint()
            replace({ sand: new Sand(width, height), scene })
            play('back')
          }}
        >
          <SymbolIcon name="clear" />
          Clear
        </button>
      </div>
    </section>
  )
}
