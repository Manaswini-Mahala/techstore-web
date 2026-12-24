import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useAppState } from '../../hooks/useAppState'
import { usePricingState } from '../../hooks/usePricingState'
import { Button } from '../../components/Button/Button'
import { discoveryDesktopMedia } from '../../domain/config/product-discovery.js'
import { selectProducts } from '../../domain/selectors/product-selectors.js'
import { commerceFailureMessage, commerceMessages, commerceNotice } from '../../domain/config/commerce.js'
import type { ProductFilters } from '../../domain/models/product-discovery'
import type { Product } from '../../domain/models/product'
import type { CommerceInteractionResult } from '../../domain/models/commerce'
import { DiscoveryToolbar } from './DiscoveryToolbar'
import { DiscoveryMobileActions } from './DiscoveryMobileActions'
import { ProductResults } from './ProductResults'
import { SearchFilters } from './SearchFilters'
import { Pagination } from './Pagination'
import { ProductComparison } from '../comparison/ProductComparison'
import { prepareProductPrice } from '../../components/ProductPrice/presentation'
import { appliedFilterChips, catalogueFacets, discoveryPresentation, resultCriteria } from './presentation'
import styles from './Discovery.module.scss'

interface ResultWindow {
  criteria: string
  catalogue: readonly Product[]
  desktop: boolean
  page: number
  visible: number
}

export function DiscoveryPage() {
  const runtime = useRuntime()
  const app = useAppState()
  const prices = usePricingState()
  const [desktop, setDesktop] = useState(() => window.matchMedia(discoveryDesktopMedia).matches)
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  const [overlay, setOverlay] = useState<'sort' | 'filters' | 'comparison' | null>(null)
  const [feedback, setFeedback] = useState('')
  const criteria = resultCriteria(app)
  const [windowState, setWindowState] = useState<ResultWindow>({
    criteria, catalogue: app.products, desktop, page: 1, visible: discoveryPresentation.mobileBatchSize,
  })
  const sentinel = useRef<HTMLDivElement>(null)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const facets = useMemo(() => catalogueFacets(app.products), [app.products])
  const { products: catalogue, searchQuery, selectedCategories, selectedBrands, selectedAvailability, minPrice, maxPrice, sort } = app
  const products = useMemo(() => selectProducts({
    products: catalogue, searchQuery, selectedCategories, selectedBrands, selectedAvailability, minPrice, maxPrice, sort,
  }), [catalogue, searchQuery, selectedCategories, selectedBrands, selectedAvailability, minPrice, maxPrice, sort])
  const pageCount = Math.max(1, Math.ceil(products.length / discoveryPresentation.desktopPageSize))

  // Reset during reconciliation, not after paint: no frame shows a stale page
  // for new criteria, catalogue contents or a changed responsive mode.
  if (windowState.criteria !== criteria || windowState.catalogue !== app.products || windowState.desktop !== desktop) {
    setWindowState({ criteria, catalogue: app.products, desktop, page: 1, visible: discoveryPresentation.mobileBatchSize })
  }
  const page = Math.min(windowState.page, pageCount)
  const offset = desktop ? (page - 1) * discoveryPresentation.desktopPageSize : 0
  const end = Math.min(products.length, desktop ? offset + discoveryPresentation.desktopPageSize : windowState.visible)
  const shown = products.slice(offset, end)
  const hasMore = !desktop && app.status === 'ready' && end < products.length
  if (overlay !== null && (desktop || app.status !== 'ready' || (overlay === 'comparison' && !app.comparisonIds.length))) setOverlay(null)
  const comparisonEntries = useMemo(() => app.status !== 'ready' ? [] : app.comparisonIds.flatMap((id) => {
    const product = app.products.find((candidate) => candidate.id === id)
    return product ? [{ product, price: prepareProductPrice(product, prices, runtime.formatMoney) }] : []
  }), [app.status, app.comparisonIds, app.products, prices, runtime])
  const applyFilters = useCallback((changes: Partial<ProductFilters>) => { runtime.state.applyFilters(changes) }, [runtime])
  const clearFilters = useCallback(() => { runtime.state.clearFilters() }, [runtime])
  const loadMore = useCallback(() => {
    setWindowState((previous) => ({ ...previous, visible: previous.visible + discoveryPresentation.mobileBatchSize }))
  }, [])

  useEffect(() => {
    const media = window.matchMedia(discoveryDesktopMedia)
    const update = () => setDesktop(media.matches)
    media.addEventListener('change', update)
    update()
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const element = sentinel.current
    if (!hasMore || !element || typeof IntersectionObserver !== 'function') return
    let active = true
    const observer = new IntersectionObserver((entries) => {
      if (!active || !entries.some((entry) => entry.isIntersecting)) return
      active = false
      observer.disconnect()
      loadMore()
    }, { rootMargin: '0px 0px 400px 0px', threshold: 0 })
    observer.observe(element)
    return () => { active = false; observer.disconnect() }
  }, [hasMore, end, criteria, loadMore])

  function reportFailure(error: unknown) {
    setFeedback(error instanceof Error ? error.message : 'The requested operation is unavailable.')
  }
  function retryProducts() {
    setFeedback('')
    void runtime.state.initialize().catch((error) => {
      console.error('Product loading failed.', error)
      if (runtime.state.getState().status !== 'error') setFeedback('Products could not be loaded. Please try again.')
    })
  }
  function reportCommerce(result: CommerceInteractionResult, message: string) {
    if (result.outcome === 'uncertain') setFeedback(commerceMessages.uncertain)
    else if (result.outcome === 'rejected') setFeedback(commerceFailureMessage(result.code))
    else {
      const suffix = result.refresh === 'failed' ? commerceMessages.refreshSuffix
        : result.durability === 'session-only' ? commerceMessages.sessionOnly : ''
      setFeedback(message + suffix)
    }
  }
  const copy = runtime.configuration.pages.discovery[runtime.configuration.catalogue.source]
  return (
    <section className={styles.discovery} data-comparing={app.comparisonIds.length > 0} aria-labelledby="discovery-heading">
      <header className={styles.intro}>
        <h1 id="discovery-heading" ref={resultsHeading} tabIndex={-1}>{copy.heading}</h1>
        <p>{copy.description}</p>
      </header>
      <div className={styles.columns}>
        <SearchFilters filters={app} facets={facets} desktop={desktop} ready={app.status === 'ready'}
          dialogOpen={overlay === 'filters'} onCloseDialog={() => setOverlay((current) => current === 'filters' ? null : current)}
          onFilters={applyFilters} onClear={clearFilters} />
        <div className={styles.results} aria-busy={app.status === 'idle' || app.status === 'loading'}>
          <DiscoveryToolbar count={products.length} start={products.length ? offset + 1 : 0} end={end}
            ready={app.status === 'ready'} sort={app.sort} layout={layout} desktop={desktop}
            onSort={runtime.state.setSort} onLayout={setLayout} />
          <p role="status">{app.comparisonIds.length} of {app.comparisonLimit} selected for comparison.</p>
          {feedback && <p role="alert">{feedback}</p>}
          <ProductResults products={shown} snapshot={app} prices={prices} formatMoney={runtime.formatMoney}
            loadingCount={desktop ? discoveryPresentation.desktopPageSize : discoveryPresentation.mobileBatchSize}
            source={runtime.configuration.catalogue.source} layout={layout}
            onRetry={retryProducts}
            onCompare={(id, selected) => {
              setFeedback('')
              try { runtime.state.setComparisonSelected(id, selected) } catch (error) { reportFailure(error) }
            }}
            onAdd={(product) => {
              void runtime.commerce.addToCart(product.id, 1)
                .then((result) => reportCommerce(result, commerceNotice('add', product.name).message)).catch(reportFailure)
            }}
            onWishlist={(id, selected) => {
              void runtime.commerce.setWishlistSelected(id, selected)
                .then((result) => reportCommerce(result, selected ? commerceMessages.wishlistAdded : commerceMessages.wishlistRemoved)).catch(reportFailure)
            }} />
          {desktop && app.status === 'ready' && <Pagination page={page} pageCount={pageCount} onChange={(next) => {
            setWindowState({ ...windowState, page: next })
            resultsHeading.current?.focus({ preventScroll: true })
          }} />}
          {!desktop && app.status === 'ready' && products.length > 0 && (
            <div className={styles.progress}>
              {hasMore ? (
                <>
                  <div ref={sentinel} aria-hidden="true" />
                  <Button variant="outline" onClick={loadMore}>Load more products</Button>
                </>
              ) : <p>You have reached the end of the products.</p>}
              <p role="status">{end} of {products.length} products shown.</p>
            </div>
          )}
        </div>
      </div>
      <ProductComparison entries={comparisonEntries} source={runtime.configuration.catalogue.source} limit={app.comparisonLimit} status={app.status} desktop={desktop}
        open={overlay === 'comparison'} onClose={() => setOverlay((current) => current === 'comparison' ? null : current)} fallbackFocusRef={resultsHeading}
        onRemove={(id) => { runtime.state.setComparisonSelected(id, false) }} onClear={runtime.state.clearComparison} />
      {!desktop && (
        <DiscoveryMobileActions sort={app.sort} ready={app.status === 'ready'} onSort={runtime.state.setSort}
          filterCount={appliedFilterChips(app).length} sortOpen={overlay === 'sort'} filtersOpen={overlay === 'filters'}
          onOpenSort={() => setOverlay('sort')} onCloseSort={() => setOverlay((current) => current === 'sort' ? null : current)}
          onOpenFilters={() => setOverlay('filters')} comparisonAction={app.comparisonIds.length > 0 ? (
            <Button className={styles.compareAction} aria-haspopup="dialog" aria-expanded={overlay === 'comparison'}
              aria-label={`Expand product comparison, ${app.comparisonIds.length} of ${app.comparisonLimit} selected`}
              onClick={() => setOverlay('comparison')}>Compare ({app.comparisonIds.length}/{app.comparisonLimit})<span className={styles.chevron} aria-hidden="true" /></Button>
          ) : undefined} />
      )}
    </section>
  )
}
