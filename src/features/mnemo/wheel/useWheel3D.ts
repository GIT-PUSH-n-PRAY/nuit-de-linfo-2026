import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { SpinController, WheelView } from '../core/spinController'
import { canRender3D } from '../engine/webgl'
import type { Wheel3D } from '../engine/Wheel3D'

const INTENT = ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'] as const

const forced = () => {
  try {
    return new URLSearchParams(location.search).get('roue') === '3d'
  } catch {
    return false
  }
}

/**
 * Whether this device gets the 3D wheel: null until known. The GPU probe and,
 * later, three.js wait for the player's first sign of life (pointer, touch,
 * key, scroll), so the first paint and the first seconds stay light.
 * Reduced motion answers false at once.
 */
export function useCan3D(reduced: boolean): boolean | null {
  const [can, setCan] = useState<boolean | null>(null)
  useEffect(() => {
    if (reduced) return
    let idle = 0
    const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1))
    const go = () => {
      for (const t of INTENT) window.removeEventListener(t, go)
      idle = ric(() => setCan(canRender3D()), { timeout: 400 })
    }
    if (forced()) go()
    else for (const t of INTENT) window.addEventListener(t, go, { passive: true, once: true })
    return () => {
      for (const t of INTENT) window.removeEventListener(t, go)
      ;(window.cancelIdleCallback ?? window.clearTimeout)(idle)
    }
  }, [reduced])
  return reduced ? false : can
}

type Args = {
  controller: SpinController
  svgViewRef: RefObject<WheelView | null>
  host: RefObject<HTMLDivElement | null>
  /** True when the device can (useCan3D) and the player has not chosen the flat wheel. */
  enabled: boolean
  pointer: number
  highlight: number | null
  themeKey: string
}

/**
 * Lazy-loads the three.js wheel and hands it the SpinController. Swaps happen
 * only between spins, so the 2D wheel stays in charge of a spin already running.
 * Returns true while the 3D wheel is the one on screen.
 */
export function useWheel3D({ controller, svgViewRef, host, enabled, pointer, highlight, themeKey }: Args): boolean {
  const [view, setView] = useState<Wheel3D | null>(null)
  const [lost, setLost] = useState(false)
  const pointerRef = useRef(pointer)
  useLayoutEffect(() => {
    pointerRef.current = pointer
  }, [pointer])

  useEffect(() => {
    const el = host.current
    // The 2D view is created by useWheel's effect, which runs before this one.
    const svgView = svgViewRef.current
    if (!enabled || lost || !el) return
    let cancelled = false
    let made: Wheel3D | null = null
    let unsub = () => {}

    const attach = (v: Wheel3D) => {
      if (controller.state === 'spinning') {
        // Wait for the 2D spin to land, then take over.
        unsub = controller.subscribe(() => {
          if (controller.state === 'spinning') return
          unsub()
          controller.setView(v)
          setView(v)
        })
        return
      }
      controller.setView(v)
      setView(v)
    }

    void import('../engine/Wheel3D')
      .then(({ createWheel3D }) =>
        createWheel3D({ host: el, pointer: pointerRef.current, onLost: () => setLost(true) }),
      )
      .then((v) => {
        if (cancelled) return v.dispose()
        made = v
        attach(v)
      })
      .catch(() => !cancelled && setLost(true))

    return () => {
      cancelled = true
      unsub()
      if (made) {
        controller.skip()
        if (svgView) controller.setView(svgView)
        made.dispose()
      }
      setView(null)
    }
  }, [enabled, lost, controller, host, svgViewRef])

  useEffect(() => view?.setPointer(pointer), [view, pointer])
  useEffect(() => view?.setHighlight(highlight), [view, highlight])
  useEffect(() => view?.refreshTheme(), [view, themeKey])

  return view !== null
}
