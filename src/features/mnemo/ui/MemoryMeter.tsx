import { useEffect, useRef, useState } from 'react'
import { memoryLevel, memoryWords } from '../core/memory'
import styles from './MemoryMeter.module.css'

const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const

/**
 * "Mémoire de 2046": fades after 90 s without any action, comes back at the
 * first one. Cosmetic only: it never costs a chip. Checks every 5 s (no rAF).
 */
export function MemoryMeter() {
  const last = useRef(0)
  const [level, setLevel] = useState(1)

  useEffect(() => {
    last.current = Date.now()
    const wake = () => {
      last.current = Date.now()
      setLevel(1)
    }
    for (const ev of ACTIVITY) window.addEventListener(ev, wake, { passive: true })
    // greenskill-ok GS-JS-03: every 5 s, and sets state only when the level changes
    const id = setInterval(() => {
      const next = Math.round(memoryLevel(Date.now() - last.current) * 100) / 100
      setLevel((l) => (l === next ? l : next))
    }, 5000)
    return () => {
      for (const ev of ACTIVITY) window.removeEventListener(ev, wake)
      clearInterval(id)
    }
  }, [])

  const pct = Math.round(level * 100)
  return (
    <div className={styles.meter} data-fading={level < 1 ? 'true' : 'false'}>
      <span id="memoire-label" className={styles.label}>
        Mémoire de 2046
      </span>
      <div
        role="meter"
        aria-labelledby="memoire-label"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={`${memoryWords(level)}, ${pct} %`}
        className={styles.track}
      >
        <span className={styles.fill} style={{ transform: `scaleX(${level})` }} />
      </div>
      <span className={styles.words} aria-hidden="true">
        {level < 1 ? 'Vos souvenirs s’effacent. Jouez pour les raviver.' : memoryWords(level)}
      </span>
    </div>
  )
}
