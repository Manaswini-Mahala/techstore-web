import { useRef, useState } from 'react'
import { FormFields } from '../../components/FormFields/FormFields'
import { Button } from '../../components/Button/Button'
import { useFieldValidation } from '../../hooks/useFieldValidation'
import { profileLabels as labels, createProfileSchema } from '../../domain/config/profile-forms.js'
import { profileFormValues, validateProfileForm, changedProfilePatch } from '../../domain/forms/profile.js'
import type { AccountProfile, MutationResult, ProfilePatch } from '../../domain/models/account'
import type { FormValues } from '../../domain/models/forms'
import { useDraftGuard } from './useDraftGuard'
import styles from './Account.module.scss'

const schema = createProfileSchema()
export function ProfileView({ profile, pending, onSave, onReview }: {
  readonly profile: AccountProfile
  readonly pending: boolean
  readonly onSave: (patch: ProfilePatch) => Promise<MutationResult>
  readonly onReview: () => Promise<unknown>
}) {
  const [editing, setEditing] = useState(false)
  const [edits, setEdits] = useState<FormValues>({})
  const [locked, setLocked] = useState(false)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const ref = useRef<HTMLFormElement>(null)
  const values = { ...profileFormValues(profile), ...edits }
  const validation = useFieldValidation(validateProfileForm(values).errors, ref)
  useDraftGuard(editing && Object.keys(edits).length > 0)
  const disabled = pending || saving
  async function save() {
    if (!validation.submit() || disabled || locked) return
    const patch = changedProfilePatch(values, profile)
    if (!patch) { setEditing(false); setEdits({}); validation.reset(); return }
    setSaving(true)
    try {
      const result = await onSave(patch)
      if (result.refresh === 'retired') return
      if (result.outcome === 'committed') {
        setEditing(false); setEdits({}); validation.reset()
        setMessage(result.refresh === 'succeeded' ? labels.saved : labels.committed)
      } else {
        setLocked(result.outcome === 'uncertain')
        setMessage(result.outcome === 'uncertain' ? labels.uncertain : labels.rejected)
      }
    } finally { setSaving(false) }
  }
  return <form ref={ref} className={styles.card} noValidate onSubmit={(event) => { event.preventDefault(); void save() }}>
    <div className={styles.header}><h2>{labels.heading}</h2>{!editing && <Button variant="outline"
      onClick={() => { setEditing(true); setMessage('') }}>{labels.edit}</Button>}</div>
    <FormFields schema={schema} values={values} layout="schema" errors={editing ? validation.errors : {}} disabled={disabled}
      runtime={Object.fromEntries(schema.fields.map((field) => [field.id, {
        readOnly: !editing || field.id === 'email',
        help: editing ? field.id === 'mobile' ? labels.mobileHelp : field.id === 'dateOfBirth' ? labels.dateHelp : '' : '',
      }]))}
      onBlur={validation.onBlur} onChange={(id, value) => setEdits((previous) => ({ ...previous, [id]: value }))} />
    {message && <p role={locked || message === labels.rejected ? 'alert' : 'status'}>{message}</p>}
    {locked && <Button variant="outline" disabled={disabled} onClick={() => {
      setSaving(true)
      void onReview().then(() => { setLocked(false); setMessage(labels.reviewed) }, (error: unknown) => {
        console.error('PROFILE_REVIEW_FAILED', error); setMessage(labels.unavailable)
      }).finally(() => setSaving(false))
    }}>{labels.review}</Button>}
    {editing && <div className={styles.actions}><Button variant="outline" disabled={disabled} onClick={() => {
      setEditing(false); setEdits({}); setLocked(false); setMessage(''); validation.reset()
    }}>{labels.cancel}</Button><Button type="submit" loading={disabled} disabled={locked} loadingLabel={labels.saving}>{labels.save}</Button></div>}
  </form>
}
