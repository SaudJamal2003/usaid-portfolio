import { handleLinkClick } from "../../router";
import { SignatureMark } from "./SignatureMark";
import { EggTracker } from "../../eggs/EggTracker";
import { ModeSwitch } from "../../mode/ModeSwitch";

/* The slim top bar. The floating dock carries the navigation now; up here
   is only the signature (home) and a way to get in touch.

   On the home page it sits over the sky (`overScene`), takes the sky's ink
   colour, and scrolls away with the page. Elsewhere it is a plain row at the
   top of the page. Not fixed: the dock is what stays on screen. */

type SiteHeaderProps = {
  /** Over the home page's scene: absolute, in the sky's ink colour. */
  overScene?: boolean;
};

const LINK =
  "inline-flex h-11 items-center rounded-[12px] px-3 text-[16px] font-medium underline-offset-4 hover:underline";

export function SiteHeader({ overScene = false }: SiteHeaderProps) {
  return (
    <header
      // Over the sky, the header is text on the sky too: the weather keeps
      // its particles and lightning off it, like the headline.
      {...(overScene && { "data-sky-zone": "" })}
      className={`z-[var(--z-header)] w-full ${overScene ? "pointer-events-none absolute inset-x-0 top-0 text-[var(--sky-ink)]" : "relative text-ink"}`}
    >
      <div className="mx-auto flex h-[72px] w-full max-w-page items-center justify-between px-6 lg:px-8">
        <a href="/" onClick={(e) => handleLinkClick(e, "/")} aria-label="Usaid, home" className="pointer-events-auto -ms-1 block rounded-[8px] p-1">
          <SignatureMark className="block h-[46px] w-[54px]" />
        </a>
        {/* Over the scene the bar itself lets clicks through to the sky;
            only its controls take them. */}
        <div className="pointer-events-auto flex items-center gap-1">
          <EggTracker />
          {/* The way back to the default site, on its own paper chip so it
              reads on any sky. */}
          <div className="rounded-full bg-surface p-0.5 text-ink shadow-card">
            <ModeSwitch />
          </div>
          <a href="#contact" onClick={(e) => handleLinkClick(e, "#contact")} className={LINK}>
            Contact
          </a>
        </div>
      </div>
    </header>
  );
}
