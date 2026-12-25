import styles from './StateIcon.module.scss'

export function StateIcon({ kind, active = false }: { readonly kind: 'heart' | 'menu' | 'chevron' | 'check' | 'save' | 'remove' | 'cart'; readonly active?: boolean }) {
  return <span className={styles.icon} data-kind={kind} data-active={active} aria-hidden="true">
    <span className={styles.idle} /><span className={styles.active} />
  </span>
}
