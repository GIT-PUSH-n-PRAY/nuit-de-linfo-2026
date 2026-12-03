import type { ReactNode } from 'react'
import type { Card } from '../core/schema'
import { THEME_LABEL } from '../core/themes'
import styles from './CatalogueCard.module.css'

type Props = {
  card: Pick<Card, 'year' | 'theme' | 'title' | 'summary' | 'inventor' | 'place'>
  slot?: 'A' | 'B' | 'C'
  /** Replaces the summary (the FALC version). */
  text?: string
  /** "label" while betting (phrasing content only), "article" once revealed. */
  as?: 'label' | 'article'
  htmlFor?: string
  verdict?: 'fake' | 'real'
  mine?: boolean
  footer?: ReactNode
  titleId?: string
}

/**
 * A museum catalogue card: slot letter, year plaque, theme, serif title,
 * credit line in small caps. Real and fake cards look identical until the reveal.
 */
export function CatalogueCard({ card, slot, text, as = 'article', htmlFor, verdict, mine, footer, titleId }: Props) {
  const Title = as === 'label' ? 'span' : 'h3'
  const inner = (
    <>
      <span className={styles.top}>
        {slot && <span className={styles.slot}>{slot}</span>}
        <span className={`num ${styles.plaque}`}>{card.year}</span>
        <span className={styles.theme}>{THEME_LABEL[card.theme]}</span>
      </span>
      <Title className={styles.title} id={titleId}>
        {card.title}
      </Title>
      <span className={styles.summary} aria-live={as === 'label' ? 'polite' : undefined}>
        {text ?? card.summary}
      </span>
      <span className={styles.credit}>
        {card.inventor} · {card.place}
      </span>
      {mine && <span className={styles.mine}>Votre choix</span>}
    </>
  )
  if (as === 'label') {
    return (
      <label className={styles.card} htmlFor={htmlFor}>
        {inner}
      </label>
    )
  }
  return (
    <article className={styles.card} data-verdict={verdict}>
      {inner}
      {footer}
    </article>
  )
}
