import { useId } from 'react'
import type { ProductVariantAxis, ProductVariantPresentation } from '../../domain/models/product'
import { ProductImage } from '../ProductImage/ProductImage'
import styles from './SwatchGroup.module.scss'

export interface SwatchOptionState {
  readonly disabled?: boolean
  readonly unavailable?: boolean
}

export interface SwatchGroupProps {
  readonly group: ProductVariantAxis
  readonly selectedOptionId: string | null
  readonly optionStates?: Readonly<Record<string, SwatchOptionState>>
  readonly disabled?: boolean
  readonly describedBy?: string
  readonly onSelect: (groupId: string, optionId: string) => void
}

function SwatchMedia({ presentation }: { readonly presentation?: ProductVariantPresentation }) {
  if (!presentation || presentation.kind === 'text') return null
  if (presentation.kind === 'color') {
    if (!/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(presentation.value)) {
      throw new TypeError('Swatch colors must be three- or six-digit hexadecimal values.')
    }
    return <span className={styles.color} style={{ backgroundColor: presentation.value }} aria-hidden="true" />
  }
  const url = new URL(presentation.src, 'https://swatch-validation.invalid')
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new TypeError('Swatch images must use HTTP or HTTPS without URL credentials.')
  }
  return <ProductImage className={styles.image} src={presentation.src} alt="" width={32} height={32} fallbackText="" />
}

export function SwatchGroup({
  group,
  selectedOptionId,
  optionStates,
  disabled,
  describedBy,
  onSelect,
}: SwatchGroupProps) {
  const instanceId = useId()
  const ids = new Set(group.options.map(({ id }) => id))
  if (!group.id.trim() || !group.label.trim() || !group.options.length
    || ids.size !== group.options.length
    || group.options.some(({ id, label }) => !id.trim() || !label.trim())) {
    throw new TypeError('Swatches require a named group and uniquely identified, named options.')
  }
  if (selectedOptionId !== null && !ids.has(selectedOptionId)) {
    throw new RangeError('Unknown swatch selection.')
  }
  const selectedLabel = group.options.find(({ id }) => id === selectedOptionId)?.label

  return (
    <fieldset className={styles.group} disabled={disabled} aria-describedby={describedBy}>
      <legend className={styles.legend}>
        {group.label}{selectedLabel && <>: <span className={styles.selected}>{selectedLabel}</span></>}
      </legend>
      <div className={styles.options}>
        {group.options.map((option, index) => {
          const state = optionStates && Object.hasOwn(optionStates, option.id) ? optionStates[option.id] : undefined
          const statusId = `${instanceId}-${index}-status`
          return (
            <label key={option.id} className={styles.option} data-unavailable={state?.unavailable || undefined}>
              <input
                className={styles.input}
                type="radio"
                name={`swatch-${instanceId}`}
                value={option.id}
                aria-label={option.label}
                checked={selectedOptionId === option.id}
                disabled={state?.disabled}
                aria-describedby={state?.unavailable ? statusId : undefined}
                onChange={(event) => {
                  if (event.currentTarget.checked) onSelect(group.id, option.id)
                }}
              />
              <SwatchMedia presentation={option.presentation} />
              <span className={styles.text}>{option.label}</span>
              {state?.unavailable && <span id={statusId} className={styles.status}>Unavailable</span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
