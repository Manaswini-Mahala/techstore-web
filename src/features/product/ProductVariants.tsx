import { SwatchGroup } from '../../components/SwatchGroup/SwatchGroup'
import type { ProductDetailVariantState } from '../../domain/models/product-detail'
import styles from './ProductDetail.module.scss'

export function ProductVariants({ variants, onSelect }: {
  readonly variants: ProductDetailVariantState
  readonly onSelect: (groupId: string, optionId: string) => void
}) {
  if (!variants.variantGroups.length) return null
  const modern = variants.catalogueProduct.variants?.legacy === false
  return <div className={styles.variants}>
    {modern && <p>Choose any option to change configuration. Conflicting choices are cleared; unavailable options remain selectable.</p>}
    {variants.variantGroups.map((group) => <SwatchGroup key={group.id} group={group}
      selectedOptionId={variants.variantSelections[group.id] ?? null} onSelect={onSelect}
      optionStates={modern ? Object.fromEntries(
        (variants.variantOptions[group.id] ?? []).map((option) => [option.id, { unavailable: !option.compatible || !option.available }]),
      ) : undefined} />)}
    {variants.selectionSummary && <p role="status">Selected {variants.selectionSummary}</p>}
    {variants.variantStatus === 'sold-out' && <p role="status">This variant is sold out.</p>}
  </div>
}
