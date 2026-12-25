import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { ProductCard } from '../../components/ProductCard/ProductCard'
import { ProductCardSkeleton } from '../../components/ProductCard/ProductCardSkeleton'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import type { PricePresentation } from '../../components/ProductPrice/ProductPrice'
import type { Product, ProductSource } from '../../domain/models/product'
import type { ProductCardActions } from '../../components/ProductCard/ProductCard.types'
import { buildProductUrl } from '../../domain/utils/product-navigation.js'
import { availabilityPresentation } from './presentation'
import styles from './RelatedProducts.module.scss'

interface RelatedProductsProps {
  readonly products: readonly Product[]
  readonly source: ProductSource
  readonly priceFor: (product: Product) => PricePresentation
  readonly actionsFor?: (product: Readonly<Product>) => ProductCardActions
}

export function RelatedProductsSkeleton() {
  return <section className={styles.related} aria-hidden="true">
    <div className={styles.toolbar}><h2>You May Also Like</h2>
      <div className={styles.controls}><Skeleton shape="circle" /><Skeleton shape="circle" /></div>
    </div>
    <div className={styles.list}>
      {[0, 1].map(index => <div key={index} className={styles.slide}><ProductCardSkeleton presentation="summary" /></div>)}
    </div>
  </section>
}

function stride(node: HTMLUListElement) {
  return node.children.length > 1
    ? Math.abs(node.children[1]!.getBoundingClientRect().left - node.children[0]!.getBoundingClientRect().left)
    : node.clientWidth
}
function scrollToPosition(node: HTMLUListElement, start: number, behavior: ScrollBehavior = 'instant') {
  const direction = getComputedStyle(node).direction === 'rtl' ? -1 : 1
  const left = start * stride(node) * direction
  if (node.scrollTo) node.scrollTo({ left, behavior })
  else node.scrollLeft = left
}

export function RelatedProducts({ products, source, priceFor, actionsFor }: RelatedProductsProps) {
  const id = useId()
  const list = useRef<HTMLUListElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const keyboardMove = useRef(false)
  const [windowState, setWindow] = useState({ products, size: 1, position: 0 })
  if (windowState.products !== products) setWindow({ ...windowState, products, position: 0 })
  const lastPage = Math.max(0, Math.floor((products.length - 1) / windowState.size) * windowState.size)
  const position = Math.min(windowState.position, lastPage)
  const end = Math.min(position + windowState.size, products.length)
  const currentWindow = useRef({ products, size: windowState.size, position })
  useLayoutEffect(() => {
    const previous = currentWindow.current
    const behavior = previous.products === products && previous.size === windowState.size && previous.position !== position ? 'auto' : 'instant'
    currentWindow.current = { products, size: windowState.size, position }
    if (!list.current) return
    scrollToPosition(list.current, position, behavior)
    if (keyboardMove.current) {
      list.current.children[position]?.querySelector('a')?.focus()
      keyboardMove.current = false
    }
  }, [products, windowState.size, position])
  useEffect(() => {
    const node = list.current
    if (!node) return
    let active = true
    const media = matchMedia('(min-width: 600px)')
    function resize() {
      if (!active) return
      clearTimeout(timer.current)
      const size = media.matches ? 2 : 1
      const focused = Array.from(node!.children).findIndex((child) => child.contains(document.activeElement))
      const start = focused < 0 ? currentWindow.current.position : focused
      const next = Math.min(Math.floor(start / size) * size, Math.max(0, Math.floor((products.length - 1) / size) * size))
      setWindow((value) => value.size === size && value.position === next ? value : { ...value, size, position: next })
      scrollToPosition(node!, next)
    }
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
    observer?.observe(node)
    media.addEventListener('change', resize)
    window.addEventListener('resize', resize)
    resize()
    return () => {
      active = false
      clearTimeout(timer.current)
      observer?.disconnect()
      media.removeEventListener('change', resize)
      window.removeEventListener('resize', resize)
    }
  }, [products])
  function move(start: number, keyboard = false) {
    const next = Math.min(lastPage, Math.max(0, Math.round(start / windowState.size) * windowState.size))
    keyboardMove.current = keyboard
    if (next === position) {
      if (keyboard) list.current?.children[next]?.querySelector('a')?.focus()
      keyboardMove.current = false
    } else setWindow((value) => ({ ...value, position: next }))
  }
  return <section className={styles.related} aria-labelledby={`${id}-heading`} aria-roledescription="carousel">
    <div className={styles.toolbar}>
      <h2 id={`${id}-heading`}>You May Also Like</h2>
      {products.length > windowState.size && <div className={styles.controls}>
        <Button variant="neutral" icon="previous" aria-label="Previous products" aria-controls={`${id}-list`}
          disabled={position === 0} onClick={() => move(position - windowState.size)}>Previous</Button>
        <Button variant="neutral" icon="next" aria-label="Next products" aria-controls={`${id}-list`}
          disabled={end === products.length} onClick={() => move(position + windowState.size)}>Next</Button>
      </div>}
    </div>
    {!products.length ? <p>No related products found.</p> : <>
      <ul ref={list} id={`${id}-list`} className={styles.list} data-page-size={windowState.size}
        data-odd={windowState.size === 2 && products.length > 2 && products.length % 2 === 1}
        aria-label="Related product slides" tabIndex={0}
        onKeyDown={(event) => {
          const direction = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1
          const start = event.key === 'ArrowRight' ? position + windowState.size * direction
            : event.key === 'ArrowLeft' ? position - windowState.size * direction
              : event.key === 'Home' ? 0 : event.key === 'End' ? lastPage : null
          if (start === null) return
          event.preventDefault()
          move(start, true)
        }}
        onScroll={() => {
          clearTimeout(timer.current)
          timer.current = setTimeout(() => {
            const node = list.current
            if (!node) return
            const distance = stride(node)
            if (distance <= 0) return
            const size = currentWindow.current.size
            const start = Math.round(Math.abs(node.scrollLeft) / distance / size) * size
            const next = Math.min(start, Math.max(0, Math.floor((products.length - 1) / size) * size))
            setWindow((value) => value.position === next ? value : { ...value, position: next })
          }, 100)
        }}>
        {products.map((product, index) => <li key={product.id} className={styles.slide} inert={index < position || index >= end}>
          <ProductCard product={product} destination={{ to: buildProductUrl(product.id, source) }}
            actions={actionsFor?.(product)}
            price={priceFor(product)} availability={availabilityPresentation(product)} presentation="summary" />
        </li>)}
      </ul>
      <p className="ds-visually-hidden" role="status" aria-atomic="true">{`Products ${position + 1}\u2013${end} of ${products.length}`}</p>
    </>}
  </section>
}
