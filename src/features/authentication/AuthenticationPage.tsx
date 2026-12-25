import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useAuthState } from '../../hooks/useAuthState'
import { initializeValues } from '../../domain/forms/validation.js'
import { validateAuthForm } from '../../domain/forms/auth-validation.js'
import { authLabels, authPresentation, authSchemas } from '../../domain/config/auth-forms.js'
import { buildAuthModeUrl, readAuthDestination } from '../../domain/utils/auth-navigation.js'
import { AuthServiceError } from '../../domain/services/auth-service.js'
import { AuthenticationView, type AuthenticationMode } from './AuthenticationView'

export function AuthenticationPage({ mode }: { mode: AuthenticationMode }) {
  const location = useLocation()
  return <AuthenticationEntry key={`${location.pathname}${location.search}`} mode={mode} />
}

function AuthenticationEntry({ mode }: { mode: AuthenticationMode }) {
  const runtime = useRuntime()
  const snapshot = useAuthState()
  const location = useLocation()
  const navigate = useNavigate()
  const [values, setValues] = useState(() => initializeValues(authSchemas[mode]))
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set())
  const [submitted, setSubmitted] = useState(false)
  const [feedback, setFeedback] = useState({ error: '', success: '', busy: false })
  const [retryDelay, setRetryDelay] = useState(0)
  const owner = useRef(false)
  const flight = useRef(false)
  const href = new URL(`${location.pathname}${location.search}`, window.location.origin).href
  const destination = readAuthDestination(href)
  const recovery = mode === 'forgot-password' || mode === 'reset-password'
  const pending = feedback.busy || snapshot.operation.phase === 'pending'

  useEffect(() => {
    owner.current = true
    return () => { owner.current = false }
  }, [])
  useEffect(() => {
    if (!retryDelay) return
    const timer = window.setTimeout(() => setRetryDelay(0), retryDelay)
    return () => window.clearTimeout(timer)
  }, [retryDelay])
  useEffect(() => {
    const clear = () => setValues(initializeValues(authSchemas[mode]))
    window.addEventListener('pagehide', clear)
    return () => window.removeEventListener('pagehide', clear)
  }, [mode])

  function clearSensitive() {
    setValues((previous) => initializeValues(authSchemas[mode], {
      ...previous, ...Object.fromEntries(authSchemas[mode].fields.filter((field) => field.type === 'password').map((field) => [field.id, ''])),
    }))
  }

  async function execute(action: () => Promise<unknown>, success = '', goToDestination = false) {
    if (flight.current || pending) return
    flight.current = true
    setFeedback({ error: '', success: '', busy: true })
    try {
      await action()
      if (!owner.current) return
      clearSensitive()
      if (mode === 'reset-password' && success) runtime.clearResetToken()
      setFeedback({
        error: '', busy: false,
        success: mode === 'reset-password' && success && runtime.identity.getSnapshot().status === 'unavailable'
          ? authLabels.resetSessionUnavailable : success,
      })
      if (goToDestination) void navigate(destination, { replace: true })
    } catch (error) {
      if (!owner.current) return
      if (!(error instanceof AuthServiceError)) console.error('Authentication presentation command failed.', error)
      const failure = error instanceof AuthServiceError ? error : runtime.identity.getSnapshot().operation.failure
      let message: string = authLabels.failed
      if (failure?.code === 'INVALID_CREDENTIALS') message = authLabels.invalidCredentials
      else if (failure?.code === 'SESSION_ALREADY_ACTIVE') message = authLabels.active
      else if (failure?.code === 'RATE_LIMITED') {
        message = authLabels.limited
        setRetryDelay(Math.max(1, failure.retryAfter) * 1000)
      } else if (failure?.code === 'INVALID_RESET_TOKEN') {
        message = authLabels.resetInvalid
        runtime.clearResetToken()
        clearSensitive()
      } else if (failure?.uncertain) {
        message = authPresentation[mode].uncertain
        clearSensitive()
        if (mode === 'reset-password') runtime.clearResetToken()
      }
      setFeedback({ error: message, success: '', busy: false })
    } finally {
      flight.current = false
    }
  }

  function submit() {
    if (pending || retryDelay !== 0 || (!recovery && snapshot.status !== 'anonymous')) return
    setSubmitted(true)
    const checked = validateAuthForm(mode, values)
    if (!checked.valid) return
    const text = (id: string) => String(checked.values[id] ?? '')
    if (mode === 'login') {
      void execute(() => runtime.authentication.login({ email: text('email'), password: text('password'), rememberMe: checked.values.rememberMe === true }), '', true)
    } else if (mode === 'register') {
      void execute(() => runtime.authentication.register({ fullName: text('fullName'), email: text('email'), password: text('password'), confirmPassword: text('confirmPassword') }), authLabels.accepted)
    } else if (mode === 'forgot-password') {
      void execute(() => runtime.authentication.requestPasswordReset({ email: text('email') }), authLabels.forgotAccepted)
    } else {
      const token = runtime.getResetToken()
      if (!token) return
      void execute(() => runtime.authentication.resetPassword({ token, newPassword: text('newPassword'), confirmPassword: text('confirmPassword') }), authLabels.resetSuccess)
    }
  }

  const errors = Object.fromEntries(Object.entries(validateAuthForm(mode, values).errors).filter(([id]) => submitted || touched.has(id)))
  const unavailable = snapshot.status === 'unavailable'
  const missingReset = mode === 'reset-password' && !runtime.getResetToken() && !feedback.success
  return <AuthenticationView mode={mode} values={values} errors={errors} pending={pending}
    checking={!recovery && snapshot.status === 'unknown' && snapshot.operation.phase !== 'failed'}
    disabled={(!recovery && snapshot.status !== 'anonymous')
      || snapshot.operation.failure?.code === 'AUTHENTICATION_DISABLED' || retryDelay !== 0 || missingReset}
    authenticated={snapshot.status === 'authenticated'} resetAvailable={!!runtime.getResetToken()}
    error={feedback.error || (missingReset ? authLabels.resetMissing : unavailable ? authLabels.unavailable : '')}
    success={feedback.success}
    alternateUrl={buildAuthModeUrl(mode === 'login' ? 'register' : 'login', destination, href)}
    forgotUrl={buildAuthModeUrl('forgot-password', destination, href)}
    onChange={(id, value) => {
      if (pending) return
      setValues((previous) => ({ ...previous, [id]: value }))
      setFeedback({ error: '', success: '', busy: false })
    }}
    onBlur={(id) => setTouched((previous) => new Set([...previous, id]))}
    onSubmit={submit} onRetry={() => { void execute(() => runtime.authentication.restoreSession()) }}
    onContinue={() => {
      if (snapshot.status === 'authenticated' && !pending) void navigate(destination, { replace: true })
    }}
    onLogout={() => { clearSensitive(); void execute(() => runtime.authentication.logout()) }} />
}
