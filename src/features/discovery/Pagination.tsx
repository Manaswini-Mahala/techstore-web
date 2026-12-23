import { Button } from '../../components/Button/Button'
import styles from './Discovery.module.scss'

export interface PaginationProps {
  readonly page: number
  readonly pageCount: number
  readonly onChange: (page: number) => void
}

export function Pagination({ page, pageCount, onChange }: PaginationProps) {
  if (pageCount <= 1) return null
  const start = Math.max(1, Math.min(page - 2, pageCount - 4))
  const pages = [...new Set([1, ...Array.from({ length: Math.min(pageCount, 5) }, (_, index) => start + index), pageCount])]
  return (
    <nav className={styles.pagination} aria-label="Product pages">
      <Button variant="neutral" icon="previous" disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</Button>
      {pages.map((value, index) => (
        <span key={value} className={styles.pageNumber}>
          {index > 0 && value - pages[index - 1]! > 1 && <span aria-hidden="true">...</span>}
          <Button variant="outline" aria-label={`Page ${value}`} aria-current={page === value ? 'page' : undefined} onClick={() => onChange(value)}>{value}</Button>
        </span>
      ))}
      <Button variant="neutral" icon="next" disabled={page === pageCount} onClick={() => onChange(page + 1)}>Next</Button>
    </nav>
  )
}
