import type { CSSProperties } from 'react'
import styles from './Skeleton.module.scss'

export interface SkeletonProps {
  readonly shape?: 'line' | 'block' | 'circle'
  readonly className?: string
  readonly style?: CSSProperties
}

export function Skeleton({ shape = 'line', className, style }: SkeletonProps) {
  return <span aria-hidden="true" className={[styles.skeleton, styles[shape], className].filter(Boolean).join(' ')} style={style} />
}
