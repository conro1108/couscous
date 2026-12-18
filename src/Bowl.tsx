import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { play } from './system'

const remarks = [
  'hi.',
  'that tickles.',
  'i am a side dish.',
  'i have a degree.',
  'in what?',
  'couscous.',
  'obviously.',
]

export default function Bowl({
  onTap,
  gain,
}: {
  onTap?: () => void
  gain?: string
}) {
  const count = useRef(0)
  const [remark, say] = useState('')
  useEffect(() => {
    if (!remark) return
    const timer = setTimeout(() => say(''), 1900)
    return () => clearTimeout(timer)
  }, [remark])
  return (
    <button
      className="bowl"
      aria-label={onTap ? 'Make couscous' : 'Boop the bowl'}
      onClick={(e) => {
        const button = e.currentTarget
        play('tap', 1 + (count.current++ % 8) / 12)
        if (onTap) onTap()
        else say(remarks[(count.current - 1) % remarks.length])
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
        button
          .querySelector('img')!
          .animate(
            [
              { transform: 'scale(1.07,.89)' },
              { transform: 'scale(.96,1.06)' },
              { transform: 'none' },
            ],
            { duration: 300, easing: 'ease-out' },
          )
        for (let i = 0; i < 8; i++) {
          const pearl = document.createElement('i')
          button.append(pearl)
          const x = (Math.random() - 0.5) * button.clientWidth
          const y = button.clientHeight * (0.15 + Math.random() * 0.3)
          const fall = pearl.animate(
            Array.from({ length: 21 }, (_, frame) => {
              const t = frame / 20
              return {
                transform: `translate(${x * t}px,${y * (5 * t * t - 4 * t)}px)`,
                opacity: Math.min(1, 4 - 4 * t),
              }
            }),
            { duration: 590 + Math.random() * 200 },
          )
          fall.onfinish = () => pearl.remove()
        }
        if (gain) {
          const pop = document.createElement('b')
          pop.textContent = '+' + gain
          pop.style.left = 30 + Math.random() * 35 + '%'
          button.append(pop)
          pop.animate(
            [{ transform: 'translateY(-100px)', opacity: 0 }],
            750,
          ).onfinish = () => pop.remove()
        }
      }}
    >
      {remark && <span className="speech panel">{remark}</span>}
      <img draggable="false" src="/bowl.webp" alt="" />
      {[
        [6, 31],
        [22, 13],
        [68, 8],
        [92, 32],
        [96, 56],
        [11, 74],
      ].map(([x, y], i) => (
        <span
          key={i}
          className="glint"
          style={
            {
              left: x + '%',
              top: y + '%',
              animationDelay: -i * 0.47 + 's',
              '--size': (i % 2 ? 4 : 6) + '%',
            } as CSSProperties
          }
        />
      ))}
    </button>
  )
}
