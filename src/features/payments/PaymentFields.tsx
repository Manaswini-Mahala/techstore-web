import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { FormFields } from '../../components/FormFields/FormFields'
import { ProductIcon } from '../../components/ProductContent/ProductIcon'
import { StateIcon } from '../../components/StateIcon/StateIcon'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useFieldValidation } from '../../hooks/useFieldValidation'
import { FICTIONAL_CARD_DETAILS, FICTIONAL_CARD_INSTRUCTIONS, DEMO_UPI_ID_PATTERN, DEMO_UPI_ID_ERROR } from '../../domain/constants/payment-constants.js'
import type { FormSchema, FormValues } from '../../domain/models/forms'
import type { PaymentSubmissionInput, PaymentWorkflowOutcome, CodVerification } from '../../domain/models/payment'
import styles from '../checkout/CheckoutPage.module.scss'

const cardSchema: FormSchema = {
  version: 1, optionSets: {}, fields: [
    { id: 'number', label: 'Fictional card number', type: 'text', required: true, order: 1, span: 12, autocomplete: 'off', maxLength: 19 },
    { id: 'name', label: 'Fictional cardholder name', type: 'text', required: true, order: 2, span: 12, autocomplete: 'off', maxLength: 40 },
    { id: 'expiry', label: 'Fictional expiry', type: 'text', required: true, order: 3, span: 6, autocomplete: 'off', maxLength: 5 },
    { id: 'cvv', label: 'Fictional CVV', type: 'password', required: true, order: 4, span: 6, autocomplete: 'off', maxLength: 3 },
  ],
}
const upiSchema: FormSchema = {
  version: 1, optionSets: {}, fields: [
    { id: 'upi', label: 'Fictional UPI ID', type: 'text', required: true, order: 1, span: 12, autocomplete: 'off', maxLength: 97, placeholder: 'demo@poc' },
  ],
}
const messages: Partial<Record<PaymentWorkflowOutcome['kind'], string>> = {
  failed: 'The simulated payment failed. No order was confirmed. Review before submitting again.',
  timed_out: 'The simulated payment timed out. The backend has released this submission.',
  processing: 'The payment is pending. Check its status; do not submit again.',
  unknown: 'The outcome is uncertain. Your recovery reference is retained. Check status before any new payment.',
  review_required: 'The order changed. Review current prices and details before submitting again.',
  recovery_failed: 'The previous outcome could not be verified. Its reference is retained; no new payment was submitted.',
  blocked: 'Payment could not be admitted. Review the reported reason and retry only when it is resolved.',
}
interface PaymentViewProps {
  readonly busy: boolean
  readonly unresolved?: boolean
  readonly canSubmit: boolean
  readonly outcome: PaymentWorkflowOutcome | null
  readonly payableAmount: string | null
  readonly testMode?: boolean
  readonly onValidate: () => void
  readonly onSubmit: (payment: PaymentSubmissionInput['payment']) => void
  readonly onCheck: () => void
  readonly onLoadQr: () => Promise<string>
  readonly onSendCod: (resend: boolean) => Promise<CodVerification>
  readonly onVerifyCod: (challengeId: string, code: string) => Promise<CodVerification>
}
export function PaymentFields(props: Omit<PaymentViewProps, 'onLoadQr' | 'onSendCod' | 'onVerifyCod' | 'payableAmount' | 'testMode'>) {
  const runtime = useRuntime()
  const app = runtime.state.getState()
  const intent = JSON.stringify([runtime.orderContext.getPurchase(), app.checkoutDetails,
    app.checkout.shippingMethodId, app.checkout.appliedCoupon?.definition])
  const total = runtime.orderContext.getSnapshot().order.display?.total
  return <PaymentView key={intent} {...props} payableAmount={total ? runtime.formatMoney(total) : null}
    testMode={runtime.configuration.features.paymentUi} onLoadQr={runtime.orderContext.loadQr}
    onSendCod={runtime.orderContext.sendCod} onVerifyCod={runtime.orderContext.verifyCod} />
}
export function PaymentView({ busy, unresolved = false, canSubmit, outcome, payableAmount, testMode = false,
  onValidate, onSubmit, onCheck, onLoadQr, onSendCod, onVerifyCod }: PaymentViewProps) {
  const id = useId()
  const locked = busy || unresolved
  const [method, setMethod] = useState<'card' | 'upi' | 'cod'>('card')
  const [simulation, setSimulation] = useState<'success' | 'failure' | 'timeout'>('success')
  const [card, setCard] = useState<FormValues>({ number: '', name: '', expiry: '', cvv: '' })
  const [option, setOption] = useState<'qr' | 'id'>('qr')
  const [upi, setUpi] = useState('')
  const [qr, setQr] = useState('')
  const [challenge, setChallenge] = useState<CodVerification | null>(null)
  const [otp, setOtp] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [simulationOpen, setSimulationOpen] = useState(false)
  const recoveryNeeded = unresolved || !!outcome && ['processing', 'unknown', 'recovery_failed'].includes(outcome.kind)
  const confirmed = outcome?.kind === 'successful'
  const cardErrors = Object.fromEntries(Object.entries(FICTIONAL_CARD_DETAILS).filter(([key, [expected]]) =>
    String(card[key] ?? '').replace(key === 'number' ? /\s/g : /$^/, '').toUpperCase() !== expected).map(([key, [, message]]) => [key, message]))
  const valid = method === 'card' ? !Object.keys(cardErrors).length
    : method === 'upi' ? option === 'qr' ? !!qr : DEMO_UPI_ID_PATTERN.test(upi)
      : !!challenge?.verified
  const form = useRef<HTMLElement>(null)
  const validation = useFieldValidation(method === 'card' ? cardErrors
    : method === 'upi' ? option === 'id' && !valid ? { upi: DEMO_UPI_ID_ERROR } : {}
      : challenge && !challenge.verified && !/^\d{6}$/.test(otp) ? { otp: 'Enter the six-digit test verification code.' } : {}, form)
  useEffect(() => {
    if (!challenge) return
    const timer = setTimeout(() => setChallenge(null),
      Math.max(0, challenge.expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [challenge])
  useEffect(() => {
    if (method !== 'upi' || option !== 'qr') return
    let current = true
    void onLoadQr().then((image) => { if (current) setQr(image) }, (failure: unknown) => {
      console.error('PAYMENT_QR_FAILED', failure)
      if (current) setError('The non-payable demo QR is unavailable. Choose UPI ID or retry.')
    })
    return () => { current = false }
  }, [onLoadQr, method, option])
  async function verification(action: () => Promise<CodVerification>) {
    setPending(true); setError('')
    try { setChallenge(await action()) } catch (failure) {
      console.error('COD_VERIFICATION_FAILED', failure)
      setError('COD verification failed. A synthetic profile mobile and private operator-delivered OTP are required.')
    } finally { setPending(false) }
  }
  return <section ref={form} className={styles.card} aria-labelledby={`${id}-heading`}>
    <h2 id={`${id}-heading`}><ProductIcon kind="card" />Payment method</h2>
    <p className={styles.supporting}>Test mode only. Never enter real payment credentials. No money is transferred.</p>
    <fieldset className={`${styles.delivery} ${styles.paymentMethods}`} disabled={locked || pending}><legend className="ds-visually-hidden">Choose payment method</legend>
      {(['card', 'upi', 'cod'] as const).map((value) => <label key={value}>
        <input type="radio" name={`${id}-method`} checked={method === value} onChange={() => {
          setMethod(value); setError(''); validation.reset(); setChallenge(null)
          if (value === 'cod') setSimulation('success')
          setCard({ number: '', name: '', expiry: '', cvv: '' }); setUpi(''); setOtp('')
        }} /><ProductIcon kind={value} /><strong>{value === 'card' ? 'Card' : value === 'upi' ? 'UPI' : 'Cash on Delivery'}</strong>
      </label>)}
    </fieldset>
    {method === 'card' && <><p>{FICTIONAL_CARD_INSTRUCTIONS}</p>
      <FormFields schema={cardSchema} values={card} errors={validation.errors} disabled={locked} layout="schema"
        onBlur={validation.onBlur} onChange={(key, value) => { setCard((previous) => ({ ...previous, [key]: value })); }} /></>}
    {method === 'upi' && <div>
      <fieldset className={styles.delivery} disabled={locked}><legend>UPI option</legend>
        {(['qr', 'id'] as const).map((value) => <label key={value}><input type="radio" name={`${id}-option`}
          checked={option === value} onChange={() => { setOption(value); setError(''); validation.reset() }} />{value === 'qr' ? 'Non-payable QR' : 'Fictional UPI ID'}</label>)}
      </fieldset>
      {option === 'qr' ? qr ? <img src={qr} width="220" height="220" alt="Fictional non-payable UPI demo QR" />
        : <p role="status">Loading non-payable QR...</p> :
        <FormFields schema={upiSchema} values={{ upi }} errors={validation.errors} disabled={locked}
          onBlur={validation.onBlur} onChange={(_, value) => setUpi(String(value))} />}
    </div>}
    {method === 'cod' && <div><p>Verification uses only the synthetic account profile mobile. Obtain the code privately from the local operator; no SMS is sent.</p>
      {challenge && <p role="status">{challenge.maskedMobile}{challenge.verified ? ' - verified' : ' - awaiting verification'}</p>}
      <div className={styles.actions}><Button variant="outline" disabled={locked || pending}
        onClick={() => { void verification(() => onSendCod(!!challenge)) }}>{challenge ? 'Resend test OTP' : 'Send test OTP'}</Button></div>
      <label htmlFor={`${id}-otp`}>Six-digit test verification code</label><span className={styles.required} aria-hidden="true"> *</span>
      <input className="ds-control" id={`${id}-otp`} required value={otp} maxLength={6} inputMode="numeric" autoComplete="one-time-code"
        aria-invalid={!!validation.errors.otp || undefined} aria-describedby={validation.errors.otp ? `${id}-otp-error` : undefined}
        onBlur={() => validation.onBlur('otp')}
        disabled={locked || pending || !challenge || challenge.verified} onChange={(event) => setOtp(event.target.value)} />
      {validation.errors.otp && <p id={`${id}-otp-error`}>{validation.errors.otp}</p>}
      <Button variant="outline" disabled={locked || pending || !challenge || !/^\d{6}$/.test(otp) || challenge.verified}
        onClick={() => { if (challenge) void verification(() => onVerifyCod(challenge.challengeId, otp)) }}>Verify test OTP</Button>
    </div>}
    {testMode && <details className={styles.simulation} onToggle={(event) => setSimulationOpen(event.currentTarget.open)}>
      <summary aria-expanded={simulationOpen}>Payment simulation<StateIcon kind="chevron" active={simulationOpen} /></summary>
    <fieldset className={styles.delivery} disabled={locked}><legend>Simulated outcome</legend>
      {(['success', 'failure', ...(method === 'cod' ? [] : ['timeout'])] as const).map((value) =>
        <label key={value}><input type="radio" name={`${id}-outcome`} checked={simulation === value}
          onChange={() => { if (value === 'success' || value === 'failure' || value === 'timeout') setSimulation(value) }} />{value[0].toUpperCase() + value.slice(1)}</label>)}
    </fieldset>
    </details>}
    {error && <p role="alert">{error}</p>}
    {validation.submitted && !valid && !Object.keys(validation.errors).length
      && <p role="alert">Check the fictional payment details or complete test verification.</p>}
    {confirmed && <p className={styles.success} role="status"><StateIcon kind="check" />Order confirmed.</p>}
    {outcome && outcome.kind !== 'successful' && outcome.kind !== 'retired' && <p role="status">{messages[outcome.kind]} {'code' in outcome && outcome.code}</p>}
    <div className={styles.paymentActions}>
      <Button disabled={locked || pending || !canSubmit || !payableAmount || confirmed} loading={busy} loadingLabel="Checking payment..."
        status={confirmed ? 'success' : error || outcome?.kind === 'failed' || outcome?.kind === 'timed_out' ? 'error' : 'idle'}
        onClick={() => {
          validation.submit(); onValidate()
          if (valid) onSubmit(method === 'upi' ? { method, option, outcome: simulation }
            : method === 'cod' ? { method, outcome: simulation === 'timeout' ? 'failure' : simulation }
              : { method, outcome: simulation })
        }}>{payableAmount ? `${method === 'cod' ? 'Place order ·' : 'Pay'} ${payableAmount}` : 'Payment total unavailable'}</Button>
    </div>
    {recoveryNeeded && <div className={styles.recovery} aria-label="Payment recovery">
      <p>Check the existing payment before starting another order. No payment request will be replayed.</p>
      <Button variant="outline" disabled={busy || pending} onClick={onCheck}>Check payment status</Button>
    </div>}
  </section>
}
