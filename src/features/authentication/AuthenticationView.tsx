import { useRef } from 'react'
import { Link } from 'react-router-dom'
import type { FormErrors, FormValues, FieldValue } from '../../domain/models/forms'
import { authLabels, authPresentation, authSchemas, passwordRequirements } from '../../domain/config/auth-forms.js'
import { inspectPasswordRequirements } from '../../domain/forms/auth-validation.js'
import { FormFields } from '../../components/FormFields/FormFields'
import { Button } from '../../components/Button/Button'
import styles from './AuthenticationView.module.scss'

export type AuthenticationMode = keyof typeof authSchemas
export interface AuthenticationViewProps {
  readonly mode: AuthenticationMode
  readonly values: FormValues
  readonly errors?: FormErrors
  readonly pending?: boolean
  readonly checking?: boolean
  readonly disabled?: boolean
  readonly authenticated?: boolean
  readonly success?: string
  readonly error?: string
  readonly resetAvailable?: boolean
  readonly alternateUrl: string
  readonly forgotUrl: string
  readonly onChange: (id: string, value: FieldValue) => void
  readonly onBlur: (id: string) => void
  readonly onSubmit: () => void
  readonly onRetry: () => void
  readonly onContinue: () => void
  readonly onLogout: () => void
}

export function AuthenticationView({
  mode, values, errors = {}, pending, checking, disabled, authenticated, success, error,
  resetAvailable, alternateUrl, forgotUrl, onChange, onBlur, onSubmit, onRetry, onContinue, onLogout,
}: AuthenticationViewProps) {
  const form = useRef<HTMLFormElement>(null)
  const recovery = mode === 'forgot-password' || mode === 'reset-password'
  const requirements = inspectPasswordRequirements(String(values[mode === 'reset-password' ? 'newPassword' : 'password'] ?? ''))
  return <section className={styles.shell}>
    <div className={styles.artwork} aria-hidden="true" />
    <div className={styles.card} aria-busy={pending || checking || undefined}>
      <h1>{mode === 'login' ? 'Sign in' : authPresentation[mode].heading}</h1>
      {authPresentation[mode].description && <p>{authPresentation[mode].description}</p>}
      {resetAvailable && mode === 'reset-password' && !success && <p>{authLabels.resetReceived}</p>}
      {checking && <p role="status">{authLabels.checking}</p>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {success && <p role="status" className={styles.success}>{success}</p>}
      {authenticated && !recovery ? <>
        <p role="status">{authLabels.signedIn}</p>
        <Button disabled={pending} onClick={onContinue}>{authLabels.continue}</Button>
        <Button variant="quiet" disabled={pending} onClick={onLogout}>{authLabels.logout}</Button>
      </> : !checking && !success && <form ref={form} noValidate onSubmit={(event) => {
        event.preventDefault()
        if (disabled || pending) return
        onSubmit()
        queueMicrotask(() => form.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus())
      }}>
        <FormFields schema={authSchemas[mode]} values={values} errors={errors}
          disabled={disabled || pending} onChange={onChange} onBlur={onBlur} />
        {(mode === 'register' || mode === 'reset-password') && <ul className={styles.requirements} aria-label="Password requirements">
          {passwordRequirements.map(({ id, label }) => <li key={id} data-met={requirements[id as keyof typeof requirements]}>
            {requirements[id as keyof typeof requirements] ? 'Met: ' : 'Required: '}{label}
          </li>)}
        </ul>}
        {mode === 'login' && <Link className={styles.forgot} to={forgotUrl}>{authLabels.forgot}</Link>}
        <Button className={styles.submit} type="submit" disabled={disabled}
          status={pending ? 'pending' : 'idle'} loadingLabel={authLabels.pending}>
          {mode === 'login' ? 'Sign in' : authLabels[mode]}
        </Button>
      </form>}
      {!checking && error && <Button variant="outline" disabled={pending} onClick={onRetry}>{authLabels.verify}</Button>}
      {mode === 'forgot-password' && !success && <aside className={styles.instructions}>
        <strong>{authLabels.resetInstructions}</strong><p>{authLabels.resetLifetime}</p>
      </aside>}
      {!checking && (!authenticated || recovery) && <p className={styles.alternate}>
        {!recovery && (mode === 'login' ? `${authLabels.signupPrompt} ` : `${authLabels.loginPrompt} `)}
        <Link to={alternateUrl}>{recovery ? authLabels.backToLogin : mode === 'login' ? authLabels.signup : 'Sign in'}</Link>
      </p>}
    </div>
  </section>
}
