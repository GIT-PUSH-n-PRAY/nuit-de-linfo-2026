import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', cb)
  // The museum's display settings are classes on <html> (reduce-motion, view-2d…).
  const observer = new MutationObserver(cb)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => {
    mq.removeEventListener('change', cb)
    observer.disconnect()
  }
}

const hasClass = (c: string) => document.documentElement.classList.contains(c)

/** System setting OR the museum's own "Réduire les animations". */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches || hasClass('reduce-motion'), () => false)
}

/** The museum's "Vue 2D": no WebGL at all. */
export function useView2D(): boolean {
  return useSyncExternalStore(subscribe, () => hasClass('view-2d'), () => false)
}
