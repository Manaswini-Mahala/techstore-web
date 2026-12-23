import { useMemo, useRef, useState } from 'react'
import { ProductImage } from '../../components/ProductImage/ProductImage'
import { Button } from '../../components/Button/Button'
import { Dialog } from '../../components/Dialog/Dialog'
import type { Product } from '../../domain/models/product'
import styles from './ProductDetail.module.scss'

export function ProductGallery({ product }: { readonly product: Readonly<Product> }) {
  const images = useMemo(() => [...new Set([product.image, ...(product.images ?? [])].filter((src): src is string => Boolean(src?.trim())))], [product])
  const [view, setView] = useState({ product, index: 0, expanded: false, loaded: '' })
  const thumbnails = useRef<HTMLDivElement>(null)
  if (view.product !== product) setView({ product, index: 0, expanded: false, loaded: view.loaded === images[0] ? view.loaded : '' })
  const selected = Math.min(view.index, Math.max(0, images.length - 1))
  const src = images[selected]
  function choose(index: number, focus = false, expanded = false) {
    setView({ ...view, index, loaded: view.loaded === images[index] ? view.loaded : '', expanded })
    if (focus) {
      const thumbnail = thumbnails.current?.querySelectorAll<HTMLButtonElement>('button')[index]
      thumbnail?.focus({ preventScroll: true })
      thumbnail?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    }
  }
  return <section className={styles.gallery} aria-label="Product images">
    <div className={styles.galleryLayout}>
      <div className={styles.stage}>
        <ProductImage className={styles.mainImage} src={src} alt={images.length > 1 ? `${product.name} - image ${selected + 1} of ${images.length}` : product.name}
          width={800} height={600} loading="eager"
          onLoad={() => setView((current) => current.product === product && current.index === selected ? { ...current, loaded: src ?? '' } : current)}
          onError={() => setView((current) => current.product === product && current.index === selected
            ? { ...current, loaded: '', expanded: false } : current)} />
        {images.length > 1 && <>
          <Button className={styles.previousImage} variant="neutral" icon="previous" aria-label="Previous image" disabled={selected === 0}
            onClick={(event) => choose(selected - 1, event.detail === 0 && selected === 1)}>Previous</Button>
          <Button className={styles.nextImage} variant="neutral" icon="next" aria-label="Next image" disabled={selected === images.length - 1}
            onClick={(event) => choose(selected + 1, event.detail === 0 && selected === images.length - 2)}>Next</Button>
        </>}
        {images.length > 0 && <Button className={styles.expandImage} variant="neutral" icon="expand" aria-haspopup="dialog" disabled={!src || view.loaded !== src}
          onClick={() => setView({ ...view, expanded: true })}>Expand image</Button>}
      </div>
      {images.length > 1 && <div className={styles.thumbnails} ref={thumbnails} role="group" aria-label="Choose product image"
        onKeyDown={(event) => {
          const destinations: Record<string, number> = {
            ArrowRight: Math.min(images.length - 1, selected + 1), ArrowDown: Math.min(images.length - 1, selected + 1),
            ArrowLeft: Math.max(0, selected - 1), ArrowUp: Math.max(0, selected - 1), Home: 0, End: images.length - 1,
          }
          const index = destinations[event.key]
          if (index === undefined) return
          event.preventDefault()
          choose(index, true)
        }}>
        {images.map((image, index) => <Button key={image} variant="outline" aria-label={`Show ${product.name} image ${index + 1}`}
          aria-pressed={index === selected} onClick={() => choose(index)}>
          <ProductImage src={image} alt="" width={72} height={72} fallbackText={String(index + 1)} />
        </Button>)}
      </div>}
    </div>
    {images.length > 0 && <div className={styles.galleryNavigation}>
      {images.length > 1 && <div className={styles.dots} role="group" aria-label="Choose image position">
        {images.map((image, index) => <button key={image} type="button" aria-label={`Go to image ${index + 1}`}
          aria-pressed={index === selected} onClick={() => choose(index)} />)}
      </div>}
      <p role="status">Image {selected + 1} of {images.length}</p>
    </div>}
    <Dialog open={view.expanded && view.product === product} size="viewer" title={`Enlarged image of ${product.name}`} onClose={() => setView({ ...view, expanded: false })}>
      {view.expanded && <div className={styles.viewerStage} role="group" aria-label="Enlarged product images" tabIndex={0} onKeyDown={(event) => {
        const index = event.key === 'ArrowLeft' ? Math.max(0, selected - 1) : event.key === 'ArrowRight' ? Math.min(images.length - 1, selected + 1) : null
        if (index !== null) {
          event.preventDefault()
          if (index === 0 || index === images.length - 1) event.currentTarget.focus()
          choose(index, false, true)
        }
      }}>
        <ProductImage className={styles.viewerImage} src={src} alt={product.name} width={800} height={600} />
        {images.length > 1 && <>
          <Button className={styles.previousImage} variant="neutral" icon="previous" aria-label="Previous enlarged image" disabled={selected === 0}
            onClick={(event) => {
              if (event.detail === 0 && selected === 1) event.currentTarget.parentElement?.focus()
              choose(selected - 1, false, true)
            }}>Previous</Button>
          <Button className={styles.nextImage} variant="neutral" icon="next" aria-label="Next enlarged image" disabled={selected === images.length - 1}
            onClick={(event) => {
              if (event.detail === 0 && selected === images.length - 2) event.currentTarget.parentElement?.focus()
              choose(selected + 1, false, true)
            }}>Next</Button>
        </>}
      </div>}
    </Dialog>
  </section>
}
