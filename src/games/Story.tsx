import { useState } from 'react'
import { Pixel } from '../Pixel'
import { play, read, save } from '../system'
import { tale, endings } from './tale'

const key = 'couscous.tales'
export default function Story() {
  const [id, setId] = useState('start')
  const [album, setAlbum] = useState(false)
  const [found, setFound] = useState(() => {
    const ids = read<string[]>(key, [])
    return endings.filter((e) => Array.isArray(ids) && ids.includes(e))
  })
  const { title, text, view, guest, choices } = tale[id]

  function go(to: string) {
    if (endings.includes(to) && !found.includes(to)) {
      const next = [...found, to]
      setFound(next)
      save(key, next)
      play('win')
    } else play('tap')
    setId(to)
  }

  return (
    <section className="panel novel">
      <div className="story-bar">
        <h2>{album ? 'Endings' : 'One Grain'}</h2>
        <button
          className="key"
          onClick={() => {
            play('move')
            setAlbum(!album)
          }}
        >
          {album
            ? 'Back to story'
            : `Endings ${found.length}/${endings.length}`}
        </button>
      </div>
      {album ? (
        <ol className="endings">
          {endings.map((e) => (
            <li key={e}>{found.includes(e) ? tale[e].title : '???'}</li>
          ))}
        </ol>
      ) : (
        <>
          <div key={id} className={'scene ' + view} aria-hidden="true">
            {guest === 'crowd' &&
              Array.from({ length: 16 }, (_, i) => (
                <span
                  className="extra"
                  key={i}
                  style={{
                    left: i * 6.5 - 2 + '%',
                    bottom: (i % 3) * 6 + 14 + '%',
                  }}
                >
                  <Pixel name="grain" />
                </span>
              ))}
            <div className="hero">
              <Pixel name="grain" />
            </div>
            {guest === 'fork' && (
              <svg
                className="tines"
                viewBox="0 0 32 42"
                shapeRendering="crispEdges"
              >
                <path
                  stroke="#3b2033"
                  fill="#dfedff"
                  strokeWidth="2"
                  d="M12 -2v16H4v4H2v21h4V24h4v15h4V24h4v15h4V24h4v15h4V18h-2v-4h-8V-2"
                />
              </svg>
            )}
            {(guest === 'friend' || guest === 'raisin') && (
              <div className={guest}>
                <Pixel name="grain" />
              </div>
            )}
          </div>
          <div aria-live="polite">
            <h3>
              {!choices && 'Ending · '}
              {title}
            </h3>
            <p>{text}</p>
          </div>
          <div className="choices">
            {choices ? (
              choices.map(([label, to]) => (
                <button key={to} className="key" onClick={() => go(to)}>
                  <span className="arrow" />
                  {label}
                </button>
              ))
            ) : (
              <button className="key gold" onClick={() => go('start')}>
                Be another grain
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}
