import { useMemo } from 'react'
import { useTheme } from '../theme/context'
import { paletteVars } from '../theme/timeOfDay'

/* Case study pages get the dock and a thin strip of the same sky, never the
   full scene: the hour still shows, the work stays in front. */
export function SkyStrip() {
  const { palette } = useTheme()
  const vars = useMemo(() => paletteVars(palette), [palette])
  return (
    <div
      aria-hidden="true"
      className="h-3 w-full"
      style={{ ...vars, background: 'linear-gradient(to right, var(--scene-sky-top), var(--scene-sky-horizon))' }}
    />
  )
}
