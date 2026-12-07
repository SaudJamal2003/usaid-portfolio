import { useLayoutEffect, type ReactNode } from 'react'
import './sketch.css'
import { ThemeProvider } from '../theme/ThemeProvider'
import { EggsProvider } from '../eggs/EggsProvider'
import { SketchHeaderExtras } from '../components/dock/Dock'
import { ScenePreview } from '../components/dock/ScenePreview'
import { SiteHeader } from '../components/layout/SiteHeader'
import { DefaultFooter } from '../components/default/DefaultFooter'
import { ChromeContext, type Chrome } from '../mode/chromeContext'
import { InkCaseFrame, InkCircle } from '../components/home/InkCaseFrame'
import { INK_LOOK } from '../components/home/inkLook'
import { WorkIndex } from '../pages/WorkIndex'

/* Sketch mode, the whole of it: everything the site was before the default
   brand, unchanged. One lazy chunk (mode/sketchLoader.ts) holds the
   engraved hero, the WebGL portrait, the eggs and their tracker, the ink
   particles, the chai-table footer and sketch.css. The shared
   pages (about, case studies, /work) take their header and footer from
   ChromeContext, so in sketch they wear these. */

export { Home as SketchHome } from '../pages/Home'

/** /work with the cards in ink, as the sketch home has them. */
export const SketchWork = () => <WorkIndex look={INK_LOOK} />

const SKETCH_CHROME: Chrome = { Header: SiteHeader, Footer: DefaultFooter, HeaderExtras: SketchHeaderExtras, Ink: { Frame: InkCaseFrame, Circle: InkCircle } }

export function SketchShell({ children }: { children: ReactNode }) {
  // A page loaded straight into sketch is hidden until this first render
  // (index.html, data-sketch-pending), so the default page never flashes.
  useLayoutEffect(() => {
    delete document.documentElement.dataset.sketchPending
  }, [])

  return (
    <ThemeProvider>
      <EggsProvider>
        <ChromeContext.Provider value={SKETCH_CHROME}>
          {children}
          <ScenePreview />
        </ChromeContext.Provider>
      </EggsProvider>
    </ThemeProvider>
  )
}
