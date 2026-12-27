import { useRef, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { FormFields } from '../../components/FormFields/FormFields'
import { useFieldValidation } from '../../hooks/useFieldValidation'
import { applyAddressPatch } from '../../domain/checkout/address.js'
import { initializeValues } from '../../domain/forms/validation.js'
import { createSavedAddressSchema, validateSavedAddressForm, savedAddressInput, changedSavedAddressPatch, savedAddressDetailsValues } from '../../domain/forms/saved-addresses.js'
import type { AddressInput, AddressPatch, SavedAddress, MutationResult } from '../../domain/models/account'
import type { FormSchema, FormValues } from '../../domain/models/forms'
import { useAddressOptions } from './useAddressOptions'
import { useDraftGuard } from './useDraftGuard'
import styles from './Account.module.scss'

function addressValues(address?: SavedAddress): FormValues {
  return address ? {
    savedAddressLabel: address.label, addressLine1: address.deliveryAddress.line1, addressLine2: address.deliveryAddress.line2,
    country: address.deliveryAddress.countryCode, state: address.deliveryAddress.region,
    city: address.deliveryAddress.city, postalCode: address.deliveryAddress.postalCode,
  } : {}
}
export function AddressEditor({ schema: source, address, pending, locked, onSave, onCancel }: {
  readonly schema: FormSchema
  readonly address?: SavedAddress
  readonly pending: boolean
  readonly locked: boolean
  readonly onSave: (input: AddressInput | AddressPatch) => Promise<MutationResult | null>
  readonly onCancel: () => void
}) {
  const [schema] = useState(() => createSavedAddressSchema(source, 'Address label'))
  const [edits, setEdits] = useState<FormValues>({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const ref = useRef<HTMLFormElement>(null)
  const values = { ...initializeValues(schema, addressValues(address)), ...edits }
  const options = useAddressOptions(schema, values)
  const validation = useFieldValidation(validateSavedAddressForm(values, source).errors, ref)
  useDraftGuard(Object.keys(edits).length > 0)
  const disabled = pending || saving
  return <form ref={ref} className={styles.card} noValidate onSubmit={(event) => {
    event.preventDefault()
    if (!validation.submit() || disabled || locked || options.loading || options.error) return
    const input = address ? changedSavedAddressPatch(values, address) : savedAddressInput(values)
    if (!input) { onCancel(); return }
    setSaving(true)
    void onSave(input).then((result) => {
      if (result?.outcome === 'committed' && result.refresh !== 'retired') onCancel()
      else setMessage(result?.outcome === 'uncertain' ? 'Outcome unknown. Review authoritative addresses before another change.'
        : 'The change was rejected. Your edits have been kept.')
    }).finally(() => setSaving(false))
  }}>
    <h2>{address ? 'Edit Address' : 'Add Address'}</h2>
    <FormFields schema={schema} values={values} layout="schema" errors={validation.errors} disabled={disabled}
      runtime={options.runtime} onBlur={validation.onBlur} onChange={(id, next) => {
        const patched = id === 'savedAddressLabel' ? { ...values, [id]: next }
          : applyAddressPatch(source, savedAddressDetailsValues(values), { [id]: next }, false)
        setEdits((previous) => ({ ...previous, [id]: next,
          ...(id === 'country' ? { state: patched.state, city: patched.city } : id === 'state' ? { city: patched.city } : {}) }))
      }} />
    {options.loading && <p role="status">Loading address fields...</p>}
    {options.error && <><p role="alert">{options.error}</p><Button variant="outline" onClick={options.retry}>Retry location options</Button></>}
    {message && <p role="alert">{message}</p>}
    <div className={styles.actions}><Button variant="outline" disabled={disabled} onClick={onCancel}>Cancel</Button>
      <Button type="submit" disabled={locked || options.loading || !!options.error} loading={disabled} loadingLabel="Saving address...">Save Address</Button></div>
  </form>
}
