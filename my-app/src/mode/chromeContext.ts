import { createContext, type ComponentType } from 'react'
import { DefaultHeader } from '../components/default/DefaultHeader'
import { DefaultFooter } from '../components/default/DefaultFooter'

/* The chrome's context; mode/chrome.tsx has the doc. */

export type HeaderProps = {
  /** Over the home page's top band rather than in the page's flow. */
  overScene?: boolean
}

export type Chrome = {
  Header: ComponentType<HeaderProps>
  Footer: ComponentType
}

export const ChromeContext = createContext<Chrome>({ Header: DefaultHeader, Footer: DefaultFooter })
