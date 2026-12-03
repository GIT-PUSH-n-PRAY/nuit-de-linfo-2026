import { memo, type Ref } from 'react'
import { JACKPOT_YEAR, POCKETS, PRESENT_YEAR, YEARS } from '../core/years'
import styles from './WheelSvg.module.css'

const TAU = Math.PI * 2
const STEP = TAU / POCKETS

// Radii, in viewBox units (viewBox is -500..500)
const R_RIM_OUT = 496
const R_RIM_IN = 452
const R_POCKET_OUT = 446
const R_POCKET_IN = 318
const R_LABEL = 392
const R_CONE = 312
const R_HUB = 96

/** Point on a circle, angle measured clockwise from 12 o'clock. */
function polar(r: number, a: number): [number, number] {
  return [r * Math.sin(a), -r * Math.cos(a)]
}

function sectorPath(i: number): string {
  const a0 = (i - 0.5) * STEP
  const a1 = (i + 0.5) * STEP
  const [x0, y0] = polar(R_POCKET_OUT, a0)
  const [x1, y1] = polar(R_POCKET_OUT, a1)
  const [x2, y2] = polar(R_POCKET_IN, a1)
  const [x3, y3] = polar(R_POCKET_IN, a0)
  return `M${x0} ${y0}A${R_POCKET_OUT} ${R_POCKET_OUT} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${R_POCKET_IN} ${R_POCKET_IN} 0 0 0 ${x3} ${y3}Z`
}

const f = (n: number) => n.toFixed(2)

// Static geometry is computed once at module load.
const SECTORS = YEARS.map((year, i) => ({
  year,
  i,
  d: sectorPath(i),
  fill:
    year === JACKPOT_YEAR ? 'var(--felt-2)' : i % 2 === 0 ? 'var(--pocket-a)' : 'var(--pocket-b)',
}))

const SEPARATORS = YEARS.map((_, i) => {
  const a = (i + 0.5) * STEP
  const [x0, y0] = polar(R_POCKET_IN, a)
  const [x1, y1] = polar(R_RIM_IN, a)
  return `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`
}).join('')

// Sunburst: two rays per pocket, alternating length: the deco signature.
const RAYS = Array.from({ length: POCKETS * 2 }, (_, k) => {
  const a = (k * STEP) / 2
  const long = k % 2 === 0
  const [x0, y0] = polar(R_HUB + 18, a)
  const [x1, y1] = polar(long ? R_CONE - 6 : R_CONE * 0.72, a)
  return `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`
}).join('')

const STUDS = YEARS.map((_, i) => polar((R_RIM_OUT + R_RIM_IN) / 2, i * STEP))

type Props = {
  /** Wheel rotation in radians, clockwise. */
  rotation?: number
  /** Index of the pocket to highlight (landed result), or null. */
  highlight?: number | null
  /** Fixed pointer position in radians, clockwise from 12 o'clock. */
  pointer?: number
  className?: string
  /** Imperative handles for the animator (avoids React renders per frame). */
  rotorRef?: Ref<SVGGElement>
  ballRef?: Ref<SVGGElement>
  ballDotRef?: Ref<SVGCircleElement>
}

/** Ball track radii, exported for the animator. */
export const BALL_TRACK_R = R_RIM_IN - 16
export const BALL_POCKET_R = R_POCKET_IN + 26

function WheelSvgImpl({
  rotation = 0,
  highlight = null,
  pointer = 0,
  className,
  rotorRef,
  ballRef,
  ballDotRef,
}: Props) {
  return (
    <svg
      className={`${styles.wheel} ${className ?? ''}`}
      viewBox="-560 -560 1120 1120"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="mn-cone" r="0.5">
          <stop offset="0" stopColor="var(--felt-2)" />
          <stop offset="0.75" stopColor="var(--felt)" />
          <stop offset="1" stopColor="var(--felt-deep)" />
        </radialGradient>
        <linearGradient id="mn-brass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--brass-2)" />
          <stop offset="0.5" stopColor="var(--brass)" />
          <stop offset="1" stopColor="var(--brass-dim)" />
        </linearGradient>
      </defs>

      <g
        ref={rotorRef}
        className={styles.rotor}
        style={{ transform: `rotate(${rotation}rad)` }}
      >
        {/* Rim */}
        <circle r={(R_RIM_OUT + R_RIM_IN) / 2} fill="none" stroke="var(--ink-3)" strokeWidth={R_RIM_OUT - R_RIM_IN} />
        <circle r={R_RIM_OUT} fill="none" stroke="url(#mn-brass)" strokeWidth="3" />
        <circle r={R_RIM_IN} fill="none" stroke="var(--brass-dim)" strokeWidth="1.5" />
        {STUDS.map(([x, y], i) => (
          <circle key={i} cx={f(x)} cy={f(y)} r="3.2" fill="var(--brass)" />
        ))}

        {/* Pockets */}
        {SECTORS.map((s) => (
          <path
            key={s.year}
            d={s.d}
            fill={s.fill}
            className={s.i === highlight ? styles.hit : undefined}
          />
        ))}
        <path d={SEPARATORS} stroke="url(#mn-brass)" strokeWidth="2" />
        <circle r={R_POCKET_IN} fill="none" stroke="var(--brass)" strokeWidth="2" />

        {/* Year labels, set radially like engraved numerals */}
        <g className={styles.labels}>
          {SECTORS.map((s) => {
            const deg = (s.i * 360) / POCKETS
            return (
              <text
                key={s.year}
                transform={`rotate(${f(deg)}) translate(0 ${-R_LABEL}) rotate(90)`}
                className={s.year > PRESENT_YEAR ? styles.future : undefined}
              >
                {s.year}
              </text>
            )
          })}
        </g>

        {/* Felt cone + sunburst */}
        <circle r={R_CONE} fill="url(#mn-cone)" />
        <path d={RAYS} stroke="var(--brass)" strokeWidth="1" opacity="0.32" />
        <circle r={R_CONE} fill="none" stroke="var(--brass-dim)" strokeWidth="1" />

        {/* Stepped deco hub */}
        <circle r={R_HUB + 18} fill="var(--ink)" stroke="var(--brass-dim)" strokeWidth="1" />
        <circle r={R_HUB} fill="var(--ink-2)" stroke="url(#mn-brass)" strokeWidth="3" />
        <circle r={R_HUB * 0.62} fill="none" stroke="var(--brass)" strokeWidth="1.5" />
        <path
          d="M0 -58L14 -14L58 0L14 14L0 58L-14 14L-58 0L-14 -14Z"
          fill="url(#mn-brass)"
        />
        <circle r="9" fill="var(--ink)" stroke="var(--brass-2)" strokeWidth="2" />
      </g>

      {/* Ball: world-space orbit, hidden until the first spin */}
      <g ref={ballRef} className={styles.ball} style={{ opacity: 0 }}>
        <circle ref={ballDotRef} cy={-BALL_POCKET_R} r="12" fill="var(--ivory)" stroke="var(--ink)" strokeWidth="2" />
      </g>

      {/* Fixed pointer (does not rotate with the wheel) */}
      <g className={styles.pointer} transform={`rotate(${f((pointer * 180) / Math.PI)})`}>
        <path d="M0 -470L-22 -526H22Z" fill="url(#mn-brass)" stroke="var(--ink)" strokeWidth="2" />
        <circle cy="-534" r="10" fill="var(--ink)" stroke="var(--brass)" strokeWidth="2" />
      </g>
    </svg>
  )
}

export const WheelSvg = memo(WheelSvgImpl)
