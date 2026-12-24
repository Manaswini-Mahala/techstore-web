import { ProductPrice } from '../../components/ProductPrice/ProductPrice'
import type { PricePresentation } from '../../components/ProductPrice/ProductPrice'
import { Rating } from '../../components/Rating/Rating'
import { ProductIcon } from '../../components/ProductContent/ProductIcon'
import { Button } from '../../components/Button/Button'
import { contentDisclosure } from '../../components/ProductContent/presentation'
import type { Product } from '../../domain/models/product'
import { demonstrationDisclosure, hasDemonstration, specificationHighlights } from './presentation'
import styles from './ProductDetail.module.scss'

interface ProductInformationProps {
  readonly product: Readonly<Product>
  readonly price: PricePresentation
  readonly onReview?: () => void
  readonly heading?: ReactNode
  readonly children?: ReactNode
}

export function ProductInformation({ product, price, onReview, heading, children }: ProductInformationProps) {
  const highlights = specificationHighlights(product)
  return <section className={styles.information} aria-label="Product information">
    {product.badge?.trim() && <p className={styles.badge}>{product.badge}</p>}
    {heading}
    {product.subtitle?.trim() && <p className={styles.subtitle}>{product.subtitle}</p>}
    <div className={styles.rating}>
      {product.rating !== undefined && <Rating value={product.rating} reviewCount={product.reviewCount} showReviewCount={false} />}
      {product.rating !== undefined && onReview && <span className={styles.ratingSeparator} aria-hidden="true" />}
      {onReview ? <Button variant="quiet" className={styles.reviewAction} onClick={onReview}>Write a review</Button>
        : <p className={styles.muted}>Review form is not available on this page.</p>}
      {product.reviewCount !== undefined && <p>{product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}</p>}
    </div>
    <div className={styles.priceRow} role="status" aria-label="Product price"><ProductPrice price={price} size="detail" /></div>
    {children}
    {highlights.length > 0 && <dl className={styles.highlights} aria-label="Product specification highlights">
      {highlights.map(({ key, label, value }) => {
        const disclosure = product.specificationHighlights ? null : contentDisclosure(product.pdpContentOrigins?.specifications?.[key])
        return <div key={key}><dt><ProductIcon kind={key} /><span>{label}</span></dt><dd>{value}
          {disclosure && <small className={styles.disclosure}>{disclosure}</small>}
        </dd></div>
      })}
    </dl>}
    {(product.highlights ?? []).some((text) => text.trim()) && <ul className={styles.features} aria-label="Product highlights">
      {(product.highlights ?? []).filter((text) => text.trim()).slice(0, 3).map((text, index) => <li key={index}><ProductIcon kind="check" />{text}</li>)}
    </ul>}
    <dl className={styles.metadata}>
      {([['Brand', product.brand], ['Category', product.category], ['SKU', product.sku]] as const)
        .filter(([, value]) => value?.trim()).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    {product.description?.trim() && <><p className={styles.description}>{product.description}</p>
      {contentDisclosure(product.pdpContentOrigins?.description) && <p className={styles.disclosure}>{contentDisclosure(product.pdpContentOrigins?.description)}</p>}
    </>}
    {hasDemonstration(product) && <p className={styles.disclosure}>{demonstrationDisclosure}</p>}
  </section>
}
import type { ReactNode } from 'react'
