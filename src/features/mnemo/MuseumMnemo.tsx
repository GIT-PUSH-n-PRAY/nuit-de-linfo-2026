import { lazy, Suspense, useMemo } from 'react'
import { useLocation } from 'react-router'
import { hasWebGL, useView2D } from '../../hooks/useReducedMotion'
import { useVisited } from '../../hooks/useVisited'
import { MNEMO_STATION } from '../../three/museumPlan'
import MnemoApp from './MnemoApp'
import type { MnemoHost } from './host'

const MuseumExperience = lazy(() => import('../../components/MuseumExperience'))

/** /casino opens the 3D museum at the table, unless the 2D view is on, WebGL is missing, or ?vue=2d asks for the page. */
function wantsTable(pathname: string, search: string, view2d: boolean, webgl: boolean) {
  const atTable = /^\/casino\/?$/.test(pathname)
  return atTable && !view2d && webgl && new URLSearchParams(search).get('vue') !== '2d'
}

/**
 * MNÉMO inside the Musée du Futur (lazy route /casino/*, see src/defis).
 * - /casino, with WebGL: the museum itself, seated at MNÉMO's roulette table in the rotunda.
 * - /casino in the 2D view (or without WebGL), /casino/carnet, /casino/2046: the casino's pages,
 *   in the museum's colours and type. They are also the text twin of the 3D table.
 * Every real card revealed at the table restores that faded memory in the museum.
 */
export function Component() {
  const { markVisited } = useVisited()
  const { pathname, search } = useLocation()
  const view2d = useView2D()
  const host = useMemo<MnemoHost>(
    () => ({ embedded: true, onRecall: (ids) => ids.forEach(markVisited) }),
    [markVisited],
  )
  if (wantsTable(pathname, search, view2d, hasWebGL()))
    return (
      <Suspense fallback={<p className="grid h-dvh place-items-center font-mono text-sm text-muted" role="status">Le musée se construit…</p>}>
        <MuseumExperience startStation={MNEMO_STATION.id} />
      </Suspense>
    )
  return <MnemoApp host={host} />
}
