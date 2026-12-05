import { useLayoutEffect, type ReactNode } from 'react'
import './sketch.css'
import { ThemeProvider } from '../theme/ThemeProvider'
import { EggsProvider } from '../eggs/EggsProvider'
import { SketchDockExtras } from '../components/dock/Dock'
import { SiteDock } from '../components/shared/SiteDock'
import { ScenePreview } from '../components/dock/ScenePreview'
import { SiteHeader } from '../components/layout/SiteHeader'
import { SiteFooter } from '../components/layout/SiteFooter'
import { ChromeContext, type Chrome } from '../mode/chromeContext'

/* Sketch mode, the whole of it: everything the site was before the default
   brand, unchanged. One lazy chunk (mode/sketchLoader.ts) holds the
   engraved hero, the WebGL portrait, the eggs and their tracker, the ink
   particles, the dock, the chai-table footer and sketch.css. The shared
   pages (about, case studies, /work) take their header and footer from
   ChromeContext, so in sketch they wear these. */

export { Home as SketchHome } from '../pages/Home'

const SKETCH_CHROME: Chrome = { Header: SiteHeader, Footer: SiteFooter, DockExtras: SketchDockExtras }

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
          <SiteDock />
          <ScenePreview />
          {/* Room under the footer so the floating dock never covers it. */}
          <div aria-hidden="true" className="h-24" />
        </ChromeContext.Provider>
      </EggsProvider>
    </ThemeProvider>
  )
}
