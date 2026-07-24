import { useEffect, useState } from 'react'

export const MODE_IDS = ['sandbox', 'cooking', 'idle', 'story'] as const
export type ModeId = (typeof MODE_IDS)[number]
export type Route = ModeId | 'menu'

function parse(hash: string): Route {
  const id = hash.replace(/^#\/?/, '')
  return (MODE_IDS as readonly string[]).includes(id) ? (id as ModeId) : 'menu'
}

export function navigate(route: Route) {
  window.location.hash = route === 'menu' ? '' : `/${route}`
}

/** Hash routing so the static build works on any host with no rewrite rules. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))

  useEffect(() => {
    const onChange = () => setRoute(parse(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return route
}
