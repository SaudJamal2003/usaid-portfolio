import { useContext } from 'react'
import { ChromeContext, type HeaderProps } from './chromeContext'

/* The header and footer every shared page wears (about, the case studies,
   /work). The pages are the same in every mode and only their chrome
   changes: the default site's by default, sketch mode's when the sketch
   shell provides it (src/sketch/SketchShell.tsx). The pages never import
   sketch code themselves. */

export function PageHeader(props: HeaderProps) {
  const { Header } = useContext(ChromeContext)
  return <Header {...props} />
}

export function PageFooter() {
  const { Footer } = useContext(ChromeContext)
  return <Footer />
}
