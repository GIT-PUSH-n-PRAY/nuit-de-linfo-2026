import styles from './CardBack.module.css'

/** Face-down memory card, shown before MNÉMO deals. Decorative. */
export function CardBack({ slot }: { slot: 'A' | 'B' | 'C' }) {
  return (
    <div className={styles.card} aria-hidden="true">
      <svg viewBox="0 0 200 280" className={styles.art} focusable="false">
        <rect x="8" y="8" width="184" height="264" className={styles.frame} />
        <rect x="16" y="16" width="168" height="248" className={styles.frameIn} />
        <g transform="translate(100 150)">
          {Array.from({ length: 13 }, (_, i) => (
            <line key={i} x1="0" y1="0" x2="0" y2="-92" transform={`rotate(${-72 + i * 12})`} className={styles.ray} />
          ))}
          <path d="M-60 0A60 60 0 0 1 60 0Z" className={styles.sun} />
          <line x1="-84" y1="0" x2="84" y2="0" className={styles.horizon} />
        </g>
        <text x="100" y="232" className={styles.slot}>
          {slot}
        </text>
      </svg>
    </div>
  )
}
