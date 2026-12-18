import { useEffect, useState, useRef } from 'react'
import Bowl from './Bowl'
import Logo from './Logo'
import { Pixel } from './Pixel'
import { MODE_IDS, navigate, useRoute, type ModeId } from './routes'
import { sound, toggleSound, play } from './system'
import Sandbox from './games/Sandbox'
import Cooking from './games/Cooking'
import Tycoon from './games/Tycoon'
import Story from './games/Story'

const modes = {
  sandbox: { title: 'Sandbox', icon: 'bucket', Game: Sandbox },
  cooking: { title: 'Cooking', icon: 'pot', Game: Cooking },
  idle: { title: 'Couscous Inc.', icon: 'coin', Game: Tycoon },
  story: { title: 'Story Mode', icon: 'book', Game: Story },
} as const

function Settings() {
  const [enabled, setEnabled] = useState(sound)
  const [wide, setWide] = useState(Boolean(document.fullscreenElement))
  useEffect(() => {
    const sync = () => setWide(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  return (
    <div className="settings">
      <button
        className="key"
        aria-label={enabled ? 'Mute sound' : 'Enable sound'}
        onClick={() => {
          toggleSound()
          setEnabled(sound)
        }}
      >
        <Pixel name={enabled ? 'sound' : 'mute'} />
      </button>
      {document.fullscreenEnabled && (
        <button
          className="key"
          aria-label={wide ? 'Exit fullscreen' : 'Enter fullscreen'}
          onClick={() =>
            void (
              wide
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
            ).catch(() => {})
          }
        >
          <Pixel name={wide ? 'shrink' : 'expand'} />
        </button>
      )}
    </div>
  )
}

function Menu({ last }: { last: ModeId }) {
  const [active, setActive] = useState(last)
  const list = useRef<HTMLElement>(null)
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const next =
          (MODE_IDS.indexOf(active) +
            (e.key === 'ArrowDown' ? 1 : -1) +
            MODE_IDS.length) %
          MODE_IDS.length
        list.current!.querySelectorAll('button')[next].focus()
        play('move')
      } else if (
        e.key === 'Enter' &&
        document.activeElement === document.body
      ) {
        list
          .current!.querySelectorAll('button')
          [MODE_IDS.indexOf(active)].click()
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [active])
  return (
    <main className="menu">
      <div className="selection">
        <Logo />
        <nav aria-label="Choose a game" ref={list}>
          {MODE_IDS.map((id) => (
            <button
              key={id}
              className={'key option' + (id === active ? ' gold' : '')}
              onPointerEnter={() => setActive(id)}
              onFocus={() => setActive(id)}
              onClick={() => {
                play('choose')
                navigate(id)
              }}
            >
              <Pixel name={modes[id].icon} />
              {modes[id].title}
              <span className="arrow" />
              {id === active && (
                <span className="hand">
                  <Pixel name="hand" />
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>
      <Bowl />
    </main>
  )
}

export default function App() {
  const route = useRoute()
  const [last, setLast] = useState<ModeId>('sandbox')
  const mode = route === 'menu' ? null : modes[route]
  useEffect(() => {
    document.title = (mode ? mode.title + ' · ' : '') + 'Couscous Simulator'
    window.scrollTo(0, 0)
    if (route === 'menu') return
    setLast(route)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) back()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [route, mode])

  function back() {
    play('back')
    navigate('menu')
  }

  return (
    <>
      <div className="kitchen" />
      {mode ? (
        <main className={'game ' + route}>
          <header>
            <button className="key back" onClick={back}>
              <span className="arrow" /> Menu
            </button>
            <h1>
              <Pixel name={mode.icon} />
              {mode.title}
            </h1>
            <Settings />
          </header>
          <mode.Game />
        </main>
      ) : (
        <>
          <Menu last={last} />
          <Settings />
        </>
      )}
    </>
  )
}
