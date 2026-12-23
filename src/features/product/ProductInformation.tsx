import { ProductPrice } from '../../components/ProductPrice/ProductPrice'
import type { PricePresentation } from '../../components/ProductPrice/ProductPrice'
import { Rating } from '../../components/Rating/Rating'
import { Availability } from '../../components/Availability/Availability'
import type { Product } from '../../domain/models/product'
import { availabilityPresentation, demonstrationDisclosure, hasDemonstration, specificationHighlights } from './presentation'
import styles from './ProductDetail.module.css'

export function ProductInformation({ product, price }: { readonly product: Readonly<Product>; readonly price: PricePresentation }) {
  const highlights = specificationHighlights(product)
  return <section className={styles.information} aria-label="Product information">
    {product.badge?.trim() && <p className={styles.badge}>{product.badge}</p>}
    {product.subtitle?.trim() && <p className={styles.subtitle}>{product.subtitle}</p>}
    <div className={styles.rating}>
      {product.rating !== undefined && <Rating value={product.rating} reviewCount={product.reviewCount} presentation="stars" />}
      {product.reviewCount !== undefined && <p>Review count: {product.reviewCount}</p>}
      <p className={styles.muted}>Reviews and review submission are not available yet.</p>
    </div>
    <Availability {...availabilityPresentation(product)} />
    <div role="status" aria-label="Product price"><ProductPrice price={price} size="detail" /></div>
    {highlights.length > 0 && <dl className={styles.highlights} aria-label="Product specification highlights">
      {highlights.map(({ key, label, value }) => <div key={key}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>}
    {(product.highlights ?? []).some((text) => text.trim()) && <ul className={styles.features} aria-label="Product highlights">
      {(product.highlights ?? []).filter((text) => text.trim()).slice(0, 3).map((text, index) => <li key={index}>{text}</li>)}
    </ul>}
    <dl className={styles.metadata}>
      {([['Brand', product.brand], ['Category', product.category], ['SKU', product.sku]] as const)
        .filter(([, value]) => value?.trim()).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    {product.description?.trim() && <p className={styles.description}>{product.description}</p>}
    {hasDemonstration(product) && <p className={styles.disclosure}>{demonstrationDisclosure}</p>}
  </section>
}
