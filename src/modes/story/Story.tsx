import { useEffect, useRef, useState } from 'react'
import ModeFrame from '../../shell/ModeFrame'
import { available, ENDINGS, SCRIPT, START, type Flag } from './script'
import './story.css'

const FOUND_KEY = 'couscous.story.endings'

function loadFound(): Set<string> {
  try {
    const raw = localStorage.getItem(FOUND_KEY)
    return new Set(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set()
  }
}

export default function Story() {
  const [nodeId, setNodeId] = useState(START)
  // Paragraphs reveal one at a time; tapping skips ahead to all of them.
  const [shown, setShown] = useState(1)
  const [flags, setFlags] = useState<Set<Flag>>(() => new Set())
  const [visited, setVisited] = useState<Set<string>>(() => new Set([START]))
  // Whether the current node had already been visited when we arrived at it.
  const [returning, setReturning] = useState(false)
  const [found, setFound] = useState<Set<string>>(loadFound)
  const scroller = useRef<HTMLDivElement>(null)

  const node = SCRIPT[nodeId]
  // A revisited node reads differently, where it has alternate text to give.
  const seenBefore = returning && Boolean(node.again)
  const text = seenBefore ? node.again! : node.text
  const complete = shown >= text.length
  const choices = available(node, flags)

  useEffect(() => {
    if (complete) return
    const t = setTimeout(() => setShown((n) => n + 1), 1150)
    return () => clearTimeout(t)
  }, [shown, complete])

  // Keep the newest paragraph in view on long passages.
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [shown, nodeId])

  useEffect(() => {
    if (!node.ending || found.has(node.ending)) return
    const next = new Set(found).add(node.ending)
    setFound(next)
    try {
      localStorage.setItem(FOUND_KEY, JSON.stringify([...next]))
    } catch {
      // Private browsing, full quota — the log is a nicety, not the story.
    }
  }, [node.ending, found])

  const go = (to: string, set?: Flag) => {
    setReturning(visited.has(to))
    setVisited((v) => new Set(v).add(to))
    if (set) setFlags((f) => new Set(f).add(set))
    setNodeId(to)
    setShown(1)
  }

  const restart = () => {
    setFlags(new Set())
    setVisited(new Set([START]))
    setReturning(false)
    setNodeId(START)
    setShown(1)
  }

  return (
    <ModeFrame title="One Grain" accent="var(--story)">
      <div
        className="story"
        ref={scroller}
        onClick={() => !complete && setShown(text.length)}
      >
        <div className="story-text">
          {text.slice(0, shown).map((p, i) => (
            <p key={`${nodeId}-${seenBefore ? 'again' : 'first'}-${i}`}>{p}</p>
          ))}
        </div>

        <div className={`story-actions ${complete ? 'in' : ''}`}>
          {complete && node.ending && (
            <>
              <div className="ending">{node.ending}</div>
              <div className="tally">
                {found.size} of {ENDINGS.length} endings found
              </div>
              <button className="choice restart" onClick={restart}>
                Begin again
              </button>
            </>
          )}

          {complete &&
            choices.map((c) => (
              <button
                key={c.to + c.label}
                className="choice"
                onClick={() => go(c.to, c.set)}
              >
                {c.label}
              </button>
            ))}
        </div>
      </div>
    </ModeFrame>
  )
}
