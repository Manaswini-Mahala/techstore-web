import { useEffect } from 'react'
import { useRuntime } from '../../app/runtime/runtime-context'
import { useExternalStore } from '../../hooks/useExternalStore'
import { useToast } from '../../components/Toast/toast-context'
import { Button } from '../../components/Button/Button'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { AccountLayout } from './AccountLayout'
import { ProfileView } from './ProfileView'
import { useAuthState } from '../../hooks/useAuthState'
import { Link } from 'react-router-dom'
import styles from './Account.module.scss'

export function ProfilePage() {
  const runtime = useRuntime()
  const value = useExternalStore(runtime.accountView)
  const toast = useToast()
  const auth = useAuthState()
  useEffect(() => { void runtime.account.loadProfile().catch((error: unknown) => {
    console.error('PROFILE_LOAD_FAILED', error)
  }) }, [runtime])
  const profile = value.profileView ?? (value.owner && auth.customer && value.profile.data
    ? { ...auth.customer, ...value.profile.data } : null)
  return <AccountLayout><header className={styles.heading}><h1>My Profile</h1><p>Manage your personal information.</p></header>
    {profile ? <ProfileView key={JSON.stringify(value.owner)} profile={profile} pending={value.pending.profile}
      onReview={runtime.account.loadProfile} onSave={async (patch) => {
        const owner = runtime.account.getSnapshot().owner
        const result = await runtime.account.updateProfile(patch)
        if (runtime.account.getSnapshot().owner === owner && result.refresh !== 'retired') toast?.notify({
          message: result.outcome === 'committed' ? 'Your profile changes were saved.'
            : result.outcome === 'uncertain' ? 'Save outcome uncertain. Review your profile before saving again.' : 'Profile changes were not saved.',
          tone: result.outcome === 'committed' ? 'success' : result.outcome === 'uncertain' ? 'warning' : 'error',
        })
        return result
      }} /> : value.profile.status === 'error' ? <div className={styles.card}><p role="alert">Your profile is unavailable.</p>
        <Button variant="outline" onClick={() => { void runtime.account.loadProfile().catch((error: unknown) => console.error('PROFILE_LOAD_FAILED', error)) }}>Retry profile</Button></div>
      : <div className={styles.skeleton} role="status" aria-label="Loading your profile"><Skeleton shape="line" /><Skeleton shape="line" /></div>}
    {profile && value.profile.status === 'error' && <p role="alert">Current profile verification failed. Review your retained edits before another save.</p>}
    <section className={styles.card}><h2>Account security</h2><p>Your email is read-only. Use the existing password reset workflow to reset your password.</p>
      <p>Saving a mobile number does not verify ownership. Cash on Delivery uses separate simulated mobile verification at checkout.</p>
      <Link to={`/forgot-password?source=${runtime.configuration.catalogue.source}`}>Reset password</Link>
    </section>
  </AccountLayout>
}
