import { SiteHeader } from '../layout/SiteHeader'
import type { HeaderProps } from '../../mode/chromeContext'

/* The default site's chrome: the one header bar at the top, shared with
   sketch mode (layout/SiteHeader.tsx). */

export function DefaultNav({ overScene = false }: HeaderProps) {
  return <SiteHeader overScene={overScene} />
}
