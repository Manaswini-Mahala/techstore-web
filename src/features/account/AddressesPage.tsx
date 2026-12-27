import { useEffect, useState } from 'react'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { Button } from '../../components/Button/Button'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useToast } from '../../components/Toast/toast-context'
import type { AddressInput, AddressPatch, MutationResult, SavedAddress } from '../../domain/models/account'
import { accountPolicy } from '../../domain/config/account.js'
import { AccountLayout } from './AccountLayout'
import { AddressEditor } from './AddressEditor'
import styles from './Account.module.scss'

export function AddressesPage() {
  const runtime = useRuntime()
  const value = useExternalStore(runtime.accountView)
  useEffect(() => {
    void runtime.account.loadAddresses().catch((error: unknown) => console.error('ADDRESSES_LOAD_FAILED', error))
    void runtime.account.loadProfile().catch((error: unknown) => console.error('ADDRESS_PROFILE_LOAD_FAILED', error))
  }, [runtime])
  return <AccountLayout><header className={styles.heading}><h1>Saved Addresses</h1><p>Manage your delivery addresses.</p></header>
    <AddressesContent key={JSON.stringify(value.owner)} />
  </AccountLayout>
}

function AddressesContent() {
  const runtime = useRuntime()
  const value = useExternalStore(runtime.accountView)
  const toast = useToast()
  const [editor, setEditor] = useState<{ address?: SavedAddress } | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [locked, setLocked] = useState(false)
  const [message, setMessage] = useState('')
  const addresses = value.addressesView
  const unavailable = !addresses || value.pending.addresses || locked
  async function mutate(work: () => Promise<MutationResult>) {
    const owner = runtime.account.getSnapshot().owner
    const result = await work()
    if (runtime.account.getSnapshot().owner !== owner || result.refresh === 'retired') return null
    const notice = result.outcome === 'committed'
      ? result.refresh === 'succeeded' ? 'Your address change was saved.' : 'Change saved, but current addresses could not be loaded. Retry verification.'
      : result.outcome === 'uncertain' ? 'Outcome unknown. Review authoritative addresses before another change.'
        : 'The change was rejected. Your edits have been kept. Reload addresses before retrying.'
    setMessage(notice); setLocked(result.outcome !== 'committed')
    toast?.notify({ message: notice, tone: result.outcome === 'committed' && result.refresh === 'succeeded' ? 'success'
      : result.outcome === 'rejected' ? 'error' : 'warning' })
    setDeleting(null)
    return result
  }
  return <>
    <div className={styles.header}><Button variant="outline" disabled={unavailable || !!editor || addresses.length >= accountPolicy.maximumAddresses}
      onClick={() => { setEditor({}); setMessage('') }}>Add Address</Button>
      {addresses && <p>{addresses.length} of {accountPolicy.maximumAddresses} saved addresses</p>}</div>
    {message && <p role={locked ? 'alert' : toast ? undefined : 'status'}>{message}</p>}
    {value.addresses.status === 'error' && <p role="alert">Saved addresses are unavailable. Your edits have been kept.</p>}
    {(locked || value.addresses.status === 'error') && <Button variant="outline" disabled={value.pending.addresses} onClick={() => {
      void runtime.account.loadAddresses().then(() => {
        setLocked(false); setEditor(null); setMessage('Authoritative addresses reviewed. Choose an address to edit or explicitly add a new address.')
      }, (error: unknown) => { console.error('ADDRESSES_REVIEW_FAILED', error); setMessage('Addresses could not be verified. No change was repeated.') })
    }}>Review authoritative addresses</Button>}
    {!addresses && value.addresses.status !== 'error' && <div className={styles.skeleton} role="status" aria-label="Loading saved addresses"><Skeleton shape="line" /></div>}
    {addresses && !addresses.length && <p role="status">No saved addresses yet. Add an address to get started.</p>}
    <ul className={styles.addresses}>{addresses?.map((address) => <li key={address.addressId} className={styles.address} data-default={address.isDefault}>
      <div className={styles.header}><h3>{address.label}</h3>{address.isDefault && <span className={styles.badge}>Default</span>}</div>
      <label className={styles.default}><input type="radio" name="default-address" checked={address.isDefault} disabled={unavailable || !!editor}
        onChange={() => { void mutate(() => runtime.account.setDefault(address.addressId)) }} />Use as default address: {address.label}</label>
      <address><span>{address.deliveryAddress.line1}</span>{address.deliveryAddress.line2 && <span>{address.deliveryAddress.line2}</span>}
        <span>{address.deliveryAddress.city}, {address.deliveryAddress.region}</span>
        <span>{address.deliveryAddress.postalCode}, {address.deliveryAddress.countryCode}</span>
        {value.profileView?.mobile && <span>{value.profileView.mobile}</span>}</address>
      <div className={styles.actions}><Button variant="outline" disabled={unavailable || !!editor} onClick={() => setEditor({ address })}>Edit</Button>
        <Button variant="outline" disabled={unavailable || !!editor} onClick={() => setDeleting(address.addressId)}>Delete</Button></div>
      {deleting === address.addressId && <div><p>Delete this saved address?</p><div className={styles.actions}>
        <Button variant="outline" onClick={() => setDeleting(null)}>Keep Address</Button>
        <Button variant="destructive" loading={value.pending.addresses} onClick={() => { void mutate(() => runtime.account.deleteAddress(address.addressId)) }}>Confirm Delete</Button>
      </div></div>}
    </li>)}</ul>
    {editor && <AddressEditor key={editor.address?.addressId ?? 'new'} schema={runtime.configuration.checkout.address}
      address={addresses?.find((address) => address.addressId === editor.address?.addressId) ?? editor.address}
      pending={value.pending.addresses} locked={locked || !addresses} onCancel={() => setEditor(null)}
      onSave={(input: AddressInput | AddressPatch) => mutate(() => editor.address
        ? runtime.account.updateAddress(editor.address.addressId, input)
        : 'label' in input && input.label !== undefined && input.deliveryAddress !== undefined
          ? runtime.account.createAddress({ label: input.label, deliveryAddress: input.deliveryAddress })
          : Promise.reject(new TypeError('A complete new address is required.')))} />}
  </>
}
