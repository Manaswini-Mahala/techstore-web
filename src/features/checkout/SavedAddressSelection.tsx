import { useEffect, useRef, useState } from 'react'
import { useRuntime } from '../../app/runtime/runtime-context'
import { createCheckoutAddressSelection, checkoutAddressLabels as labels } from '../../domain/checkout/saved-addresses.js'
import type { CheckoutAddressSelectionView } from '../../domain/models/checkout'
import { Button } from '../../components/Button/Button'
import styles from './CheckoutPage.module.scss'

const initial: CheckoutAddressSelectionView = { status: 'idle', addresses: [], selectedAddressId: null, disabled: true, message: '' }
export function SavedAddressSelection({ disabled }: { readonly disabled: boolean }) {
  const runtime = useRuntime()
  const [value, setValue] = useState(initial)
  const selection = useRef<ReturnType<typeof createCheckoutAddressSelection> | null>(null)
  useEffect(() => {
    const current = createCheckoutAddressSelection({
      schema: runtime.configuration.checkout.address, account: runtime.account, commerce: runtime.state, onChange: setValue,
    })
    selection.current = current
    void current.load()
    return () => { current.dispose(); selection.current = null }
  }, [runtime])
  return <div className={styles.card}><label>{labels.selection}<select aria-label={labels.selection}
    value={value.selectedAddressId ?? ''} disabled={disabled || value.disabled} onChange={(event) => {
      const id = event.target.value
      if (!id) { selection.current?.enterManually(); return }
      if (runtime.state.captureDeliveryAddressTarget().canPopulateDefault || window.confirm(labels.replace)) {
        void selection.current?.select(id)
      }
    }}><option value="">{labels.manual}</option>{value.addresses.map((address) => <option key={address.addressId}
      value={address.addressId}>{address.label}{address.isDefault ? ' (Default)' : ''} — {address.deliveryAddress.line1}</option>)}</select></label>
    {value.message && <p role={value.status === 'error' ? 'alert' : 'status'}>{value.message}</p>}
    {value.status === 'error' && <Button variant="outline" disabled={disabled} onClick={() => { void selection.current?.load() }}>{labels.retry}</Button>}
  </div>
}
