import { useMemo } from 'react'
import { useVisited } from '../../hooks/useVisited'
import MnemoApp from './MnemoApp'
import type { MnemoHost } from './host'

/**
 * MNÉMO mounted inside the Musée du Futur (lazy route /casino/*, see src/defis).
 * Every real card revealed at the table restores that faded memory in the museum.
 */
export function Component() {
  const { markVisited } = useVisited()
  const host = useMemo<MnemoHost>(
    () => ({ embedded: true, onRecall: (ids) => ids.forEach(markVisited) }),
    [markVisited],
  )
  return <MnemoApp host={host} />
}
