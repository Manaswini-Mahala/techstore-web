import { Fragment, useEffect, useId, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/Button/Button'
import { Dialog } from '../../components/Dialog/Dialog'
import { ProductImage } from '../../components/ProductImage/ProductImage'
import { ProductPrice } from '../../components/ProductPrice/ProductPrice'
import type { PricePresentation } from '../../components/ProductPrice/ProductPrice'
import type { ProductDiscoveryState } from '../../domain/models/product-discovery'
import type { ProductSource } from '../../domain/models/product'
import { buildProductUrl } from '../../domain/utils/product-navigation.js'
import { comparisonSpecificationGroups } from './presentation'
import type { ComparisonProduct } from './presentation'
import styles from './ProductComparison.module.scss'

export interface ComparisonEntry {
  readonly product: ComparisonProduct
  readonly price: PricePresentation
}
export interface ProductComparisonProps {
  readonly entries: readonly ComparisonEntry[]
  readonly source: ProductSource
  readonly limit: number
  readonly status: ProductDiscoveryState['status']
  readonly desktop: boolean
  readonly open: boolean
  readonly fallbackFocusRef?: RefObject<HTMLElement | null>
  readonly onClose: () => void
  readonly onRemove: (id: string) => void
  readonly onClear: () => void
}

export function ProductComparison({ entries, source, limit, status, desktop, open, fallbackFocusRef, onClose, onRemove, onClear }: ProductComparisonProps) {
  const id = useId()
  const region = useRef<HTMLDivElement>(null)
  const section = useRef<HTMLElement>(null)
  const pendingFocus = useRef<number | null>(null)
  const wasOpen = useRef(open)
  const groups = useMemo(() => comparisonSpecificationGroups(entries.map(({ product }) => product)), [entries])
  const count = entries.length
  const description = `Select up to ${limit} products using Compare in the Product Listing.`
  const feedback = status === 'error'
    ? 'Comparison is unavailable until products can be loaded. Use the Product Listing to retry.'
    : status !== 'ready' ? 'Loading products for comparison...' : ''

  useEffect(() => {
    if (pendingFocus.current !== null) {
      const buttons = region.current?.querySelectorAll<HTMLButtonElement>('[data-remove-id]')
      const next = buttons?.[Math.min(pendingFocus.current, buttons.length - 1)]
      const target = next ?? (desktop ? section.current : fallbackFocusRef?.current)
      target?.focus({ preventScroll: true })
      pendingFocus.current = null
    }
    // The trigger disappears at the desktop breakpoint; move focus out of the
    // closing sheet to the corresponding scrollable comparison region.
    if (wasOpen.current && desktop) region.current?.focus({ preventScroll: true })
    wasOpen.current = open
  }, [entries, desktop, open, fallbackFocusRef])

  const table = count > 0 && (
    <>
      <div className={styles.content} ref={region} role="region" aria-label="Selected product comparison" tabIndex={0}>
        <table className={styles.table} style={{ minWidth: `${count * 220}px` }}>
          <caption className="ds-visually-hidden">Selected products and their attributes</caption>
          <thead><tr>{entries.map(({ product, price }, index) => (
            <th key={product.id} scope="col" id={`${id}-product-${index}`} aria-labelledby={`${id}-name-${index}`} data-product-id={product.id}>
              <div className={styles.identity}>
                <ProductImage src={product.image} alt={product.name} className={styles.media} />
                <h3 id={`${id}-name-${index}`} className={styles.name}>
                  <Link to={buildProductUrl(product.id, source)}>{product.name}</Link>
                </h3>
                <p className={styles.brand}>{product.brand?.trim() ? product.brand : 'Not available'}</p>
                <ProductPrice className={styles.price} price={price} />
                <Button variant="outline" data-remove-id={product.id} aria-label={`Remove ${product.name} from comparison`}
                  onClick={() => {
                    if (region.current?.contains(document.activeElement)) pendingFocus.current = index
                    onRemove(product.id)
                  }}>Remove</Button>
              </div>
            </th>
          ))}</tr></thead>
          {groups.map((group, groupIndex) => (
            <tbody key={group.name} data-section={group.name}>
              <tr className={styles.group}><th id={`${id}-group-${groupIndex}`} scope="rowgroup" colSpan={count}>
                <span className={styles.stickyLabel}>{group.name}</span>
              </th></tr>
              {group.rows.map((row, rowIndex) => (
                <Fragment key={row.key}>
                  <tr className={styles.label}><th id={`${id}-label-${groupIndex}-${rowIndex}`} scope="row" colSpan={count}>
                    <span className={styles.stickyLabel}>{row.label}</span>
                  </th></tr>
                  <tr data-attribute={row.key}>{row.values.map((value, index) => (
                    <td key={entries[index]!.product.id} data-product-id={entries[index]!.product.id}
                      headers={`${id}-product-${index} ${id}-group-${groupIndex} ${id}-label-${groupIndex}-${rowIndex}`}>{value}
                      {row.disclosures?.[index] && <small className={styles.disclosure}>{row.disclosures[index]}</small>}
                    </td>
                  ))}</tr>
                </Fragment>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      <Button variant="outline" onClick={() => {
        pendingFocus.current = 0
        onClear()
      }}>Clear Comparison</Button>
    </>
  )

  return (
    <section className={styles.comparison} ref={section} tabIndex={-1} aria-labelledby={`${id}-heading`} aria-busy={status === 'idle' || status === 'loading'}>
      <h2 id={`${id}-heading`} className={styles.heading}>Product Comparison</h2>
      {count > 0 ? <p className={styles.description}>{description}</p>
        : <p role="status">Select products to compare their features and specifications.</p>}
      {feedback && <p role="status">{feedback}</p>}
      {desktop ? table : (
        <Dialog open={open && count > 0} title="Product Comparison" size="sheet" headerStatus={`${count} of ${limit} selected`} onClose={onClose}>
          <p className={styles.description}>{description}</p>
          {table}
        </Dialog>
      )}
    </section>
  )
}
