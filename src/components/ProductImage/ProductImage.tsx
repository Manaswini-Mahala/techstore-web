import { useState } from 'react'
import { PRODUCT_IMAGE_UNAVAILABLE_TEXT } from '../../domain/constants/product-constants.js'
import styles from './ProductImage.module.scss'
import { Skeleton } from '../Skeleton/Skeleton'

export interface ProductImageProps {
  readonly src?: string
  readonly alt: string
  readonly loading?: 'eager' | 'lazy'
  readonly width?: number
  readonly height?: number
  readonly fallbackText?: string
  readonly className?: string
  readonly onLoad?: () => void
  readonly onError?: () => void
}

function ImageAsset({
  src,
  alt,
  loading,
  width,
  height,
  fallbackText,
  onLoad,
  onError,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)

  if (!src?.trim() || failed) {
    return (
      <span
        className={styles.fallback}
        role={alt ? 'img' : undefined}
        aria-label={alt ? `${alt}: ${PRODUCT_IMAGE_UNAVAILABLE_TEXT}` : undefined}
        aria-hidden={!alt || undefined}
      >
        {fallbackText}
      </span>
    )
  }

  return (
    <>
    {!loaded && <Skeleton shape="block" className={styles.placeholder} />}
    <img
      className={styles.image}
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      width={width}
      height={height}
      data-loaded={loaded}
      onLoad={() => { setLoaded(true); onLoad?.() }}
      onError={() => { setFailed(true); onError?.() }}
    />
    </>
  )
}

export function ProductImage({
  src,
  alt,
  loading = 'lazy',
  width = 480,
  height = 360,
  fallbackText = PRODUCT_IMAGE_UNAVAILABLE_TEXT,
  className,
  onLoad,
  onError,
}: ProductImageProps) {
  return (
    <span
      className={[styles.media, className].filter(Boolean).join(' ')}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {/* A new media identity retries independently of the previous image's failure. */}
      <ImageAsset
        key={src}
        src={src}
        alt={alt}
        loading={loading}
        width={width}
        height={height}
        fallbackText={fallbackText}
        onLoad={onLoad}
        onError={onError}
      />
    </span>
  )
}
