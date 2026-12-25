import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { useProductCommerce } from '../../hooks/useProductCommerce'
import { CommerceStatus } from '../../components/CommerceStatus/CommerceStatus'
import { Button } from '../../components/Button/Button'
import { prepareProductPrice } from '../../components/ProductPrice/presentation'
import { normalizeCartVariantId, selectAddCapacity, selectProductCartQuantity } from '../../domain/selectors/cart-selectors.js'
import { selectCommerceReadiness } from '../../domain/selectors/commerce-selectors.js'
import { commerceNotice } from '../../domain/config/commerce.js'
import { selectRelatedProducts } from '../../domain/selectors/related-product-selectors.js'
import { createProductDetail } from './create-product-detail'
import { ProductGallery } from './ProductGallery'
import { ProductInformation } from './ProductInformation'
import { ProductActions } from './ProductActions'
import { ProductVariants } from './ProductVariants'
import { ProductTabs } from './ProductTabs'
import type { ProductTabsHandle } from './ProductTabs'
import { RelatedProducts } from './RelatedProducts'
import { ProductDetailSkeleton } from './ProductDetailSkeleton'
import { productDetailMessage } from './presentation'
import styles from './ProductDetail.module.scss'
import { buildPurchaseUrl } from '../../domain/utils/product-navigation.js'

export function ProductDetailPage() {
  const location = useLocation()
  return <ProductDetail key={`${location.pathname}${location.search}`} url={`${location.pathname}${location.search}`} />
}

function ProductDetail({ url }: { readonly url: string }) {
  const runtime = useRuntime()
  const [detail] = useState(() => createProductDetail(runtime, url))
  const snapshot = useExternalStore(detail)
  const interactionScope = useMemo(() => [snapshot.variantRevision, snapshot.product], [snapshot.variantRevision, snapshot.product])
  const interaction = useProductCommerce(snapshot.appState, interactionScope)
  const tabs = useRef<ProductTabsHandle>(null)
  const [desktop, setDesktop] = useState(() => matchMedia(`(min-width: ${styles.desktopBreakpoint})`).matches)
  const related = useMemo(() => snapshot.product
    ? selectRelatedProducts(snapshot.product, snapshot.appState.products, 6) : [], [snapshot.product, snapshot.appState.products])

  useEffect(() => {
    const media = matchMedia(`(min-width: ${styles.desktopBreakpoint})`)
    const update = () => setDesktop(media.matches)
    media.addEventListener('change', update)
    update()
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    detail.connect()
    return () => detail.dispose()
  }, [detail])

  const message = productDetailMessage(snapshot)
  if (snapshot.status === 'loading') return <ProductDetailSkeleton desktop={desktop} />
  if (snapshot.status !== 'ready' && snapshot.status !== 'configuration-required') return <section>
    <h1>Product detail</h1>
    <p role={snapshot.status === 'loading-error' ? 'alert' : 'status'}>{message}</p>
    {snapshot.status === 'loading-error' && <Button variant="outline" onClick={() => { void detail.retry() }}>Try again</Button>}
  </section>

  const product = snapshot.product
  const commerce = selectCommerceReadiness(snapshot.appState)
  const variantId = product ? normalizeCartVariantId(snapshot.catalogueProduct, snapshot.selectedSkuId ?? undefined) : undefined
  const capacity = product && snapshot.canPurchase ? selectAddCapacity(snapshot.appState, snapshot.catalogueProduct, variantId) : 0
  const addKey = `add:${snapshot.catalogueProduct.id}`
  const wishlistKey = `wishlist:${snapshot.catalogueProduct.id}`
  const heading = <h1 className={styles.heading}>{product?.name ?? snapshot.catalogueProduct.name}</h1>
  return <article className={styles.layout} data-product-status={snapshot.status} data-variant-revision={snapshot.variantRevision}>
    {!desktop && heading}
    {product ? <>
      <ProductGallery product={product} />
      <ProductInformation product={product} price={prepareProductPrice(product, snapshot.pricing, runtime.formatMoney, variantId)}
        heading={desktop ? heading : undefined} onReview={() => tabs.current?.openReviews()}>
        <ProductVariants variants={snapshot} onSelect={detail.selectVariant} />
      </ProductInformation>
    </> : <div className={styles.information}>
      {desktop && heading}
      <p role="status">{message}</p>
      <ProductVariants variants={snapshot} onSelect={detail.selectVariant} />
    </div>}
    <ProductActions key={snapshot.catalogueProduct.id} product={product} variants={snapshot} showDemonstrationNotice={false}
      canMutate={commerce.canMutate} capacity={capacity}
      inCart={commerce.ready && commerce.mode !== 'blocked' ? selectProductCartQuantity(snapshot.appState.cart, snapshot.catalogueProduct.id) : null}
      wishlisted={commerce.ready && commerce.mode !== 'blocked' && snapshot.appState.wishlistIds.includes(snapshot.catalogueProduct.id)}
      adding={interaction.status(addKey) === 'pending'} wishing={interaction.status(wishlistKey) === 'pending'}
      addStatus={interaction.status(addKey)} wishlistStatus={interaction.status(wishlistKey)}
      buyCapacity={runtime.configuration.features.paymentUi && product?.stock !== undefined ? product.stock : 0}
      onBuyNow={runtime.configuration.features.paymentUi ? (quantity) => {
        if (!product || !snapshot.canPurchase || !commerce.canMutate) return
        void runtime.access.navigate(buildPurchaseUrl('checkout', snapshot.route.source, {
          productId: product.id, quantity, ...(variantId === undefined ? {} : { variantId }),
        }))
      } : undefined}
      onAdd={(quantity) => {
        if (!product || !snapshot.canPurchase || !commerce.canMutate) return
        void interaction.run(addKey, () => runtime.commerce.addToCart(product.id, quantity, variantId), commerceNotice('add', product.name).message)
      }}
      onWishlist={() => {
        if (!product || !commerce.canMutate) return
        const selected = !snapshot.appState.wishlistIds.includes(product.id)
        void interaction.run(wishlistKey, () => runtime.commerce.setWishlistSelected(product.id, selected),
          commerceNotice(selected ? 'wishlist-add' : 'wishlist-remove', product.name).message)
      }} />
    <CommerceStatus commerce={snapshot.appState.commerce} message={interaction.message}
      onRetryAccess={runtime.retryCommerce}
      onRecover={() => { void interaction.run('recover', runtime.commerce.recoverCommerce, 'Operation checked.') }}
      onRefresh={() => { void interaction.run('refresh', runtime.commerce.refreshCommerce, 'Account items refreshed.') }}
      onRetryMerge={() => { void interaction.run('merge', runtime.commerce.retryGuestMerge, 'Guest cart merge checked.') }} />
    <div className={styles.lower}>
      <ProductTabs ref={tabs} product={product} source={snapshot.route.source} revision={snapshot.variantRevision} showDemonstrationNotice={false} />
      {product && <RelatedProducts products={related} source={snapshot.route.source}
        actionsFor={interaction.actionsFor}
        priceFor={(relatedProduct) => prepareProductPrice(relatedProduct, snapshot.pricing, runtime.formatMoney)} />}
    </div>
  </article>
}
