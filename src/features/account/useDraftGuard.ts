import { useEffect } from 'react'

export function useDraftGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    const departure = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === '_blank' || anchor.hasAttribute('download')
        || anchor.href === window.location.href) return
      if (!window.confirm('Discard your unsaved changes and leave this page?')) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    window.addEventListener('beforeunload', unload)
    document.addEventListener('click', departure, true)
    return () => {
      window.removeEventListener('beforeunload', unload)
      document.removeEventListener('click', departure, true)
    }
  }, [dirty])
}
