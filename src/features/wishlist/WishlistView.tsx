import { useId } from 'react'
import { Link } from 'react-router-dom'
import type { ReactNode, RefObject } from 'react'
import type { Product, ProductSource } from '../../domain/models/product'
import type { PricePresentation } from '../../components/ProductPrice/ProductPrice'
import { wishlistLabels, wishlistSorts } from '../../domain/config/wishlist.js'
import { buildProductUrl } from '../../domain/utils/product-navigation.js'
import { Button } from '../../components/Button/Button'
import { ProductCard } from '../../components/ProductCard/ProductCard'
import { ProductCardSkeleton } from '../../components/ProductCard/ProductCardSkeleton'
import styles from './WishlistView.module.scss'

export type WishlistSort = (typeof wishlistSorts)[number]
export interface WishlistItem {
  readonly id: string
  readonly product: Readonly<Product> | null
  readonly price: PricePresentation
  readonly canAdd: boolean
  readonly canRemove: boolean
}
export interface WishlistViewProps {
  readonly source: ProductSource
  readonly rows: readonly WishlistItem[]
  readonly total: number
  readonly status: 'ready' | 'loading' | 'unavailable'
  readonly search: string
  readonly sort: WishlistSort
  readonly sharing: boolean
  readonly canShare: boolean
  readonly pricesUnavailable?: boolean
  readonly notice?: ReactNode
  readonly headingRef?: RefObject<HTMLHeadingElement | null>
  readonly pending: (id: string, action: 'add' | 'remove') => boolean
  readonly addStatus?: (id: string) => 'idle' | 'pending' | 'success' | 'error'
  readonly onSearch: (value: string) => void
  readonly onSort: (value: WishlistSort) => void
  readonly onShare: () => void
  readonly onRetry: () => void
  readonly onAdd: (id: string) => void
  readonly onRemove: (id: string) => void
}
export function WishlistView({ source, rows, total, status, search, sort, sharing, canShare, pricesUnavailable, notice, headingRef,
  pending, addStatus, onSearch, onSort, onShare, onRetry, onAdd, onRemove }: WishlistViewProps) {
  const id = useId()
  const ready = status === 'ready'
  return <section className={styles.page} aria-labelledby={`${id}-title`}>
    <header className={styles.header}>
      <div><h1 id={`${id}-title`} tabIndex={-1} ref={headingRef}>Wishlist</h1><p>Keep your favourite products in one place.</p></div>
      <Link to={source === 'local' ? '/local/' : '/'}>Continue shopping</Link>
    </header>
    <div className={styles.toolbar}>
      <div className={styles.search}><label htmlFor={`${id}-search`}>{wishlistLabels.search}</label>
        <input type="search" id={`${id}-search`} value={search} placeholder={wishlistLabels.placeholder} disabled={!ready}
          onChange={(event) => onSearch(event.target.value)} /></div>
      <div><label htmlFor={`${id}-sort`}>{wishlistLabels.sort}</label>
        <select id={`${id}-sort`} value={sort} disabled={!ready} onChange={(event) => {
          const value = wishlistSorts.find((candidate) => candidate === event.target.value)
          if (!value) throw new TypeError('Invalid Wishlist sort.')
          onSort(value)
        }}>{wishlistSorts.map((value) => <option key={value} value={value}>{wishlistLabels[value]}</option>)}</select></div>
      <Button variant="outline" loading={sharing} loadingLabel="Sharing..." disabled={!ready || !canShare} onClick={onShare}>{wishlistLabels.share}</Button>
    </div>
    {notice}
    <div aria-busy={status === 'loading'}>
      {status === 'loading' ? <>
        <p role="status" className="ds-visually-hidden">{wishlistLabels.loading}</p>
        <ul className={styles.products} aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <li key={index}><ProductCardSkeleton /></li>)}</ul>
      </> : status === 'unavailable' ? <div className={styles.empty}><p role="alert">{wishlistLabels.unavailable}</p><Button variant="outline" onClick={onRetry}>{wishlistLabels.retry}</Button></div> : <>
        <p role="status">{rows.length} of {total} saved items shown.</p>
        {pricesUnavailable && <div><p role="alert">{wishlistLabels.pricesUnavailable}</p><Button variant="outline" onClick={onRetry}>{wishlistLabels.retry}</Button></div>}
        {!rows.length ? <div className={styles.empty}><p role="status">{total ? wishlistLabels.noResults : wishlistLabels.empty}</p>
          {!!search && <Button variant="quiet" onClick={() => onSearch('')}>Clear search</Button>}</div> :
          <ul className={styles.products} aria-label="Saved products">{rows.map((row, index) => <li key={row.id}>
            {row.product ? <ProductCard product={row.product} destination={{ to: buildProductUrl(row.id, source) }}
              headingLevel={2} imageLoading={index < 2 ? 'eager' : 'lazy'} price={row.price}
              availability={{ status: row.product.availability === false || row.product.stock === 0 ? 'unavailable'
                : row.product.availability === true || row.product.stock !== undefined ? 'available' : 'unknown' }}
              actions={{
                add: { disabled: !row.canAdd || pending(row.id, 'remove'), pending: pending(row.id, 'add'), status: addStatus?.(row.id), onActivate: () => onAdd(row.id) },
                wishlist: { selected: true, disabled: !row.canRemove || pending(row.id, 'add'), pending: pending(row.id, 'remove'), onActivate: () => onRemove(row.id) },
              }} /> : <article className={styles.missing}>
              <h2>{wishlistLabels.missingTitle} ({row.id})</h2><p>{wishlistLabels.missing}</p>
              <Button variant="outline" disabled={!row.canRemove} loading={pending(row.id, 'remove')} onClick={() => onRemove(row.id)}>{wishlistLabels.remove}</Button>
            </article>}
          </li>)}</ul>}
      </>}
    </div>
  </section>
}
