import { JACKPOT_YEAR, POCKETS, PRESENT_YEAR, YEARS } from '../core/years'
import type { WheelTheme } from './theme'

/**
 * The wheel's top face (pockets, engraved years, felt cone, sunburst) drawn
 * once into a canvas, in the SVG wheel's own units, so 2D and 3D read alike.
 * The texture covers the disc up to the pocket ring's outer edge.
 */
export const DISC_R = 446 // svg units, outer edge of the pockets
const R_POCKET_IN = 318
const R_LABEL = 392
const R_CONE = 312
const R_HUB = 96
const TAU = Math.PI * 2
/** the engraved years: as large as a pocket allows (four figures along its 128 units), so they read from the chair */
export const LABEL_FONT = '500 34px "IBM Plex Mono"'
const STEP = TAU / POCKETS

export function drawDisc(canvas: HTMLCanvasElement, t: WheelTheme): void {
  const size = canvas.width
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const k = size / 2 / DISC_R
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = t.ink
  ctx.fillRect(0, 0, size, size)
  ctx.setTransform(k, 0, 0, k, size / 2, size / 2)

  // Pockets: angle clockwise from 12 o'clock (canvas y points down, like SVG).
  YEARS.forEach((year, i) => {
    const a0 = (i - 0.5) * STEP - Math.PI / 2
    const a1 = (i + 0.5) * STEP - Math.PI / 2
    ctx.beginPath()
    ctx.arc(0, 0, DISC_R, a0, a1)
    ctx.arc(0, 0, R_POCKET_IN, a1, a0, true)
    ctx.closePath()
    ctx.fillStyle = year === JACKPOT_YEAR ? t.felt2 : i % 2 === 0 ? t.pocketA : t.pocketB
    ctx.fill()
  })

  // Engraved years.
  ctx.font = `${LABEL_FONT}, ui-monospace, monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  YEARS.forEach((year, i) => {
    ctx.save()
    ctx.rotate(i * STEP)
    ctx.translate(0, -R_LABEL)
    ctx.rotate(Math.PI / 2)
    ctx.fillStyle = year > PRESENT_YEAR ? t.brass2 : t.ivory
    ctx.fillText(String(year), 0, 0)
    ctx.restore()
  })

  // Felt cone with the deco sunburst.
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R_CONE)
  g.addColorStop(0, t.felt2)
  g.addColorStop(0.75, t.felt)
  g.addColorStop(1, t.feltDeep)
  ctx.beginPath()
  ctx.arc(0, 0, R_CONE, 0, TAU)
  ctx.fillStyle = g
  ctx.fill()
  ctx.strokeStyle = t.brass
  ctx.globalAlpha = 0.32
  ctx.lineWidth = 1.2
  ctx.beginPath()
  for (let j = 0; j < POCKETS * 2; j++) {
    const a = (j * STEP) / 2
    const r1 = j % 2 === 0 ? R_CONE - 6 : R_CONE * 0.72
    ctx.moveTo((R_HUB + 18) * Math.sin(a), -(R_HUB + 18) * Math.cos(a))
    ctx.lineTo(r1 * Math.sin(a), -r1 * Math.cos(a))
  }
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.lineWidth = 2
  ctx.strokeStyle = t.brassDim
  ctx.beginPath()
  ctx.arc(0, 0, R_CONE, 0, TAU)
  ctx.stroke()
}
