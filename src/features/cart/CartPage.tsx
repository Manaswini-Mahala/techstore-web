import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { useCommerceInteraction } from '../../hooks/useCommerceInteraction'
import { cartIdentity, selectAddCapacity } from '../../domain/selectors/cart-selectors.js'
import { commerceNotice, commercePolicy } from '../../domain/config/commerce.js'
import { commerceInteractionScope } from '../../domain/utils/commerce-interaction.js'
import { Button } from '../../components/Button/Button'
import { CommerceStatus } from '../../components/CommerceStatus/CommerceStatus'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { CheckoutProgress } from '../../components/CheckoutProgress/CheckoutProgress'
import { useToast } from '../../components/Toast/toast-context'
import { CartLine } from './CartLine'
import { SavedForLater } from './SavedForLater'
import { OrderSummary } from './OrderSummary'
import styles from './CartPage.module.scss'

export function CartPage() {
  const runtime = useRuntime()
  const { app, order } = useExternalStore(runtime.cartPresentation)
  const interaction = useCommerceInteraction()
  const toast = useToast()
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const source = runtime.configuration.catalogue.source
  const observedCoupon = useRef({ coupon: app.checkout.coupon, owner: app.commerce.owner })
  useEffect(() => {
    const previous = observedCoupon.current
    observedCoupon.current = { coupon: app.checkout.coupon, owner: app.commerce.owner }
    if (previous.owner === app.commerce.owner && previous.coupon.status === 'pending'
      && ['invalid', 'error'].includes(app.checkout.coupon.status)) {
      toast?.notify({ message: app.checkout.coupon.message, tone: 'error' })
    }
  }, [app.checkout.coupon, app.commerce.owner, toast])
  const pending = app.status === 'idle' || app.status === 'loading' || app.commerce.status === 'loading'
  const totals = order.display ? {
    subtotal: runtime.formatMoney(order.display.subtotal), discount: runtime.formatMoney(order.display.discount),
    shipping: runtime.formatMoney(order.display.shipping), tax: runtime.formatMoney(order.display.tax), total: runtime.formatMoney(order.display.total),
  } : null
  function preferences(action: () => unknown, notification?: 'apply' | 'remove', code?: string) {
    setError('')
    const scope = commerceInteractionScope(runtime.state.getState())
    const previousCoupon = runtime.state.getState().checkout.appliedCoupon
    const isCurrent = () => scope.every((value, index) => value === commerceInteractionScope(runtime.state.getState())[index])
    const report = () => {
      if (!isCurrent() || !notification) return
      const checkout = runtime.state.getState().checkout
      const saved = ['idle', 'success'].includes(checkout.persistence.writeStatus)
      if (notification === 'remove' && previousCoupon && checkout.appliedCoupon === null) {
        toast?.notify({ message: `Coupon removed.${saved ? '' : ' Your order preferences have not been saved.'}`, tone: saved ? 'success' : 'warning' })
      } else if (notification === 'apply' && checkout.coupon.code === code?.trim().toUpperCase()
        && ['valid', 'invalid', 'error'].includes(checkout.coupon.status)) {
        toast?.notify({ message: checkout.coupon.message + (checkout.coupon.status === 'valid' && !saved ? ' Your order preferences have not been saved.' : ''),
          tone: checkout.coupon.status === 'valid' && checkout.appliedCoupon?.definition.code === checkout.coupon.code
            ? saved ? 'success' : 'warning' : 'error' })
      }
    }
    const failed = (failure: unknown) => {
      console.error('Cart preference command failed.', failure)
      if (!isCurrent()) return
      const message = failure instanceof Error ? failure.message : 'Your preferences could not be updated. Please try again.'
      if (toast) toast.notify({ message, tone: 'error' })
      else setError(message)
    }
    try {
      const result = action()
      if (result instanceof Promise) void result.then(report, failed)
      else report()
    } catch (failure) { failed(failure) }
  }
  return <section className={styles.page}>
    <header className={styles.header}><h1 ref={heading} tabIndex={-1}>Shopping cart</h1>
      <Link to={source === 'local' ? '/local/' : '/'}>Continue shopping</Link>
    </header>
    <CheckoutProgress currentStep="cart" />
    <CommerceStatus commerce={app.commerce} message={interaction.message}
      onRetryAccess={runtime.retryCommerce}
      onRecover={() => { void interaction.run('recover', runtime.commerce.recoverCommerce, 'Operation checked.') }}
      onRefresh={() => { void interaction.run('refresh', runtime.commerce.refreshCommerce, 'Account items refreshed.') }}
      onRetryMerge={() => { void interaction.run('merge', runtime.commerce.retryGuestMerge, 'Guest cart merge confirmed.') }} />
    {error && <p role="alert">{error}</p>}
    {app.status === 'error' && <div><p role="alert">Products could not be loaded.</p><Button onClick={() => {
      void runtime.state.initialize().catch((failure: unknown) => {
        console.error('Cart catalogue loading failed.', failure)
        setError('Products could not be loaded. Please try again.')
      })
    }}>Retry loading products</Button></div>}
    {app.commerce.mode === 'guest' && !['idle', 'success'].includes(app.commercePersistence.writeStatus) && <div>
      <p role="alert">Your changes are available in this session only. Saved browser data has not been overwritten.</p>
      <Button variant="outline" onClick={() => { void interaction.run('persist', () => runtime.commerce.retryCommercePersistence(), 'Browser cart saved.') }}>Retry saving cart</Button>
    </div>}
    <div className={styles.columns}>
      <div>
        {pending ? <div className={styles.loading} role="status" aria-label="Loading cart">
          <Skeleton shape="block" /><Skeleton shape="line" /><Skeleton shape="line" />
        </div> : app.commerce.mode !== 'blocked' && app.status === 'ready' && <>
          {!order.cart.lines.length ? <p>Your cart is empty.</p> : <ul className={styles.items} aria-label="Cart products">
            {order.cart.lines.map((line) => {
              const key = cartIdentity(line.productId, line.variantId)
              const name = line.product?.name ?? 'This item'
              const product = app.products.find((item) => item.id === line.productId)
              const maximumQuantity = Math.min(commercePolicy.maximumQuantity,
                line.quantity + (product ? selectAddCapacity(app, product, line.variantId) : 0))
              const run = (action: Parameters<typeof interaction.run>[1], notice: string, moveFocus = false, commandKey = key) => {
                void interaction.run(commandKey, action, notice, moveFocus ? () => heading.current?.focus({ preventScroll: true }) : undefined)
              }
              return <li key={key}><CartLine line={line} source={source}
                maximumQuantity={maximumQuantity}
                status={interaction.status(`quantity:${key}`)}
                pending={interaction.status(key) === 'pending'} unitPrice={line.unitPrice ? runtime.formatMoney(line.unitPrice) : null}
                total={line.lineTotal ? runtime.formatMoney(line.lineTotal) : null}
                onQuantity={(quantity) => run(() => runtime.commerce.setCartQuantity(line.productId, quantity, line.variantId), commerceNotice('quantity', name, quantity).message, false, `quantity:${key}`)}
                onRemove={() => run(() => runtime.commerce.removeFromCart(line.productId, line.variantId), commerceNotice('remove-cart', name).message, true)}
                onSave={() => run(() => runtime.commerce.moveCartItemToSaved(line.productId, line.variantId), commerceNotice('save', name).message, true)}
                onAcknowledge={() => {
                  const price = line.product?.price
                  if (typeof price === 'number') run(() => runtime.commerce.acknowledgeCartPriceChange(line.productId, price, line.variantId), 'Current price accepted.')
                }} /></li>
            })}
          </ul>}
          <SavedForLater items={order.cart.saved} source={source}
            pending={(item) => interaction.status(`saved:${cartIdentity(item.productId, item.variantId)}`) === 'pending'}
            onRestore={(item) => { void interaction.run(`saved:${cartIdentity(item.productId, item.variantId)}`, () => runtime.commerce.restoreSavedItem(item.productId, item.variantId), commerceNotice('restore', item.product?.name ?? 'This item').message, () => heading.current?.focus({ preventScroll: true })) }}
            onRemove={(item) => { void interaction.run(`saved:${cartIdentity(item.productId, item.variantId)}`, () => runtime.commerce.removeSavedItem(item.productId, item.variantId), commerceNotice('remove-saved', item.product?.name ?? 'This item').message, () => heading.current?.focus({ preventScroll: true })) }} />
        </>}
        {!pending && app.commerce.mode !== 'blocked' && <Button variant="outline" onClick={() => {
          void runtime.state.refreshProducts().catch((failure: unknown) => {
            console.error('Cart catalogue refresh failed.', failure)
            setError('Current prices and stock could not be verified.')
          })
        }}>Verify current prices and stock</Button>}
      </div>
      <OrderSummary totals={app.commerce.mode === 'blocked' ? null : totals} coupon={app.checkout.coupon}
        appliedCode={app.checkout.appliedCoupon?.definition.code} disabled={!order.cart.commerce.canMutate || app.status !== 'ready' || !app.cart.length}
        persistenceWarning={!['idle', 'success'].includes(app.checkout.persistence.writeStatus) ? 'Your order preferences have not been saved.' : undefined}
        onApply={(code) => preferences(() => runtime.state.applyCoupon(code), 'apply', code)}
        onRemove={() => preferences(runtime.state.removeCoupon, 'remove')}
        onRetrySave={() => preferences(() => runtime.state.retryCheckoutPersistence())}
        canProceed={runtime.configuration.features.paymentUi && order.canProceed}
        onProceed={() => { void runtime.orderContext.proceedToCheckout() }}
        note={runtime.configuration.features.paymentUi ? order.reasons.join(' ') : undefined} />
    </div>
  </section>
}
