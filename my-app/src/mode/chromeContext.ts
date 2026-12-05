import { createContext, type ComponentType } from 'react'
import { DefaultNav } from '../components/default/DefaultNav'
import { DefaultFooter } from '../components/default/DefaultFooter'

/* The chrome's context; mode/chrome.tsx has the doc. */

export type HeaderProps = {
  /** Over the home page's top band rather than in the page's flow. */
  overScene?: boolean
}

export type Chrome = {
  Header: ComponentType<HeaderProps>
  Footer: ComponentType
  /** The mode's own item in the header, after the tools (sketch: the egg
      tracker); none in light and dark. `inline` in the phone sheet. */
  HeaderExtras?: ComponentType<{ inline?: boolean }>
}

export const ChromeContext = createContext<Chrome>({ Header: DefaultNav, Footer: DefaultFooter })
