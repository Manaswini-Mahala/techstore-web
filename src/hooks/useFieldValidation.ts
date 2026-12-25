import { useLayoutEffect, useState, type RefObject } from 'react'
import type { FormErrors } from '../domain/models/forms'

export function useFieldValidation(errors: FormErrors, ref: RefObject<HTMLElement | null>) {
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set())
  const [submission, setSubmission] = useState(0)

  useLayoutEffect(() => {
    if (submission) ref.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]:not(:disabled):not([readonly])',
    )?.focus()
  }, [submission, ref])

  return {
    errors: Object.fromEntries(Object.entries(errors).filter(([id]) => submission > 0 || touched.has(id))),
    submitted: submission > 0,
    onBlur: (id: string) => setTouched((previous) => new Set([...previous, id])),
    submit: () => {
      setSubmission((previous) => previous + 1)
      return Object.keys(errors).length === 0
    },
    reset: () => {
      setTouched(new Set())
      setSubmission(0)
    },
  }
}
