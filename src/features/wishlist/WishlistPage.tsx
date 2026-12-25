import { useEffect, useRef, useState } from 'react'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useAppState } from '../../hooks/useAppState'
import { useAuthState } from '../../hooks/useAuthState'
import { useCommerceState } from '../../hooks/useCommerceState'
import { usePricingState } from '../../hooks/usePricingState'
import { useCommerceInteraction } from '../../hooks/useCommerceInteraction'
import { captureCustomerAccess } from '../../domain/state/auth-state.js'
import { selectWishlist } from '../../domain/selectors/wishlist-selectors.js'
import { buildWishlistShare, shareWishlist } from '../../domain/utils/wishlist-sharing.js'
import { wishlistLabels } from '../../domain/config/wishlist.js'
import { commerceNotice } from '../../domain/config/commerce.js'
import { prepareProductPrice } from '../../components/ProductPrice/presentation'
import { CommerceStatus } from '../../components/CommerceStatus/CommerceStatus'
import { WishlistView } from './WishlistView'
import type { WishlistSort } from './WishlistView'
import type { CommerceLifecycle } from '../../domain/models/commerce'

interface SharingState { readonly owner: CommerceLifecycle['owner']; readonly pending: boolean; readonly message: string }
export function WishlistPage() {
  const auth = useAuthState()
  const commerce = useCommerceState()
  return <WishlistEntry key={JSON.stringify([auth.status, commerce.mode, commerce.owner, commerce.source])} />
}
function WishlistEntry() {
  const runtime = useRuntime()
  const app = useAppState()
  const prices = usePricingState()
  const interaction = useCommerceInteraction()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<WishlistSort>('recent')
  const [sharing, setSharing] = useState<SharingState | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const entry = useRef<object | null>(null)
  useEffect(() => { entry.current = {}; return () => { entry.current = null } }, [])
  const selection = selectWishlist(app, prices, captureCustomerAccess(runtime.identity), search, sort)
  const source = runtime.configuration.catalogue.source
  const status = !selection.authorized || app.status === 'error' || app.commerce.status === 'unavailable' ? 'unavailable'
    : app.status !== 'ready' || app.commerce.status !== 'ready' ? 'loading' : 'ready'
  const rows = selection.rows.map((row) => ({ ...row,
    price: row.product ? prepareProductPrice(row.product, prices, runtime.formatMoney, row.variantId) : { status: 'unavailable' as const },
  }))
  const currentSharing = sharing?.owner === app.commerce.owner ? sharing : null
  function share() {
    if (status !== 'ready' || currentSharing?.pending) return
    const data = buildWishlistShare(selection.all, source, window.location.origin, 'TechStore Wishlist')
    if (!data) return
    const ticket = entry.current
    const owner = app.commerce.owner
    const isCurrent = () => ticket !== null && entry.current === ticket && runtime.state.getState().commerce.owner === owner
      && captureCustomerAccess(runtime.identity)?.epoch === owner?.authEpoch
    setSharing({ owner, pending: true, message: '' })
    void shareWishlist(data, { isCurrent }).then((result) => {
      if (result === 'retired' || !isCurrent()) return
      setSharing({ owner, pending: false, message: result === 'shared' ? wishlistLabels.shared : result === 'copied' ? wishlistLabels.copied : '' })
    }).catch((error: unknown) => {
      console.error('WISHLIST_SHARE_FAILED', error)
      if (isCurrent()) setSharing({ owner, pending: false, message: wishlistLabels.shareFailed })
    })
  }
  function retry() {
    void Promise.all([
      app.status !== 'ready' ? runtime.state.initialize() : runtime.state.refreshProducts(),
      runtime.commerce.refresh(),
    ]).then(() => { runtime.pricing.refresh({ refreshRates: true }) })
      .catch((error: unknown) => { console.error('WISHLIST_REFRESH_FAILED', error) })
  }
  return <WishlistView source={source} rows={rows} total={selection.total} status={status} search={search} sort={sort}
    sharing={currentSharing?.pending ?? false} canShare={selection.readiness.canMutate && selection.all.some((row) => row.product !== null)}
    pricesUnavailable={prices.status === 'error'} headingRef={heading}
    notice={<>
      <CommerceStatus commerce={app.commerce} message={interaction.message}
        onRetryAccess={runtime.retryCommerce}
        onRecover={() => { void interaction.run('recover', runtime.commerce.recoverCommerce, 'Original operation checked.') }}
        onRefresh={() => { void interaction.run('refresh', runtime.commerce.refreshCommerce, 'Account items refreshed.') }}
        onRetryMerge={() => { void interaction.run('merge', () => runtime.commerce.retryGuestMerge(), 'Guest Cart merge checked.') }} />
      {currentSharing?.message && <p role={currentSharing.message === wishlistLabels.shareFailed ? 'alert' : 'status'}>{currentSharing.message}</p>}
    </>}
    pending={(id, action) => interaction.status(`${action}:${id}`) === 'pending'}
    addStatus={(id) => interaction.status(`add:${id}`)}
    onSearch={setSearch} onSort={setSort} onShare={share} onRetry={retry}
    onAdd={(id) => {
      const row = selection.rows.find((item) => item.id === id)
      if (row?.product) void interaction.run(`add:${id}`, () => runtime.commerce.addToCart(id, 1, row.variantId), commerceNotice('add', row.product.name).message)
    }}
    onRemove={(id) => {
      void interaction.run(`remove:${id}`, () => runtime.commerce.setWishlistSelected(id, false), commerceNotice('wishlist-remove', id).message,
        () => heading.current?.focus({ preventScroll: true }))
    }} />
}
