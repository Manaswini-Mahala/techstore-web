import { REVIEW_MAX_RATING } from '../../domain/constants/product-constants.js'
import styles from './Rating.module.css'

export interface RatingProps {
  readonly value?: number
  readonly reviewCount?: number
  readonly presentation?: 'compact' | 'stars'
}

export function Rating({ value, reviewCount, presentation = 'compact' }: RatingProps) {
  if (value === undefined) return <span className={styles.rating}>Not rated</span>
  if (!Number.isFinite(value) || value < 0 || value > REVIEW_MAX_RATING) {
    throw new RangeError(`Rating must be between 0 and ${REVIEW_MAX_RATING}.`)
  }
  if (reviewCount !== undefined && (!Number.isSafeInteger(reviewCount) || reviewCount < 0)) {
    throw new RangeError('Review count must be a nonnegative safe integer.')
  }

  const countText = reviewCount === undefined ? '' : `, ${reviewCount} ${reviewCount === 1 ? 'review' : 'reviews'}`
  const stars = presentation === 'compact' ? 1 : REVIEW_MAX_RATING

  return (
    <span className={styles.rating} role="img" aria-label={`Rating: ${value} out of ${REVIEW_MAX_RATING}${countText}`}>
      <span className={styles.stars} aria-hidden="true">
        {Array.from({ length: stars }, (_, index) => {
          const fill = presentation === 'compact' ? 100 : Math.max(0, Math.min(1, value - index)) * 100
          return (
            <span
              key={index}
              className={styles.star}
              style={{ background: `linear-gradient(90deg, var(--ds-color-action-primary) ${fill}%, var(--ds-color-divider) ${fill}%)` }}
            />
          )
        })}
      </span>
      <span aria-hidden="true">{value}</span>
      {reviewCount !== undefined && <span className={styles.count} aria-hidden="true">({reviewCount})</span>}
    </span>
  )
}
