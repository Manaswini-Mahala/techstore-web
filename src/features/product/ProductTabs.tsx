import { useId, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import type { Ref } from 'react'
import type { Product, ProductSource } from '../../domain/models/product'
import { contentDisclosure } from '../../components/ProductContent/presentation'
import { ProductReviews } from './ProductReviews'
import type { ReviewStorage } from './ProductReviews'
import { demonstrationDisclosure, hasDemonstration, productSpecificationLabel } from './presentation'
import styles from './ProductTabs.module.scss'

const labels = ['Overview', 'Specifications', 'Reviews', 'Q&A', 'Support'] as const
export interface ProductTabsHandle { openReviews(): void }
interface ProductTabsProps {
  readonly product: Readonly<Product> | null
  readonly source: ProductSource
  readonly revision?: number
  readonly storage?: ReviewStorage
  readonly ref?: Ref<ProductTabsHandle>
  readonly showDemonstrationNotice?: boolean
}

export function ProductTabs({ product, source, revision = 0, storage, ref, showDemonstrationNotice = true }: ProductTabsProps) {
  const id = useId()
  const [selected, setSelected] = useState(0)
  const [focused, setFocused] = useState(0)
  const [reviewRequest, setReviewRequest] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const viewport = useRef<HTMLDivElement>(null)
  const reviewHeading = useRef<HTMLHeadingElement>(null)
  const focusInPanel = useRef(false)
  useImperativeHandle(ref, () => ({
    openReviews() {
      setSelected(2)
      setFocused(2)
      setReviewRequest((value) => value + 1)
      if (viewport.current) viewport.current.scrollTop = 0
    },
  }), [])
  useLayoutEffect(() => {
    if (focusInPanel.current) {
      tabs.current[selected]?.focus()
      focusInPanel.current = false
    }
  }, [product, selected])
  useLayoutEffect(() => {
    if (reviewRequest > 0) {
      reviewHeading.current?.focus({ preventScroll: true })
      reviewHeading.current?.scrollIntoView?.({ block: 'center' })
    }
  }, [reviewRequest])
  const specifications = Object.entries(product?.specifications ?? {}).filter(([key, value]) => key.trim() && value.trim())
  const origins = product?.pdpContentOrigins
  return <section className={styles.tabs} aria-labelledby={`${id}-heading`} hidden={!product}>
    <h2 id={`${id}-heading`}>Product Details</h2>
    <div role="tablist" aria-label="Product details" className={styles.navigation}>
      {labels.map((label, index) => <button key={label} ref={(node) => { tabs.current[index] = node }}
        type="button" role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`}
        aria-selected={selected === index} tabIndex={focused === index ? 0 : -1}
        onClick={() => {
          setSelected(index)
          setFocused(index)
          if (viewport.current) viewport.current.scrollTop = 0
        }}
        onKeyDown={(event) => {
          const next = event.key === 'ArrowRight' ? (index + 1) % labels.length
            : event.key === 'ArrowLeft' ? (index + labels.length - 1) % labels.length
              : event.key === 'Home' ? 0 : event.key === 'End' ? labels.length - 1 : null
          if (next === null) return
          event.preventDefault()
          setFocused(next)
          tabs.current[next]?.focus()
        }}>{label}</button>)}
    </div>
    <div ref={viewport} className={styles.viewport}
      onFocusCapture={() => { focusInPanel.current = true }}
      onBlurCapture={(event) => {
        if (event.relatedTarget instanceof Node) focusInPanel.current = event.currentTarget.contains(event.relatedTarget)
      }}>
      {labels.map((label, index) => <div key={label} role="tabpanel" id={`${id}-panel-${index}`}
        aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={selected !== index} className={styles.panel}>
        {product && <>
          {label === 'Overview' && <>
            <p>{product.description?.trim() ? product.description : 'No product overview has been supplied.'}</p>
            {contentDisclosure(origins?.description) && <p className={styles.disclosure}>{contentDisclosure(origins?.description)}</p>}
            {product.brand?.trim() && <p>Brand: {product.brand}</p>}
            {product.category?.trim() && <p>Category: {product.category}</p>}
          </>}
          {label === 'Specifications' && (specifications.length ? <dl className={styles.specifications}>
            {specifications.map(([key, value]) => <div key={key}>
              <dt>{productSpecificationLabel(key)}</dt><dd>{value}
                {contentDisclosure(origins?.specifications?.[key]) && <small className={styles.disclosure}>{contentDisclosure(origins?.specifications?.[key])}</small>}
              </dd>
            </div>)}
          </dl> : <p>No product specifications have been supplied.</p>)}
          {label === 'Reviews' && <ProductReviews key={`${source}:${product.id}:${revision}`} product={product} source={source} storage={storage} headingRef={reviewHeading} />}
          {label === 'Q&A' && ((product.qAndA?.length ?? 0) > 0 ? product.qAndA?.map((entry, position) => <section key={position} className={styles.question}>
            <p className={styles.disclosure}>{entry.demonstration || origins?.qAndA?.kind === 'demonstration' || product.pdpContentProvenance?.kind === 'demonstration' ? 'Example Q&A - not manufacturer-verified' : 'Supplied Q&A'}</p>
            <h3>{entry.question}</h3><p>{entry.answer?.trim() || 'An answer has not been supplied.'}</p>
          </section>) : <p>No questions and answers have been supplied.</p>)}
          {label === 'Support' && <>
            {([['Warranty', product.warranty], ['Delivery', product.delivery?.text], ['Returns', product.returnPolicy], ['Support', product.support?.text]] as const).map(([name, value]) => <div key={name}>
              <p>{value?.trim() ? `${name} (supplied information): ${value}` : `${name} information has not been supplied.`}</p>
              {name === 'Support' && contentDisclosure(origins?.support?.text) && <p className={styles.disclosure}>{contentDisclosure(origins?.support?.text)}</p>}
            </div>)}
            {(product.support?.links ?? []).map((link) => <p key={link.url}><a href={link.url}>{link.label}</a></p>)}
            {contentDisclosure(origins?.support?.links) && <p className={styles.disclosure}>{contentDisclosure(origins?.support?.links)}</p>}
          </>}
        </>}
      </div>)}
    </div>
    {product && showDemonstrationNotice && hasDemonstration(product) && <p className={styles.disclosure}>{demonstrationDisclosure}</p>}
  </section>
}
