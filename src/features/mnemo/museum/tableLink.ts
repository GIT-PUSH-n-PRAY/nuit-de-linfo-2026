import { landingRotation } from '../core/spin'
import { SpinController, type WheelView } from '../core/spinController'
import { PRESENT_YEAR, YEARS } from '../core/years'

/**
 * Where the ball stops on the table in the rotunda: 12 o'clock of the wheel, its edge nearest the
 * visitor (the wheel's -z faces the rotunda's centre), so the landed year is the closest one.
 */
export const TABLE_POINTER = 0

const idle: WheelView = { spinTo: () => Promise.resolve(), skip: () => {}, setRotation: () => {} }

/**
 * What MNÉMO's panel (HTML, over the museum) and its roulette table (WebGL, in the rotunda) share:
 * one SpinController. The panel spins it, the table is its view. The result is still decided first
 * (core/spin.ts), and the 3D ball only animates towards it.
 */
export interface TableLink {
  controller: SpinController
  /** the wheel turned on its own while idle: the next spin starts from there */
  rest: (rotation: number) => void
}

export function createTableLink(reduced: () => boolean): TableLink {
  const controller = new SpinController(idle, { pointer: () => TABLE_POINTER, reduced })
  // At rest, the present year sits under the pointer, as on the 2D wheel.
  controller.rotation = landingRotation(0, YEARS.indexOf(PRESENT_YEAR), TABLE_POINTER, 0)
  return {
    controller,
    rest: (rotation) => {
      if (controller.state !== 'spinning') controller.rotation = rotation
    },
  }
}

/** Gives the controller back an idle view when the table leaves the scene. */
export const detachView = (link: TableLink) => link.controller.setView(idle)
