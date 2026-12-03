import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { landingRotation } from '../core/spin'
import { SpinController, type WheelView } from '../core/spinController'
import { PRESENT_YEAR, YEARS } from '../core/years'
import { createSvgWheelView } from './svgWheelView'

const noopView: WheelView = {
  spinTo: () => Promise.resolve(),
  skip: () => {},
  setRotation: () => {},
}

/**
 * Owns the SpinController and binds it to the SVG wheel's DOM nodes.
 * The 3D renderer plugs into the same controller via setView() (useWheel3D).
 */
export function useWheel(pointer: number, reducedMotion: boolean) {
  const rotorRef = useRef<SVGGElement>(null)
  const ballRef = useRef<SVGGElement>(null)
  const ballDotRef = useRef<SVGCircleElement>(null)
  const pointerRef = useRef(pointer)
  const reducedRef = useRef(reducedMotion)
  useLayoutEffect(() => {
    pointerRef.current = pointer
    reducedRef.current = reducedMotion
  }, [pointer, reducedMotion])

  // The controller reads the refs later, when a spin starts (never during render).
  // eslint-disable-next-line react-hooks/refs
  const [controller] = useState(() => {
    const c = new SpinController(noopView, {
      pointer: () => pointerRef.current,
      reduced: () => reducedRef.current,
    })
    // At rest, the present year sits under the pointer.
    c.rotation = landingRotation(0, YEARS.indexOf(PRESENT_YEAR), pointer, 0)
    return c
  })

  const svgViewRef = useRef<WheelView | null>(null)
  useEffect(() => {
    const rotor = rotorRef.current
    const ball = ballRef.current
    const ballDot = ballDotRef.current
    if (!rotor || !ball || !ballDot) return
    const view = createSvgWheelView({ rotor, ball, ballDot, pointer: () => pointerRef.current })
    svgViewRef.current = view
    controller.setView(view)
    return () => view.dispose()
  }, [controller])

  const snapshot = useSyncExternalStore(
    (cb) => controller.subscribe(cb),
    () => `${controller.state}:${controller.index ?? ''}`,
    () => 'idle:',
  )
  const [state, idx] = snapshot.split(':')

  return {
    controller,
    state: state as SpinController['state'],
    index: idx === '' ? null : Number(idx),
    year: state === 'landed' && idx !== '' ? YEARS[Number(idx)] : null,
    initialRotation: controller.rotation,
    refs: { rotorRef, ballRef, ballDotRef },
    /** The 2D view, to hand the controller back to when the 3D wheel goes away. */
    svgViewRef,
  }
}
