import type { Avatar } from '../core/prefs'
import styles from './Chip.module.css'

type Props = { value?: number; avatar?: Avatar; size?: number; className?: string }

/** Each avatar chip: its own lacquer and an engraved deco glyph. */
const GLYPHS: Record<Avatar, React.ReactNode> = {
  rouge: <path d="M0 -10 L8 0 L0 10 L-8 0 Z" />,
  tapis: <path d="M0 -11 L3 -3.5 L11 -3.5 L4.5 1.5 L7 9.5 L0 4.5 L-7 9.5 L-4.5 1.5 L-11 -3.5 L-3 -3.5 Z" />,
  minuit: (
    <>
      <circle r="9" />
      <circle cx="4.5" cy="-2.5" r="7.5" fill="#1b2440" />
    </>
  ),
  laiton: (
    <>
      <circle r="5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
        <rect key={d} x="-1" y="-11" width="2" height="4" transform={`rotate(${d})`} />
      ))}
    </>
  ),
  ivoire: <path d="M-8 8 V-8 L0 2 L8 -8 V8" fill="none" strokeWidth="2.4" strokeLinejoin="miter" />,
}

/** A memory chip: notched brass edge, value (or avatar glyph) in the middle. Decorative. */
export function Chip({ value = 1, avatar, size = 44, className }: Props) {
  const notches = Array.from({ length: 8 }, (_, i) => i * 45)
  return (
    <svg
      className={`${styles.chip} ${className ?? ''}`}
      width={size}
      height={size}
      viewBox="-24 -24 48 48"
      aria-hidden="true"
      focusable="false"
      data-value={avatar ? undefined : value}
      data-avatar={avatar}
    >
      <circle r="23" className={styles.body} />
      {notches.map((deg) => (
        <rect key={deg} x="-3" y="-23" width="6" height="7" rx="1" transform={`rotate(${deg})`} className={styles.notch} />
      ))}
      <circle r="15" className={styles.inlay} />
      {avatar ? (
        <g className={styles.glyph}>{GLYPHS[avatar]}</g>
      ) : (
        <text className={styles.value} dy="0.36em">
          {value}
        </text>
      )}
    </svg>
  )
}
