import { useContent } from "../../content/context";
import navDot from "../../assets/figma/nav-dot.svg";
import { handleLinkClick } from "../../router";
import { ActionLink } from "../shared/ActionLink";
import { SignatureMark } from "./SignatureMark";

/* Bundled fallback (§18). */
const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "About", href: "/about" },
  { label: "Work", href: "#work" },
];

type SiteHeaderProps = {
  /** which nav item shows the current-page dot */
  current?: string;
  /** header height — Desktop-1 sits the bar at 130px, Desktop-6 at 110px */
  className?: string;
};

export function SiteHeader({ current = "Home", className = "h-[130px]" }: SiteHeaderProps) {
  const content = useContent();

  /* Content only -- the bar's height, blur and layout stay here. An empty CMS
     nav falls back rather than rendering a bar with no links in it. */
  const links = content?.navigation?.length
    ? content.navigation.map((item) => ({
        label: item.label,
        href: item.url,
        newTab: item.openInNewTab,
      }))
    : NAV_LINKS.map((link) => ({ ...link, newTab: false }));

  return (
    <header
      className={`fixed top-0 z-50 flex w-full max-w-[1440px] items-end border-b border-hairline bg-bg/90 px-4 sm:px-6 ${className}`}
    >
      <nav className="mx-auto flex h-[69px] w-full max-w-page items-center justify-between rounded-[12px] border border-hairline bg-surface px-6">
        <a href="#home" onClick={(e) => handleLinkClick(e, "#home")} className="shrink-0" aria-label="Usaid home">
          <SignatureMark className="block h-[69px] w-[80px]" />
        </a>
        <ul className="hidden items-center sm:flex">
          {links.map((link) => {
            const isCurrent = link.label === current;
            return (
              <li key={link.label}>
                <a
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  {...(link.newTab && { target: "_blank", rel: "noreferrer" })}
                  className="flex h-[69px] min-w-[80px] flex-col items-center justify-center text-[16px] font-medium leading-5 text-ink transition-colors duration-[var(--duration-hover)] hover:text-accent-text lg:min-w-[108px]"
                  aria-current={isCurrent ? "page" : undefined}
                >
                  {link.label}
                  {isCurrent && <img src={navDot} alt="" className="size-[6px]" />}
                </a>
              </li>
            );
          })}
        </ul>
        <ActionLink href="#contact" className="w-[120px]">
          Contact
        </ActionLink>
      </nav>
    </header>
  );
}
