import { useEffect, useRef, useState } from 'react'
import { play } from '../system'
import { Sand, WIDTH, HEIGHT, starter, tools, type Tool } from './sand'

const palette = [
  [51, 42, 61],
  [136, 196, 217],
  [255, 237, 111],
  [255, 187, 40],
  [245, 146, 33],
  [255, 214, 51],
  [255, 249, 175],
]

type Point = { x: number; y: number }
export default function Sandbox() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [sand, setSand] = useState(starter)
  const [tool, setTool] = useState<Tool>('Pour')
  const [count, setCount] = useState(sand.grains)
  const [flipped, setFlipped] = useState(false)
  const [cursor, setCursor] = useState<Point | null>(null)
  const pointer = useRef<Point | null>(null)

  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    const frame = ctx.createImageData(WIDTH, HEIGHT)
    let id = 0
    let time = performance.now()
    let carry = 0
    function loop(now: number) {
      carry += Math.min(now - time, 50) * 0.125
      time = now
      if (!sand.awake && !pointer.current) {
        carry = 0
        id = requestAnimationFrame(loop)
        return
      }
      while (carry >= 1) {
        if (pointer.current && tool === 'Pour')
          sand.dab(pointer.current.x, pointer.current.y, tool)
        sand.step()
        carry--
      }
      for (let i = 0; i < sand.cells.length; i++) {
        const rgb = palette[sand.cells[i]]
        frame.data[i * 4] = rgb[0]
        frame.data[i * 4 + 1] = rgb[1]
        frame.data[i * 4 + 2] = rgb[2]
        frame.data[i * 4 + 3] = 255
      }
      ctx.putImageData(frame, 0, 0)
      setCount(sand.grains)
      id = requestAnimationFrame(loop)
    }
    id = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(id)
  }, [sand, tool])

  function draw(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left) * WIDTH) / rect.width)
    const y = Math.floor(((e.clientY - rect.top) * HEIGHT) / rect.height)
    const last = pointer.current
    if (last) sand.line(last.x, last.y, x, y, tool)
    else sand.dab(x, y, tool)
    pointer.current = { x, y }
  }

  return (
    <section className="panel sand">
      <div className="sand-head">
        <span>
          Drag to {tool === 'Wall' ? 'draw walls' : tool.toLowerCase()}
        </span>
        <output>{count.toLocaleString()} grains</output>
      </div>
      <div className="tank">
        <canvas
          ref={canvas}
          width={WIDTH}
          height={HEIGHT}
          aria-label="Couscous playground"
          tabIndex={0}
          aria-description="Move with arrow keys. Use Space to apply the selected tool."
          onFocus={() => setCursor({ x: WIDTH / 2, y: 12 })}
          onBlur={() => setCursor(null)}
          onKeyDown={(e) => {
            const point = cursor ?? { x: WIDTH / 2, y: 12 }
            const { x, y } = point
            if (e.key === 'ArrowRight')
              setCursor({ ...point, x: Math.min(WIDTH - 1, x + 3) })
            else if (e.key === 'ArrowLeft')
              setCursor({ ...point, x: Math.max(0, x - 3) })
            else if (e.key === 'ArrowDown')
              setCursor({ ...point, y: Math.min(HEIGHT - 1, y + 3) })
            else if (e.key === 'ArrowUp')
              setCursor({ ...point, y: Math.max(0, y - 3) })
            else if (e.key === ' ') sand.dab(x, y, tool)
            else return
            e.preventDefault()
          }}
          onPointerDown={(e) => {
            if (!e.isPrimary) return
            e.currentTarget.setPointerCapture(e.pointerId)
            play('tap')
            draw(e)
          }}
          onPointerMove={(e) => {
            if (pointer.current && e.isPrimary) draw(e)
          }}
          onLostPointerCapture={(e) => {
            if (e.isPrimary) pointer.current = null
          }}
        />
        {cursor && (
          <span
            className="cursor"
            style={{
              left: (cursor.x / WIDTH) * 100 + '%',
              top: (cursor.y / HEIGHT) * 100 + '%',
            }}
          />
        )}
      </div>
      <div className="tools">
        {tools.map((t) => (
          <button
            className={'key ' + (tool === t ? 'gold' : '')}
            key={t}
            aria-pressed={tool === t}
            onClick={() => {
              play('move')
              setTool(t)
            }}
          >
            {t}
          </button>
        ))}
        <button
          className="key"
          onClick={() => {
            sand.shake()
            play('shake')
          }}
        >
          Shake
        </button>
        <button
          className="key"
          aria-pressed={flipped}
          onClick={() => {
            sand.flip()
            play('tap', flipped ? 0.7 : 1.3)
            setFlipped(!flipped)
          }}
        >
          Flip <span className={flipped ? 'up' : 'down'} />
        </button>
        <button
          className="key"
          onClick={() => {
            setSand(new Sand())
            setFlipped(false)
            play('back')
          }}
        >
          Clear
        </button>
      </div>
    </section>
  )
}
