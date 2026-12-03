/** Hand-drawn inline icons. Always paired with visible text, so decorative. */
type P = { className?: string }
const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 18 18',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  'aria-hidden': true,
  focusable: false,
} as const

export const IconCross = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M4 4l10 10M14 4L4 14" strokeLinecap="square" />
  </svg>
)

export const IconCheck = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M3.5 9.5l3.5 3.5 7.5-8" strokeLinecap="square" />
  </svg>
)

/** A lens over a sunburst: MNÉMO's hint. */
export const IconLens = ({ className }: P) => (
  <svg {...base} className={className}>
    <circle cx="7.5" cy="7.5" r="4.5" />
    <path d="M11 11l4.5 4.5" strokeLinecap="square" />
  </svg>
)

/** Two lines, short then shorter: easy-to-read text. */
export const IconFalc = ({ className }: P) => (
  <svg {...base} className={className}>
    <path d="M3 5h12M3 9h9M3 13h6" strokeLinecap="square" />
  </svg>
)

/** A brass horn speaker; waves when on, a cross when muted. */
export const IconSound = ({ on, className }: P & { on: boolean }) => (
  <svg {...base} className={className}>
    <path d="M2.5 7h3l4-3.5v11L5.5 11h-3z" strokeLinejoin="miter" />
    {on ? (
      <path d="M12 6.5a3.5 3.5 0 0 1 0 5M14 4.5a6.5 6.5 0 0 1 0 9" />
    ) : (
      <path d="M12 7l4 4M16 7l-4 4" strokeLinecap="square" />
    )}
  </svg>
)

/** Two dice faces at an angle: "Hasard total". */
export const IconDice = ({ className }: P) => (
  <svg {...base} className={className}>
    <rect x="2" y="5" width="9" height="9" transform="rotate(-12 6.5 9.5)" />
    <path d="M10 3.5l5.5 1.5-1.5 6" />
    <circle cx="5" cy="8" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="8" cy="11" r="0.9" fill="currentColor" stroke="none" />
  </svg>
)
