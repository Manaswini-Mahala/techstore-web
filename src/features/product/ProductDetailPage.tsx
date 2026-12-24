import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { Button } from '../../components/Button/Button'
import { prepareProductPrice } from '../../components/ProductPrice/presentation'
import { normalizeCartVariantId, selectAddCapacity, selectProductCartQuantity } from '../../domain/selectors/cart-selectors.js'
import { selectCommerceReadiness } from '../../domain/selectors/commerce-selectors.js'
import { commerceNotice } from '../../domain/config/commerce.js'
import createCommerceInteraction, { commerceInteractionScope } from '../../domain/utils/commerce-interaction.js'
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

interface InteractionScope {
  readonly scope: readonly unknown[]
}
interface Feedback extends InteractionScope { readonly message: string }
interface PendingInteraction extends InteractionScope { readonly adding: boolean; readonly wishing: boolean }

export function ProductDetailPage() {
  const location = useLocation()
  return <ProductDetail key={`${location.pathname}${location.search}`} url={`${location.pathname}${location.search}`} />
}

function ProductDetail({ url }: { readonly url: string }) {
  const runtime = useRuntime()
  const [detail] = useState(() => createProductDetail(runtime, url))
  const snapshot = useExternalStore(detail)
  const interaction = useRef<ReturnType<typeof createCommerceInteraction> | null>(null)
  const [pending, setPending] = useState<PendingInteraction | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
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
    let active = true
    const getScope = () => {
      const current = detail.getSnapshot()
      return [...commerceInteractionScope(runtime.state.getState()), current.variantRevision, current.product]
    }
    const commands = createCommerceInteraction({
      isCurrent: () => active,
      getScope,
      changed: () => setPending({
        scope: getScope(), adding: commands.isPending('add'), wishing: commands.isPending('wishlist'),
      }),
      toast: { show: ({ message }) => {
        setFeedback({ message, scope: getScope() })
      } },
    })
    interaction.current = commands
    return () => {
      active = false
      commands.dispose()
      interaction.current = null
      detail.dispose()
    }
  }, [detail, runtime])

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
  const scope = [...commerceInteractionScope(snapshot.appState), snapshot.variantRevision, product]
  const isCurrent = (value: InteractionScope | null) => value?.scope.every((part, index) => part === scope[index]) === true
  const visibleFeedback = isCurrent(feedback) ? feedback?.message : ''
  const currentPending = isCurrent(pending) ? pending : null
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
      adding={currentPending?.adding ?? false} wishing={currentPending?.wishing ?? false}
      onAdd={(quantity) => {
        if (!product || !snapshot.canPurchase || !commerce.canMutate) return
        void interaction.current?.run('add', () => runtime.commerce.addToCart(product.id, quantity, variantId), { notice: commerceNotice('add', product.name) })
      }}
      onWishlist={() => {
        if (!product || !commerce.canMutate) return
        const selected = !snapshot.appState.wishlistIds.includes(product.id)
        void interaction.current?.run('wishlist', () => runtime.commerce.setWishlistSelected(product.id, selected), {
          notice: commerceNotice(selected ? 'wishlist-add' : 'wishlist-remove', product.name),
        })
      }} />
    {visibleFeedback && <p role="status">{visibleFeedback}</p>}
    <div className={styles.lower}>
      <ProductTabs ref={tabs} product={product} source={snapshot.route.source} revision={snapshot.variantRevision} showDemonstrationNotice={false} />
      {product && <RelatedProducts products={related} source={snapshot.route.source}
        priceFor={(relatedProduct) => prepareProductPrice(relatedProduct, snapshot.pricing, runtime.formatMoney)} />}
    </div>
  </article>
}
