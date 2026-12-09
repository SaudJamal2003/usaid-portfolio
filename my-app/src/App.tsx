import { useEffect, useLayoutEffect, useRef } from "react";
import { applyHead, setCanonical } from "./components/casePage/head";
import { headOf } from "./content/pages";
import { findSnapshotCaseStudy } from "./content/snapshot";
import { NotFound } from "./pages/NotFound";
import { setHydrating } from "./lib/hydration";
import { DefaultHome } from "./pages/DefaultHome";
import { CaseRouteSlot } from "./components/casePage/lazyRoute";
import { isCasePage } from "./content/caseStudies";
import { SecondarySlot } from "./pages/lazySecondary";
import { WorkIndex } from "./pages/WorkIndex";
import { usePathname, useHash, type EntryState } from "./router";
import { ModeProvider } from "./mode/ModeProvider";
import { ToolsProvider } from "./tools/ToolsProvider";
import { useMode } from "./mode/context";
import { sketchModule } from "./mode/sketchLoader";
import { jumpTo, scrollToElement, startSmoothScroll, takeAnchorSkip } from "./lib/smoothScroll";
import { revealOnScroll } from "./lib/scrollEffects";
import { CursorSlot } from "./components/cursor/CursorSlot";

/* Real paths, not hash routing: "/", "/about", "/work" and "/work/<slug>"
   are the pages; anything else is the not-found page (dist/404.html). A URL fragment never
   reaches the server, so a hash-routed URL could never carry per-page OG tags
   to a crawler — see docs/seo-limitation.md for why this file changed shape.

   Shukar Hai keeps its hand-built page. A slug with a typed page in
   src/content/caseStudies renders through the case study template
   (components/casePage); any other is rendered from the content blocks
   in src/content/snapshot/caseStudies.json, as before.

   Every route is the same page in every mode (src/mode). Only home has a
   layout per mode; the rest switch their look through tokens and wear the
   mode's header and footer (mode/chrome.tsx). Sketch mode's shell and home
   come from the sketch chunk (mode/sketchLoader.ts), which is only fetched
   when sketch is entered. */

if (typeof history !== "undefined" && "scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

function Site() {
  // "/about/" and "/about" are the same page (hosts serve both).
  const pathname = usePathname().replace(/(.)\/$/, "$1");
  const hash = useHash();
  const isAbout = pathname === "/about";
  const isShukarHai = pathname === "/work/shukar-hai";
  const isWork = pathname === "/work";

  const caseStudySlug = (() => {
    if (isShukarHai || !pathname.startsWith("/work/")) return null;
    return pathname.slice("/work/".length).replace(/\/$/, "") || null;
  })();

  const casePage = caseStudySlug !== null && isCasePage(caseStudySlug);
  const known =
    pathname === "/" || isAbout || isWork || isShukarHai || casePage ||
    (caseStudySlug !== null && findSnapshotCaseStudy(caseStudySlug) !== null);

  // The tab's title and description (the pre-rendered pages arrive with
  // theirs). A typed case study sets its own.
  useEffect(() => {
    if (casePage) return;
    setCanonical(known ? pathname : null);
    return applyHead(headOf(known ? pathname : "/404"));
  }, [pathname, casePage, known]);

  // Hydration has committed: components mounted from now on read the
  // browser's state directly (lib/hydration.ts).
  useEffect(() => setHydrating(false), []);

  useEffect(() => startSmoothScroll(), []);

  // Where a change of address leaves the page, set before paint, with the
  // new page already in the DOM. A new page starts at the top at once; with
  // a #fragment it then glides to it (an anchor clicked on another page
  // lands before its section is mounted, so the browser cannot).
  const firstMount = useRef(true);
  const shownPath = useRef(pathname);
  useLayoutEffect(() => {
    const id = hash ? hash.slice(1) : "";
    const target = id ? document.getElementById(id) : null;
    // A fresh load already starts at the top; on a pre-rendered page the
    // visitor may have scrolled before the app took over, so leave them be.
    const first = firstMount.current;
    firstMount.current = false;
    const samePage = shownPath.current === pathname;
    shownPath.current = pathname;
    // An in-page link: its glide has started already (lib/smoothScroll).
    if (takeAnchorSkip() || (first && !target)) return;
    // Back or forward to a page left through navigate(): where it was.
    const saved = (history.state as EntryState)?.scrollY;
    if (typeof saved === "number") return jumpTo(saved);
    if (!samePage || !target) jumpTo(0);
    if (target) scrollToElement(target);
  }, [pathname, hash]);

  /* Content is bundled (src/content/snapshot), so every page renders on the
     first frame with nothing to wait for. The sketch chunk is always loaded
     before the mode becomes sketch (ModeProvider, main.tsx). */
  const { mode } = useMode();
  const sketch = mode === "sketch" ? sketchModule() : null;
  // After the scroll above, so only what is still below the screen waits.
  useEffect(() => revealOnScroll(), [pathname, mode]);

  const page = !known ? (
    <NotFound />
  ) : casePage ? (
    <CaseRouteSlot slug={caseStudySlug!} />
  ) : isAbout || isShukarHai || caseStudySlug ? (
    <SecondarySlot path={pathname} />
  ) : isWork ? (
    sketch ? <sketch.SketchWork /> : <WorkIndex />
  ) : sketch ? (
    <sketch.SketchHome />
  ) : (
    <DefaultHome />
  );

  return sketch ? <sketch.SketchShell>{page}</sketch.SketchShell> : page;
}

function App() {
  return (
    <ModeProvider>
      <ToolsProvider>
        <Site />
        <CursorSlot />
      </ToolsProvider>
    </ModeProvider>
  );
}

export default App;
