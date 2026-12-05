import { useEffect, useRef } from 'react'
import { useTools } from './context'

/* A single-key shortcut on the whole page, such as N for day and night.

   Ignored while typing (inputs, text areas, editable text, select menus),
   with any modifier held, on key repeat, and whenever the visitor has turned
   shortcuts off (the header's keyboard menu; WCAG 2.1.4). */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)
}

export function useKeyShortcut(key: string, run: () => void) {
  const { shortcuts } = useTools()
  const runRef = useRef(run)
  useEffect(() => {
    runRef.current = run
  })
  useEffect(() => {
    if (!shortcuts) return
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      if (e.key.toLowerCase() !== key) return
      e.preventDefault()
      runRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [key, shortcuts])
}
