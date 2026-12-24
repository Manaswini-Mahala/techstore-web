import { useEffect, useId, useState } from 'react'
import type { Ref } from 'react'
import { Button } from '../../components/Button/Button'
import { Rating } from '../../components/Rating/Rating'
import type { Product, ProductSource } from '../../domain/models/product'
import createReviewStorage, { validReview } from '../../domain/services/product-review-storage.js'
import { REVIEW_MAX_RATING, REVIEW_NAME_MAX_LENGTH, REVIEW_TEXT_MAX_LENGTH, SAVED_REVIEW_LIMIT } from '../../domain/constants/product-constants.js'
import styles from './ProductReviews.module.scss'

export type ReviewStorage = ReturnType<typeof createReviewStorage>
export interface ProductReviewsProps {
  readonly product: Readonly<Product>
  readonly source: ProductSource
  readonly storage?: ReviewStorage
  readonly headingRef?: Ref<HTMLHeadingElement>
}

function storageMessage(status: string) {
  if (status === 'full') return `You can save up to ${SAVED_REVIEW_LIMIT} reviews per product in this browser. Your draft has been kept.`
  if (status === 'invalid-data') return 'Saved reviews could not be read and have not been replaced. Your draft has been kept.'
  if (status === 'unavailable') return 'Your review could not be saved in this browser. Your draft has been kept.'
  return ''
}

export function ProductReviews({ product, source, storage: suppliedStorage, headingRef }: ProductReviewsProps) {
  const [defaultStorage] = useState(() => createReviewStorage())
  const storage = suppliedStorage ?? defaultStorage
  const [saved, setSaved] = useState(() => storage.read(source, product.id))
  const [feedback, setFeedback] = useState('')
  const [invalid, setInvalid] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<{ status: 'idle' | 'success' | 'error'; revision: number }>({ status: 'idle', revision: 0 })
  const id = useId()
  useEffect(() => {
    if (confirmation.status !== 'success') return
    const timer = setTimeout(() => setConfirmation(value => ({ ...value, status: 'idle' })), 900)
    return () => clearTimeout(timer)
  }, [confirmation])
  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key === null || event.key.startsWith('product-discovery.reviews.v1.')) {
        setSaved(storage.read(source, product.id))
        setFeedback('')
      }
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [storage, source, product.id])
  const supplied = (product.reviews ?? []).filter((review) => !review.demonstration
    && product.pdpContentProvenance?.kind !== 'demonstration')
  const message = storageMessage(saved.status) || feedback
  return <div className={styles.reviews}>
    {product.rating !== undefined && <section className={styles.summary} aria-label="Product rating">
      <h3>Product reviews</h3>
      <Rating value={product.rating} presentation="stars" />
    </section>}
    <p className={styles.notice}>Your reviews are saved in this browser only, not published or included in product ratings.</p>
    <form className={styles.form} aria-label="Write a review" noValidate onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const review = { name: String(data.get('name') ?? '').trim(), rating: Number(data.get('rating')), text: String(data.get('text') ?? '').trim() }
      const fields = ['name', 'rating', 'text'].map((name) =>
        event.currentTarget.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`))
      const firstInvalid = fields.find((field) => field && (!field.checkValidity() || (field.name !== 'rating' && !field.value.trim())))
      if (firstInvalid || !validReview(review)) {
        setInvalid(firstInvalid?.name ?? 'name')
        setConfirmation(value => ({ status: 'error', revision: value.revision + 1 }))
        setFeedback('Enter your name, select a rating and write a review.')
        firstInvalid?.focus()
        return
      }
      setInvalid(null)
      const result = storage.append(source, product.id, review)
      if (result.status !== 'success') {
        setFeedback(storageMessage(result.status))
        setConfirmation(value => ({ status: 'error', revision: value.revision + 1 }))
      }
      else {
        setSaved(storage.read(source, product.id))
        event.currentTarget.reset()
        setFeedback('Review saved in this browser.')
        setConfirmation(value => ({ status: 'success', revision: value.revision + 1 }))
      }
    }}>
      <h3 ref={headingRef} tabIndex={-1}>Write a review</h3>
      <fieldset className={styles.rating}>
        <legend className="ds-visually-hidden">Your rating</legend>
        <div className={styles.options}>
          {Array.from({ length: REVIEW_MAX_RATING }, (_, index) => <label key={index} className={styles.option}>
            <input type="radio" name="rating" value={index + 1} required aria-label={`${index + 1} ${index === 0 ? 'star' : 'stars'}`}
              aria-invalid={invalid === 'rating'} aria-describedby={`${id}-feedback`} />
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z" /></svg>
          </label>)}
        </div>
      </fieldset>
      <div>
        <label className="ds-visually-hidden" htmlFor={`${id}-name`}>Reviewer name</label>
        <input id={`${id}-name`} className="ds-control" name="name" required maxLength={REVIEW_NAME_MAX_LENGTH}
          placeholder="Enter your name" aria-invalid={invalid === 'name'} aria-describedby={`${id}-feedback`} />
      </div>
      <div>
        <label className="ds-visually-hidden" htmlFor={`${id}-text`}>Review</label>
        <textarea id={`${id}-text`} className="ds-control" name="text" required maxLength={REVIEW_TEXT_MAX_LENGTH}
          placeholder="Share your experience with this product" aria-invalid={invalid === 'text'} aria-describedby={`${id}-feedback`} />
      </div>
      <Button type="submit" status={confirmation.status}>Save review</Button>
      <p id={`${id}-feedback`} role="status" aria-atomic="true">{message}</p>
    </form>
    <div className={styles.list} aria-label="Product reviews">
      {supplied.map((review, index) => <article key={`supplied-${index}`} className={styles.review} data-review-origin="supplied">
        <h4>{review.author || 'Anonymous'}</h4><Rating value={review.rating} presentation="stars" /><p>{review.comment}</p>
      </article>)}
      {saved.reviews.map((review, index) => <article key={`local-${index}`} className={styles.review} data-review-origin="local">
        <h4>{review.name}</h4><Rating value={review.rating} presentation="stars" /><p>{review.text}</p>
      </article>)}
      {!supplied.length && !saved.reviews.length && <p>No reviews yet.</p>}
    </div>
  </div>
}
