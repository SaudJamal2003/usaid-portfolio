import { useEffect, type RefObject } from 'react'
import { lockScroll } from '../../lib/smoothScroll'

/* What the phone sheets (the header's menu on phones) share while
   open: focus moves into the sheet, Tab stays inside it, Escape closes it,
   the page behind does not scroll, and on closing focus goes back to the
   button that opened it. */

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function useSheet(
  open: boolean,
  close: () => void,
  sheet: RefObject<HTMLElement | null>,
  opener: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    const before = root.style.overflow
    root.style.overflow = 'hidden'
    const unlock = lockScroll()
    const box = sheet.current
    box?.querySelector<HTMLElement>(FOCUSABLE)?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        close()
        return
      }
      if (e.key !== 'Tab' || !box) return
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      // The opener counts as part of the sheet, so Tab can reach "Close".
      if (opener.current) items.unshift(opener.current)
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const button = opener.current
    return () => {
      root.style.overflow = before
      unlock()
      document.removeEventListener('keydown', onKey)
      // Back to the opener, unless focus has already gone somewhere else
      // (a link that navigated, a tool that took over).
      const active = document.activeElement
      if (!active || active === document.body || box?.contains(active)) button?.focus()
    }
  }, [open, close, sheet, opener])
}
