import { useEffect, useState } from 'react'
import ModeFrame from '../../shell/ModeFrame'
import { SCRIPT, START } from './script'
import './story.css'

export default function Story() {
  const [nodeId, setNodeId] = useState(START)
  // Paragraphs reveal one at a time; tapping skips ahead to all of them.
  const [shown, setShown] = useState(1)

  const node = SCRIPT[nodeId]
  const complete = shown >= node.text.length

  useEffect(() => {
    if (complete) return
    const t = setTimeout(() => setShown((n) => n + 1), 1150)
    return () => clearTimeout(t)
  }, [shown, complete])

  const go = (to: string) => {
    setNodeId(to)
    setShown(1)
  }

  return (
    <ModeFrame title="One Grain" accent="var(--story)">
      <div
        className="story"
        onClick={() => !complete && setShown(node.text.length)}
      >
        <div className="story-text">
          {node.text.slice(0, shown).map((p, i) => (
            <p key={`${nodeId}-${i}`}>{p}</p>
          ))}
        </div>

        <div className={`story-actions ${complete ? 'in' : ''}`}>
          {complete && node.ending && (
            <>
              <div className="ending">{node.ending}</div>
              <button className="choice restart" onClick={() => go(START)}>
                Begin again
              </button>
            </>
          )}

          {complete &&
            node.choices?.map((c) => (
              <button key={c.to + c.label} className="choice" onClick={() => go(c.to)}>
                {c.label}
              </button>
            ))}
        </div>
      </div>
    </ModeFrame>
  )
}
