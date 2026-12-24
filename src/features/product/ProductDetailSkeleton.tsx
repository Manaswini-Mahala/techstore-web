import { Skeleton } from '../../components/Skeleton/Skeleton'
import { RelatedProductsSkeleton } from './RelatedProducts'
import styles from './ProductDetail.module.scss'

export function ProductDetailSkeleton({ desktop }: { readonly desktop: boolean }) {
  const heading = <Skeleton className={styles.heading} />
  return <article className={styles.layout} data-product-status="loading" aria-busy="true">
    <h1 className="ds-visually-hidden">Product detail</h1>
    <p role="status" className="ds-visually-hidden">Loading product...</p>
    {!desktop && heading}
    <div className={styles.gallery} aria-hidden="true">
      <div className={styles.galleryLayout}>
        <div className={styles.stage}><Skeleton shape="block" /></div>
        <div className={styles.thumbnails}>
          {[0, 1].map(index => <Skeleton key={index} shape="block" style={{ width: 72, height: 72, flex: 'none' }} />)}
        </div>
      </div>
    </div>
    <div className={styles.information} aria-hidden="true">
      {desktop && heading}
      <Skeleton style={{ width: '40%' }} /><Skeleton style={{ width: '65%' }} />
      <Skeleton shape="block" />
      <div className={styles.highlights}><Skeleton shape="block" /><Skeleton shape="block" /></div>
      <Skeleton /><Skeleton /><Skeleton /><Skeleton style={{ width: '70%' }} />
    </div>
    <div className={styles.actions} aria-hidden="true">
      <Skeleton shape="block" style={{ width: '70%' }} /><Skeleton />
      <Skeleton shape="block" /><Skeleton shape="block" /><Skeleton shape="block" />
      <Skeleton /><Skeleton />
    </div>
    <div className={styles.lower} aria-hidden="true">
      <div><Skeleton shape="block" /><Skeleton /><Skeleton /><Skeleton /></div>
      <RelatedProductsSkeleton />
    </div>
  </article>
}
