import { useLayoutEffect, useRef } from "react";
import { CmsContentProvider } from "./cms";
import { Dock } from "./components/dock/Dock";
import { ScenePreview } from "./components/dock/ScenePreview";
import { ThemeProvider } from "./theme/ThemeProvider";
import { EggsProvider } from "./eggs/EggsProvider";
import { About } from "./pages/About";
import { Home } from "./pages/Home";
import { CaseStudy } from "./pages/CaseStudy";
import { ShukarHai } from "./pages/ShukarHai";
import { usePathname, useHash } from "./router";

/* Real paths, not hash routing: "/about" and "/work/<slug>" are the standalone
   pages and every other path falls through to home. A URL fragment never
   reaches the server, so a hash-routed URL could never carry per-page OG tags
   to a crawler — see docs/seo-limitation.md for why this file changed shape.

   Shukar Hai keeps its hand-built page. Every other slug is rendered from
   content blocks, so the original case study presentation is preserved
   untouched while new ones are authored as content. */

if (typeof history !== "undefined" && "scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

function App() {
  // "/about/" and "/about" are the same page (hosts serve both).
  const pathname = usePathname().replace(/(.)\/$/, "$1");
  const hash = useHash();
  const isAbout = pathname === "/about";
  const isShukarHai = pathname === "/work/shukar-hai";

  /* The preview token now lives in a real query string ("/work/<slug>?preview=
     <token>"), read from location.search directly — no more hand-parsing a
     "?" out of a hash fragment, since paths keep search and hash separate. */
  const caseStudyRoute = (() => {
    if (isShukarHai || !pathname.startsWith("/work/")) return null;
    const slug = pathname.slice("/work/".length).replace(/\/$/, "");
    if (!slug) return null;
    const previewToken = new URLSearchParams(window.location.search).get("preview") ?? undefined;
    return { slug, previewToken };
  })();

  // An anchor clicked from another page lands before its section is mounted,
  // so the browser's own fragment scroll finds nothing. Redo it here, before
  // paint, where the swapped-in page is already in the DOM — same instant jump
  // a plain anchor gives you on a single page. No fragment on arrival means a
  // fresh page, so that case scrolls to the top instead.
  const firstMount = useRef(true);
  useLayoutEffect(() => {
    const id = hash ? hash.slice(1) : "";
    const target = id ? document.getElementById(id) : null;
    // A fresh load already starts at the top; on a pre-rendered page the
    // visitor may have scrolled before the app took over, so leave them be.
    const first = firstMount.current;
    firstMount.current = false;
    if (first && !target) return;
    window.scrollTo({
      top: target ? target.getBoundingClientRect().top + window.scrollY : 0,
    });
  }, [pathname, hash]);

  /* The CMS provider is inert while the integration is off (src/cms/config.ts).
     The site renders from the bundled snapshot on the first frame; there is
     no loader in front of it any more. */
  return (
    <CmsContentProvider>
      <ThemeProvider>
      <EggsProvider>
      {isShukarHai ? (
        <ShukarHai />
      ) : caseStudyRoute ? (
        <CaseStudy slug={caseStudyRoute.slug} previewToken={caseStudyRoute.previewToken} />
      ) : isAbout ? (
        <About />
      ) : (
        <Home />
      )}
      <Dock />
      <ScenePreview />
      {/* Room under the footer so the floating dock never covers it. */}
      <div aria-hidden="true" className="h-24" />
      </EggsProvider>
      </ThemeProvider>
    </CmsContentProvider>
  );
}

export default App;
