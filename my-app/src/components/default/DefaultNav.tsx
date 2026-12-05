import { SiteDock } from '../shared/SiteDock'
import type { HeaderProps } from '../../mode/chromeContext'

/* The default site's navigation is the dock (shared/SiteDock.tsx, the same
   in every mode), at the bottom of the screen; the top of the page is left
   to the hero's scenery. Pages without it start a little below the top. */

export function DefaultNav({ overScene = false }: HeaderProps) {
  return (
    <>
      {!overScene && <div aria-hidden="true" className="h-10 sm:h-16" />}
      <SiteDock />
    </>
  )
}
