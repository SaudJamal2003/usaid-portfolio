import { useEffect, useId, useState } from "react";
import { useClientState } from "../../lib/hydration";
/* The finished logo as a mask: logo.svg rendered at 4x into a 1.7 kB alpha
   WebP. The SVG itself is 200 kB of outline points, too heavy for a 54px mark. */
import logo from "../../assets/figma/logo-mask.webp";

/* The header's signature logo, which writes itself once per browser session.

   This replaces the old full-screen loader, which hid the whole site for
   three seconds on every visit. Now the page is visible from the first frame:
   on the first page of a session the logo in the header is drawn stroke by
   stroke, and every other time it is simply there. Reduced motion never
   animates. The signature artwork (~200 kB of paths) is only fetched for the
   one session that animates it. */

const DRAW_MS = 2500;
const SESSION_KEY = "usaid:signature-drawn";

type Artwork = typeof import("./signatureArtwork");

/* Decided once per page load, at module scope, and recorded for the session
   straight away, so a reload mid-drawing doesn't draw again. React's
   StrictMode runs effects twice in development and the header remounts on
   every in-app navigation; neither re-decides. */
const animateThisLoad = (() => {
  try {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    if (sessionStorage.getItem(SESSION_KEY)) return false;
    sessionStorage.setItem(SESSION_KEY, "1");
    return true;
  } catch {
    // No storage: animating every visit would be the old annoyance, so don't.
    return false;
  }
})();
/* Set once the drawing has run, so a header mounted later in this page load
   (an in-app navigation) shows the finished logo. */
let drawnThisLoad = false;

function markDrawn() {
  drawnThisLoad = true;
}

export function SignatureMark({ className = "" }: { className?: string }) {
  const [art, setArt] = useState<Artwork | null>(null);
  // The server always renders the finished logo (it can't know the
  // session), so while hydrating render that too, then switch to the empty
  // placeholder before the first paint if this load draws it.
  const [waiting] = useClientState(false, () => animateThisLoad && !drawnThisLoad);
  const maskId = `signature-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  useEffect(() => {
    if (!animateThisLoad || drawnThisLoad) return;
    let cancelled = false;
    let done = 0;
    import("./signatureArtwork").then((module) => {
      if (cancelled) return;
      setArt(module);
      done = window.setTimeout(markDrawn, DRAW_MS);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(done);
    };
  }, []);

  if (!art) {
    // On the visit that animates, hold the space empty until the artwork
    // arrives, so the finished logo never flashes up before being drawn.
    return waiting ? (
      <span role="img" aria-label="Usaid" className={`inline-block ${className}`} />
    ) : (
      // The logo file is black; a mask lets it take the current text colour,
      // so it reads on the sky at any hour and in night mode.
      <span
        role="img"
        aria-label="Usaid"
        className={`inline-block bg-current ${className}`}
        style={{ maskImage: `url(${logo})`, WebkitMaskImage: `url(${logo})`, maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat" }}
      />
    );
  }

  return (
    <svg viewBox={art.SIGNATURE_VIEW_BOX} role="img" aria-label="Usaid" className={className}>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse">
          {/* One stroked path per pen stroke, each normalised with
              pathLength="1", so a flat 1 to 0 dashoffset writes it end to end. */}
          {art.SIGNATURE_STROKES.map((stroke) => (
            <path
              key={stroke.d}
              d={stroke.d}
              pathLength="1"
              fill="none"
              stroke="white"
              strokeWidth={art.SIGNATURE_TRACE_WIDTH}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="signature-trace"
              style={{
                animationDuration: `${stroke.duration * DRAW_MS}ms`,
                animationDelay: `${stroke.start * DRAW_MS}ms`,
                animationTimingFunction: stroke.ease,
              }}
            />
          ))}
        </mask>
      </defs>
      {/* The ink override sits on this group, not the svg, so it can never
          fill the mask's own paths. */}
      <g className="signature-ink" mask={`url(#${maskId})`} dangerouslySetInnerHTML={{ __html: art.SIGNATURE_MARKUP }} />
    </svg>
  );
}
