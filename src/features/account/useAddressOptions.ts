import { useEffect, useState } from 'react'
import { loadAddressLocations, resolveAddressRuntime } from '../../domain/checkout/address.js'
import type { FormSchema, FormValues } from '../../domain/models/forms'

export function useAddressOptions(schema: FormSchema, values: FormValues) {
  const [settled, setSettled] = useState({ key: '', error: '' })
  const [retry, setRetry] = useState(0)
  const key = JSON.stringify([values.country, values.state, retry])
  const country = values.country
  const state = values.state
  useEffect(() => {
    const controller = new AbortController()
    void loadAddressLocations({ country: country ?? '', state: state ?? '' }, undefined, { signal: controller.signal })
      .then(() => { if (!controller.signal.aborted) setSettled({ key, error: '' }) }, (error: unknown) => {
        if (!controller.signal.aborted) {
          console.error('ADDRESS_OPTIONS_FAILED', error)
          setSettled({ key, error: 'Location options are unavailable. Your edits have been kept.' })
        }
      })
    return () => controller.abort()
  }, [country, state, key])
  return {
    loading: key !== settled.key,
    error: key === settled.key ? settled.error : '',
    runtime: resolveAddressRuntime(schema, values, key === settled.key && !!settled.error),
    retry: () => setRetry((previous) => previous + 1),
  }
}
