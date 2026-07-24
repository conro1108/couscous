import type { ReactNode } from 'react'
import { navigate } from '../routes'

type Props = {
  title: string
  accent: string
  actions?: ReactNode
  children: ReactNode
}

export default function ModeFrame({ title, accent, actions, children }: Props) {
  return (
    <div className="screen" style={{ '--accent': accent } as React.CSSProperties}>
      <div className="topbar">
        <button className="back" onClick={() => navigate('menu')} aria-label="Back">
          ‹
        </button>
        <h2>{title}</h2>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>{actions}</div>
      </div>
      {children}
    </div>
  )
}
