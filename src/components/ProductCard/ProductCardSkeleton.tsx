import { Skeleton } from '../Skeleton/Skeleton'
import styles from './ProductCard.module.scss'

export function ProductCardSkeleton({ layout = 'grid', presentation = 'full' }: {
  readonly layout?: 'grid' | 'list'
  readonly presentation?: 'full' | 'summary'
}) {
  return <article className={`${styles.card} ${styles.skeletonCard}`} data-layout={layout} data-presentation={presentation} aria-hidden="true">
    <Skeleton className={styles.media} shape="block" style={{ aspectRatio: layout === 'list' ? '1' : '4 / 3' }} />
    <div className={styles.body}>
      {presentation === 'full' && <Skeleton className={styles.meta} style={{ width: '55%' }} />}
      <Skeleton className={styles.title} />
      <Skeleton className={styles.price} />
      <Skeleton className={styles.rating} style={{ width: '45%' }} />
      {presentation === 'full' && <>
        <div className={styles.description}><Skeleton /><Skeleton /><Skeleton style={{ width: '70%' }} /></div>
        <Skeleton className={styles.availability} style={{ width: '40%' }} />
        <div className={styles.actions}>
          <Skeleton className={styles.compareAction} shape="block" style={{ width: '45%' }} />
          <Skeleton className={styles.addAction} shape="block" />
        </div>
      </>}
    </div>
  </article>
}
