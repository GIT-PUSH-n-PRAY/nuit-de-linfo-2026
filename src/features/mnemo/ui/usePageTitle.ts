import { useEffect } from 'react'
import { useHost } from '../host'

export const SITE_TITLE = 'MNÉMO · le Croupier du Temps'
/** Same suffix as the museum's own page titles (src/hooks/useRouteFocus.ts). */
export const MUSEUM_TITLE = 'Le Musée du Futur'

let firstView = true

/**
 * Each casino page gets its own document title (WCAG 2.4.2), and a client-side
 * navigation moves focus to the new page so screen readers start reading it
 * instead of staying on the link that was clicked.
 * The first page of the visit keeps the browser's natural focus.
 *
 * Inside the museum, its useRouteFocus also names the page and focuses the h1, but
 * one frame after navigation: too early for the casino's lazy pages. So the casino
 * runs after it (two frames) with the short title and the same focus target.
 */
export function usePageTitle(title: string, { moveFocus = true }: { moveFocus?: boolean } = {}) {
  const { embedded } = useHost()
  useEffect(() => {
    const first = firstView && ((window.history.state as { idx?: number } | null)?.idx ?? 0) === 0
    firstView = false
    if (!embedded) {
      document.title = `${title} · ${SITE_TITLE}`
      if (!first && moveFocus) document.getElementById('contenu')?.focus()
      return
    }
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        document.title = `${title} – ${MUSEUM_TITLE}`
        if (first || !moveFocus) return
        const h1 = document.querySelector<HTMLElement>('main h1')
        if (!h1 || h1 === document.activeElement) return
        h1.tabIndex = -1
        h1.focus({ preventScroll: true })
      })
    })
    return () => cancelAnimationFrame(raf)
  }, [title, moveFocus, embedded])
}
