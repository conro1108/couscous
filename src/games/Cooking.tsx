import { useEffect, useRef, useState } from 'react'
import { Pixel } from '../Pixel'
import { read, save, play } from '../system'
import { cursor, order, judge } from './cook'

function Pot({ step }: { step: number }) {
  return (
    <svg
      aria-hidden="true"
      className="stove"
      viewBox="0 0 100 64"
      shapeRendering="crispEdges"
    >
      <path fill="#261b29" d="M10 57h80v5H10zM16 54h68v5H16z" />
      <path fill="#72627b" d="M14 56h72v3H14z" />
      {step === 1 && (
        <>
          <path
            className="flame"
            fill="#ffb327"
            d="M21 57V45h5v5h5v-8h8v6h7v-6h9v7h8v-5h6v5h7v-5h4v13Z"
          />
          <path
            className="steam"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            d="M35 18v-6h-3v-5h3V1m30 17v-6h3v-5h-3V1"
          />
        </>
      )}
      <g stroke="#381c21" strokeWidth="2">
        <path fill="#9d6670" d="M9 30h82v7H9Z" />
        <path fill="#ef4936" d="M18 28h64v19h-3v4h-4v2H25v-2h-4v-4h-3Z" />
        <path
          stroke="none"
          fill="#ad2530"
          d="M19 30h62v16h-3v4h-4v2H26v-2h-4v-4h49V33H19Z"
        />
        <path stroke="none" fill="#ff9d69" d="M22 33h4v10h-4zm7 0h2v6h-2Z" />
        <path fill="#ffceb1" d="M16 24h68v5H16Z" />
        {step === 1 ? (
          <g className="lid">
            <path fill="#aa4641" d="M44 19v-8h12v8Z" />
            <path fill="#f74428" d="M18 24v-3h6v-3h10v-2h32v2h10v3h6v3Z" />
          </g>
        ) : (
          <>
            <path
              strokeWidth="1"
              fill="#ffca2b"
              d="M22 24v-3h6v-2h7v-3h9v-2h11v2h8v2h9v3h6v3Z"
            />
            <path
              fill="#fff8a2"
              stroke="none"
              d="M28 22h3v2h-3zm10-4h2v2h-2zm4 3h3v2h-3zm6-5h4v2h-4zm8 4h3v2h-3zm9 1h2v2h-2Z"
            />
          </>
        )}
        {step === 0 && (
          <path
            className="drop"
            fill="#69d8ff"
            strokeWidth="1"
            d="M49 0h2v3h2v3h2v5h-2v2h-6v-2h-2V6h2V3h2Z"
          />
        )}
        {step === 2 && (
          <g className="fork" strokeWidth="1" fill="#e1e5fa">
            <path
              d="M60 23v-9h2v6h2v-6h2v6h2v-6h2v9h-3v15h-4V23Z"
              transform="translate(13 -13) rotate(210 65 20)"
            />
          </g>
        )}
      </g>
    </svg>
  )
}

const record = 'couscous.rush.best'
export default function Cooking() {
  const [best, setBest] = useState(() => Number(read(record, 0)) || 0)
  const [hits, setHits] = useState(0)
  const [lives, setLives] = useState(3)
  const [score, setScore] = useState(0)
  const [result, setResult] = useState<{
    message: string
    hit: boolean
  } | null>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const position = useRef(0)
  const { plate, step, title, action, center, tolerance, period } = order(hits)
  useEffect(() => {
    if (!lives) return
    if (result) {
      const timer = setTimeout(() => {
        if (result.hit) setHits((n) => n + 1)
        setResult(null)
      }, 670)
      return () => clearTimeout(timer)
    }
    const start = performance.now()
    let id: number
    const frame = (now: number) => {
      if (!marker.current) return
      position.current = cursor(Math.max(0, now - start), period)
      marker.current.style.left = position.current + '%'
      id = requestAnimationFrame(frame)
    }
    frame(start)
    return () => cancelAnimationFrame(id)
  }, [result, period, lives])

  function stop() {
    if (result) return
    const distance = position.current - center
    const message = judge(distance, tolerance)
    if (Math.abs(distance) > tolerance) {
      setLives(lives - 1)
      setResult({ message, hit: false })
      play('miss')
      return
    }
    const total = score + (message === 'Perfect!' ? 200 : 100)
    setScore(total)
    if (total > best) {
      setBest(total)
      save(record, total)
    }
    // Keep the original target under the frozen marker until feedback ends.
    setResult({ message: step === 2 ? 'Order up!' : message, hit: true })
    play(step === 2 ? 'win' : 'buy')
  }

  return (
    <section className="panel cooking-board">
      <div className="scoreboard">
        <span>Score {score}</span>
        <div aria-label={lives + ' lives'}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ opacity: lives > i ? 1 : 0.2 }}>
              <Pixel name="heart" />
            </span>
          ))}
        </div>
        <span>Best {best}</span>
      </div>
      {lives ? (
        <>
          <div className="cook-screen">
            <p>
              Order {plate} &nbsp; / &nbsp; Step {step + 1} of 3
            </p>
            <h2 aria-live="polite">{result?.message ?? title}</h2>
            <Pot step={step} />
            <div className="meter">
              <div
                style={{
                  left: center - tolerance + '%',
                  width: 2 * tolerance + '%',
                }}
              />
              <span ref={marker} />
            </div>
          </div>
          <p>Stop the marker in the green zone.</p>
          <button
            className="key gold action"
            aria-disabled={!!result}
            onClick={stop}
          >
            {action}
          </button>
        </>
      ) : (
        <>
          <h2>Kitchen closed!</h2>
          <Pot step={1} />
          <p>
            {Math.floor(hits / 3)} served.{' '}
            {hits < 3
              ? 'The table ate the bread.'
              : 'The chef needs a lie down.'}
          </p>
          <button
            className="key gold action"
            onClick={() => {
              play('choose')
              setResult(null)
              setHits(0)
              setLives(3)
              setScore(0)
            }}
          >
            Try again
          </button>
        </>
      )}
    </section>
  )
}
