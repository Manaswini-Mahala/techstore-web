import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { useFieldValidation } from '../../hooks/useFieldValidation'
import { FormFields } from '../../components/FormFields/FormFields'
import { Button } from '../../components/Button/Button'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { CheckoutProgress } from '../../components/CheckoutProgress/CheckoutProgress'
import { ProductIcon } from '../../components/ProductContent/ProductIcon'
import { useToast } from '../../components/Toast/toast-context'
import { OrderSummary } from '../cart/OrderSummary'
import { loadAddressLocations, resolveAddressRuntime } from '../../domain/checkout/address.js'
import locationService from '../../domain/services/location-service.js'
import { buildCartUrl, buildCommerceUrl, buildPurchaseUrl, buildProductUrl, buildOrderConfirmationUrl } from '../../domain/utils/product-navigation.js'
import type { CheckoutRole } from '../../domain/models/checkout'
import type { FormErrors } from '../../domain/models/forms'
import { PaymentFields } from '../payments/PaymentFields'
import styles from './CheckoutPage.module.scss'
import { SavedAddressSelection } from './SavedAddressSelection'

function useSection(role: CheckoutRole | 'billing', status: 'loading' | 'ready' | 'error') {
  const runtime = useRuntime()
  const registration = useRef<ReturnType<typeof runtime.orderContext.register> | null>(null)
  useEffect(() => {
    const current = runtime.orderContext.register(role)
    registration.current = current
    return () => { current.dispose(); registration.current = null }
  }, [runtime, role])
  useEffect(() => { registration.current?.setStatus(status) }, [status])
}

function AddressFields({ billing, errors, onBlur, disabled, readOnly = false, editTo }: {
  readonly billing?: boolean
  readonly errors?: FormErrors
  readonly onBlur?: (id: string) => void
  readonly disabled: boolean
  readonly readOnly?: boolean
  readonly editTo?: string
}) {
  const runtime = useRuntime()
  const navigate = useNavigate()
  const value = useExternalStore(runtime.orderContext)
  const type = billing ? 'billing' : 'delivery'
  const values = billing ? value.app.checkoutDetails.billingAddress : value.app.checkoutDetails.deliveryAddress
  const schema = billing ? runtime.configuration.checkout.billing : runtime.configuration.checkout.address
  const [settled, setSettled] = useState({ key: '', error: '' })
  const [retry, setRetry] = useState(0)
  const [, progress] = useState(0)
  const country = values.country
  const state = values.state
  const loadKey = JSON.stringify([country, state, retry])
  const loading = settled.key !== loadKey
  const error = loading ? '' : settled.error
  useSection(billing ? 'billing' : 'address', error ? 'error' : loading || value.status !== 'ready' ? 'loading' : 'ready')
  useEffect(() => {
    const controller = new AbortController()
    void loadAddressLocations({ country: country ?? '', state: state ?? '' }, () => {
      if (!controller.signal.aborted) progress((previous) => previous + 1)
    }, { signal: controller.signal }).then(() => {
      if (!controller.signal.aborted) setSettled({ key: loadKey, error: '' })
    }, (failure: unknown) => {
      if (controller.signal.aborted) return
      console.error('CHECKOUT_GEOGRAPHY_FAILED', failure)
      setSettled({ key: loadKey, error: 'Location options could not be loaded. Retry before continuing.' })
    })
    return () => controller.abort()
  }, [country, state, retry, loadKey])
  if (readOnly) {
    if (!editTo) throw new TypeError('Read-only delivery details require a checkout edit destination.')
    return <section className={`${styles.card} ${styles.deliverySummary}`} aria-busy={loading}
    aria-label={billing ? 'Billing summary' : 'Delivery and contact summary'}>
    <div className={styles.sectionHeading}><h2><ProductIcon kind="truck" />{billing ? 'Billing address' : 'Delivery and contact'}</h2>
      <Button variant="outline" className={styles.editButton} onClick={() => { void navigate(editTo) }}>
        Edit{billing ? ' billing' : ' checkout details'}</Button></div>
    {!billing && <><p><strong>{[value.app.checkoutDetails.contact.firstName, value.app.checkoutDetails.contact.lastName].filter(Boolean).join(' ')}</strong></p>
      <p>{value.app.checkoutDetails.contact.email}</p>
      <p>{locationService.peekCountries()?.find((item) => item.iso2 === value.app.checkoutDetails.contact.dialCountry)?.dialCode} {value.app.checkoutDetails.contact.mobile}</p></>}
    <p>{[values.addressLine1, values.addressLine2, values.city, values.state, values.postalCode, values.country].filter(Boolean).join(', ')}</p>
    {!billing && <p>{runtime.configuration.checkout.shipping.find((method) => method.id === value.app.checkout.shippingMethodId)?.label}</p>}
    {loading && <p role="status">Verifying delivery details...</p>}
    {error && <p role="alert">{error}</p>}
  </section>
  }
  return <section className={styles.card} aria-busy={loading} aria-label={billing ? 'Billing address' : 'Shipping address'}>
    <h2><ProductIcon kind="truck" />{billing ? 'Billing address' : 'Shipping address'}</h2>
    {!billing && <p className={styles.supporting}>Supported coverage: India and United States.</p>}
    {error && <div><p role="alert">{error}</p><Button variant="outline" onClick={() => setRetry((previous) => previous + 1)}>Retry location options</Button></div>}
    <FormFields schema={schema} values={values} disabled={disabled} layout="schema"
      runtime={resolveAddressRuntime(schema, values, !!error)}
      errors={errors} onBlur={onBlur}
      onChange={(id, next) => runtime.state.setDeliveryAddressDetails({ [id]: next }, type)} />
    {loading && <p role="status">Loading location options...</p>}
  </section>
}

export function CheckoutPage({ payment = false }: { readonly payment?: boolean }) {
  const runtime = useRuntime()
  const location = useLocation()
  const navigate = useNavigate()
  const value = useExternalStore(runtime.orderContext)
  const toast = useToast()
  const [localError, setLocalError] = useState('')
  const page = useRef<HTMLElement>(null)
  const validation = useFieldValidation(Object.fromEntries(
    Object.entries(value.readiness.details.errors)
      .filter(([section]) => section !== 'billing' || !value.app.checkoutDetails.billingSameAsDelivery)
      .flatMap(([section, errors]) => Object.entries(errors).map(([id, message]) => [`${section}.${id}`, message])),
  ), page)
  const sectionErrors = (section: string) => Object.fromEntries(Object.entries(validation.errors)
    .filter(([id]) => id.startsWith(`${section}.`)).map(([id, message]) => [id.slice(section.length + 1), message]))
  const ready = value.status === 'ready'
  const locked = value.busy || ['processing', 'unknown'].includes(value.app.payment.status)
  useSection('contact', ready ? 'ready' : value.status === 'error' ? 'error' : 'loading')
  useSection('shipping', ready ? 'ready' : 'loading')
  useSection('summary', ready ? 'ready' : 'loading')
  useEffect(() => {
    runtime.orderContext.setRoute(new URL(location.pathname + location.search, window.location.origin).href)
    void runtime.orderContext.load()
  }, [runtime, location.pathname, location.search])
  const totals = value.order.display ? Object.fromEntries(Object.entries(value.order.display).map(([key, money]) =>
    [key, runtime.formatMoney(money)])) as Readonly<Record<keyof NonNullable<typeof value.order.display>, string>> : null
  const details = value.app.checkoutDetails
  const countries = locationService.peekCountries()
  async function command(action: () => unknown, notice?: string) {
    setLocalError('')
    try {
      await action()
      if (notice) {
        const coupon = runtime.state.getState().checkout.coupon
        toast?.notify({ message: coupon.message || notice, tone: ['invalid', 'error'].includes(coupon.status) ? 'error' : 'success' })
      }
    } catch (failure) {
      console.error('CHECKOUT_COMMAND_FAILED', failure)
      setLocalError('Your checkout could not be updated. Please retry.')
    }
  }
  function focusInvalid() {
    return validation.submit()
  }
  const purchase = value.route.status === 'selected' && value.route.purchase
  const source = runtime.configuration.catalogue.source
  const checkoutUrl = purchase ? buildPurchaseUrl('checkout', source, purchase) : buildCommerceUrl('checkout', source)
  const backUrl = payment ? checkoutUrl : purchase
    ? buildProductUrl(purchase.productId, source, purchase.variantId) : buildCartUrl(source)
  return <section ref={page} className={styles.page}>
    <header className={styles.header}><h1>{payment ? 'Payment' : 'Checkout'}</h1>
      <Link to={backUrl}>{payment ? 'Back to checkout' : purchase ? 'Back to product' : 'Back to cart'}</Link></header>
    <CheckoutProgress currentStep={payment ? 'payment' : 'checkout'} completedSteps={payment ? ['cart', 'checkout'] : ['cart']} unavailableSteps={[]} />
    <p className={styles.notice}>Local test checkout only. No real payment or SMS will be sent.</p>
    {purchase && <p className={styles.notice}>Buy Now: only the selected product and quantity will be purchased. All cart items stay unchanged.</p>}
    {(value.error || localError) && <p role="alert">{value.error || localError}</p>}
    {payment && ready && !locked && !value.canSubmit && <p className={styles.supporting} role="status">
      Complete and save the required checkout details before placing an order. Use Edit in the delivery summary.
    </p>}
    {value.status === 'error' && <Button variant="outline" onClick={() => { void runtime.orderContext.load() }}>Retry checkout preparation</Button>}
    {value.status === 'loading' && <div role="status" aria-label="Preparing checkout"><Skeleton shape="line" /></div>}
    <div className={styles.columns}>
      <div className={styles.sections}>
        {!payment && <><section className={styles.card} aria-label="Customer details"><h2><ProductIcon kind="information" />Customer details</h2>
          <FormFields schema={runtime.configuration.checkout.contact} values={details.contact} disabled={!ready || locked} layout="schema"
            errors={sectionErrors('contact')} onBlur={(id) => validation.onBlur(`contact.${id}`)}
            runtime={{ dialCountry: { disabled: !countries, options: countries?.map((country) => ({
              value: country.iso2, label: `${country.dialCode} (${country.iso2})`,
            })) ?? [] } }}
            onChange={(id, next) => runtime.state.setContactDetails({ [id]: next })} />
        </section>
        {ready && <SavedAddressSelection disabled={locked} />}
        <AddressFields errors={sectionErrors('address')} onBlur={(id) => validation.onBlur(`address.${id}`)} disabled={!ready || locked} />
        <section className={styles.card}><h2>Billing details</h2>
          <label className={styles.checkbox}><input type="checkbox" checked={details.billingSameAsDelivery}
            disabled={!ready || locked} onChange={(event) => runtime.state.setBillingSameAsDelivery(event.target.checked)} />Same as shipping address</label>
        </section>
        {!details.billingSameAsDelivery && <AddressFields billing errors={sectionErrors('billing')}
          onBlur={(id) => validation.onBlur(`billing.${id}`)} disabled={!ready || locked} />}
        <section className={styles.card}><h2><ProductIcon kind="truck" />Delivery options</h2>
          <fieldset className={styles.delivery} disabled={!ready || locked}><legend className="ds-visually-hidden">Choose delivery option</legend>
            {runtime.configuration.checkout.shipping.map((method) => {
              return <label key={method.id}><input type="radio" name="delivery" value={method.id}
                checked={value.app.checkout.shippingMethodId === method.id} onChange={() => { void command(() => runtime.state.setShippingMethod(method.id)) }} />
                <ProductIcon kind={method.icon} /><span><strong>{method.label}</strong><span>{method.description}</span></span></label>
            })}
          </fieldset>
        </section></>}
        {payment && <><AddressFields readOnly editTo={checkoutUrl} disabled />
          {!details.billingSameAsDelivery && <AddressFields billing readOnly editTo={checkoutUrl} disabled />}</>}
        {!['idle', 'success'].includes(value.app.checkoutDraft.writeStatus) && <div className={styles.card}>
          <p role="alert">Checkout details have not been saved. Payment remains disabled.</p>
          <Button variant="outline" onClick={() => { void command(runtime.state.retryCheckoutDraft) }}>Retry saving checkout details</Button>
        </div>}
        {payment && <PaymentFields key={location.pathname + location.search} busy={value.busy}
          unresolved={['processing', 'unknown'].includes(value.app.payment.status)} canSubmit={value.canSubmit} outcome={value.outcome}
          onValidate={focusInvalid} onSubmit={(choice) => {
            focusInvalid()
            void command(async () => {
              const result = await runtime.orderContext.submit(choice)
              if (result.kind === 'successful') {
                void navigate(buildOrderConfirmationUrl(runtime.configuration.catalogue.source, result.order.orderId, !!purchase))
              }
            })
          }} onCheck={() => { void command(async () => {
            const result = await runtime.orderContext.checkPending()
            if (result.kind === 'successful') void navigate(buildOrderConfirmationUrl(runtime.configuration.catalogue.source, result.order.orderId, !!purchase))
          }) }} />}
      </div>
      <div className={styles.summary}>
        <OrderSummary totals={totals} coupon={value.app.checkout.coupon}
          presentation="checkout" showAction={!payment}
          appliedCode={value.app.checkout.appliedCoupon?.definition.code} disabled={!ready || locked}
          onApply={(code) => { void command(() => runtime.state.applyCoupon(code), 'Coupon checked.') }}
          onRemove={() => { void command(runtime.state.removeCoupon, 'Coupon removed.') }}
          onRetrySave={() => { void command(() => runtime.state.retryCheckoutPersistence()) }}
          persistenceWarning={!['idle', 'success'].includes(value.app.checkout.persistence.writeStatus) ? 'Order preferences have not been saved.' : undefined}
          actionLabel="Continue to payment" canProceed={!payment && ready && !locked}
          proceeding={!payment && value.busy} onProceed={payment ? undefined : () => {
            if (focusInvalid()) void runtime.orderContext.proceedToPayment()
          }} note={payment ? 'Payment outcomes must be confirmed by the local backend.' : value.order.reasons.join(' ')}>
          {purchase && <p className={styles.supporting}>Your Buy Now selection</p>}
          <ul className={styles.items}>{value.order.cart.lines.map((line) => <li key={JSON.stringify([line.productId, line.variantId])}>
            <strong>{line.product?.name ?? 'Product unavailable'}</strong><span>Quantity: {line.quantity}</span>
            <span>{line.lineTotal ? runtime.formatMoney(line.lineTotal) : 'Price unavailable'}</span>
            {line.issues.map((issue) => <p key={issue}>{issue}</p>)}
          </li>)}</ul>
        </OrderSummary>
      </div>
    </div>
  </section>
}
