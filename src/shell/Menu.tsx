import { navigate, type ModeId } from '../routes'
import './menu.css'

type Card = {
  id: ModeId
  title: string
  blurb: string
  accent: string
}

const CARDS: Card[] = [
  {
    id: 'sandbox',
    title: 'The Pile',
    blurb: 'Thousands of grains, real physics. Pour it. Tilt it. Ruin it.',
    accent: 'var(--sandbox)',
  },
  {
    id: 'cooking',
    title: 'Make It Properly',
    blurb: 'Ratio, steam, patience. Most people fluff too early.',
    accent: 'var(--cooking)',
  },
  {
    id: 'idle',
    title: 'Couscous Inc.',
    blurb: 'Tap a grain. Buy a steamer. Numbers ascend.',
    accent: 'var(--idle)',
  },
  {
    id: 'story',
    title: 'One Grain',
    blurb: 'You are a single grain of couscous. The lid is closed.',
    accent: 'var(--story)',
  },
]

export default function Menu() {
  return (
    <div className="screen menu">
      <header className="menu-head">
        <div className="kicker">a simulator, as requested</div>
        <h1>Couscous</h1>
        <p className="sub">Four small machines. Pick one.</p>
      </header>

      <nav className="cards">
        {CARDS.map((c, i) => (
          <button
            key={c.id}
            className="mode-card"
            style={
              {
                '--accent': c.accent,
                animationDelay: `${80 + i * 55}ms`,
              } as React.CSSProperties
            }
            onClick={() => navigate(c.id)}
          >
            <span className="card-rule" />
            <span className="card-body">
              <span className="card-title">{c.title}</span>
              <span className="card-blurb">{c.blurb}</span>
            </span>
            <span className="card-chev">→</span>
          </button>
        ))}
      </nav>

      <footer className="menu-foot">made with a great deal of semolina</footer>
    </div>
  )
}
