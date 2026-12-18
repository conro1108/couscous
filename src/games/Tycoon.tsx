import { useEffect, useState } from 'react'
import Bowl from '../Bowl'
import { Pixel } from '../Pixel'
import { play, read, save } from '../system'
import {
  shop,
  accrue,
  restore,
  multiplier,
  number,
  rate,
  tap,
  purchase,
  price,
  retire,
  bonus,
  type Factory,
} from './factory'

const key = 'couscous.idle'
function load() {
  const now = Date.now()
  const old = restore(read<Factory | null>(key, null), now)
  const factory = accrue(old, now)
  return { factory, away: Math.floor(factory.grains - old.grains) }
}

export default function Tycoon() {
  const [initial] = useState(load)
  const [factory, set] = useState(initial.factory)
  const [confirm, setConfirm] = useState(false)
  const [away, setAway] = useState(initial.away)
  const boost = multiplier(factory)

  useEffect(() => {
    const tick = setInterval(() => {
      const now = Date.now()
      set((f) => (rate(f) ? accrue(f, now) : f))
    }, 250)
    const toast = setTimeout(() => setAway(0), 5000)
    return () => {
      clearInterval(tick)
      clearTimeout(toast)
    }
  }, [])
  useEffect(() => {
    save(key, factory)
  }, [factory])

  return (
    <section className="panel business">
      <div className="bakery">
        <h2>{number(factory.grains)} grains</h2>
        <p>
          +{tap(factory)} per tap &nbsp; / &nbsp; +{rate(factory)} per sec
        </p>
        <Bowl
          gain={String(tap(factory))}
          onTap={() => {
            const now = Date.now()
            set((f) => {
              const next = accrue(f, now)
              return { ...next, grains: next.grains + tap(f) }
            })
          }}
        />
        <p>
          {away > 0 ? '+' + number(away) + ' while away!' : 'Tap the bowl!'}
        </p>
      </div>
      <div className="store">
        <h2>Upgrades {boost > 1 ? '×' + boost : ''}</h2>
        {shop.map((item) => (
          <button
            key={item.id}
            className="key"
            disabled={factory.grains < price(factory, item)}
            onClick={() => {
              const now = Date.now()
              set((f) => purchase(accrue(f, now), item))
              play('buy')
            }}
          >
            <Pixel name={item.icon} />
            <span>
              {item.label} <small>×{factory.levels[item.id]}</small>
              <span className="rate">
                +{item.output * boost}/sec{' '}
                {item.id === 'spoon' ? 'and +' + boost + '/tap' : ''}
              </span>
            </span>
            <strong>{number(price(factory, item))}</strong>
          </button>
        ))}
        {bonus(factory) ? (
          confirm ? (
            <div className="offer">
              <p>
                Trade all grains and upgrades for a permanent +
                {bonus(factory) * 25}%?
              </p>
              <button
                className="key gold"
                onClick={() => {
                  set(retire)
                  setConfirm(false)
                  play('win')
                }}
              >
                Trade
              </button>
              <button className="key" onClick={() => setConfirm(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button className="key gold" onClick={() => setConfirm(true)}>
              Retire for +{bonus(factory) * 25}%
            </button>
          )
        ) : (
          <p>Retire at 1M grains for a permanent boost.</p>
        )}
      </div>
    </section>
  )
}
