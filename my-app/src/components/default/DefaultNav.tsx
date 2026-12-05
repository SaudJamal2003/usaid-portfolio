import { SiteHeader } from '../layout/SiteHeader'
import { SiteDock } from '../shared/SiteDock'
import type { HeaderProps } from '../../mode/chromeContext'

/* The default site's chrome: the header pill at the top and the dock at
   the bottom, both shared with sketch mode (layout/SiteHeader.tsx,
   shared/SiteDock.tsx). */

export function DefaultNav({ overScene = false }: HeaderProps) {
  return (
    <>
      <SiteHeader overScene={overScene} />
      <SiteDock />
    </>
  )
}
