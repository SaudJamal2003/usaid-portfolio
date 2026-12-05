import { useEffect, useState, type ReactNode } from 'react'
import { closingLine, contact, eggs as eggContent, filled, person } from '../../content/site'
import { handleLinkClick } from '../../router'
import { useEggs } from '../../eggs/context'
import { karachiTime } from '../dock/karachi'
import { useClientState } from '../../lib/hydration'

/* The footer, "the chai table": a "Let's talk" heading over a table of
   objects, each one a way to reach Usaid. It is the #contact target on
   every page.

   An object shows only when its route is real: the CV folder waits for the
   resume, the visiting card for a published number, the LinkedIn stamp for
   the profile URL (TODO(usaid) in site.ts). The cup of chai is egg 6.

   The objects are flat silhouettes in the theme's tokens, like the rooftop
   props: no outlines, no gradients, so they follow day and night. */

const BUILT = new Date(__BUILD_DATE__)
const BUILT_LABEL = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(BUILT)

function useKarachiTime() {
  // Pre-rendered pages keep the room but not the build's time.
  const [time, setTime] = useClientState('', () => karachiTime())
  useEffect(() => {
    const id = window.setInterval(() => setTime(karachiTime()), 30_000)
    return () => window.clearInterval(id)
  }, [setTime])
  return time
}

/* ------------------------------------------------------------- the objects */

const ART = 'h-[88px] w-[112px] overflow-visible'

function Notebook() {
  return (
    <svg viewBox="0 0 112 88" className={ART} aria-hidden="true">
      <rect x="22" y="10" width="68" height="74" rx="6" style={{ fill: 'var(--surface)' }} />
      <rect x="18" y="6" width="68" height="74" rx="6" style={{ fill: 'var(--ink-2)' }} />
      <rect x="18" y="6" width="10" height="74" rx="3" style={{ fill: 'var(--ink)' }} />
      <rect x="70" y="6" width="5" height="74" style={{ fill: 'var(--accent)' }} />
    </svg>
  )
}

function Envelope() {
  return (
    <svg viewBox="0 0 112 88" className={ART} aria-hidden="true">
      <rect x="6" y="16" width="100" height="64" rx="4" style={{ fill: 'var(--surface)' }} />
      <path d="M6 20l50 34 50-34v-0a4 4 0 0 0-4-4H10a4 4 0 0 0-4 4z" style={{ fill: 'var(--hairline-strong)' }} />
      {/* The stamp, in Pakistan Post green, with its own paper border. */}
      <rect x="80" y="24" width="18" height="22" rx="1.5" style={{ fill: 'var(--surface)' }} />
      <rect x="82.5" y="26.5" width="13" height="17" style={{ fill: 'var(--positive)' }} />
    </svg>
  )
}

function IdCard() {
  return (
    <svg viewBox="0 0 112 88" className={ART} aria-hidden="true">
      <path d="M36 0l14 30h12L76 0h-8L56 24 44 0z" style={{ fill: 'var(--accent)' }} />
      <rect x="51" y="26" width="10" height="10" rx="2" style={{ fill: 'var(--ink-3)' }} />
      <rect x="32" y="34" width="48" height="54" rx="5" style={{ fill: 'var(--surface)' }} />
      <rect x="40" y="44" width="16" height="18" rx="2" style={{ fill: 'var(--ink-3)' }} />
      <rect x="40" y="68" width="32" height="4" rx="2" style={{ fill: 'var(--ink-2)' }} />
      <rect x="40" y="76" width="22" height="4" rx="2" style={{ fill: 'var(--hairline-strong)' }} />
    </svg>
  )
}

function ChaiCup({ pours }: { pours: number }) {
  return (
    <svg viewBox="0 0 112 88" className={ART} aria-hidden="true">
      {pours > 0 && (
        // Steam in marker strokes; the key restarts it on every pour.
        <g key={pours} className="egg-steam" stroke="var(--ink-3)" strokeWidth="2.5" strokeLinecap="round" fill="none">
          <path d="M46 34c-6-8 6-14 0-22s6-14 0-22" />
          <path d="M57 32c-6-8 6-14 0-22s6-14 0-22" />
          <path d="M68 34c-6-8 6-14 0-22" />
        </g>
      )}
      <ellipse cx="56" cy="80" rx="40" ry="7" style={{ fill: 'var(--hairline-strong)' }} />
      <path d="M30 40h52l-6 34a6 6 0 0 1-6 5H42a6 6 0 0 1-6-5z" style={{ fill: 'var(--ink-2)' }} />
      <path d="M81 46h5a9 9 0 0 1 0 18h-7l1-6h6a3 3 0 0 0 0-6h-6z" style={{ fill: 'var(--ink-2)' }} />
      <ellipse cx="56" cy="41" rx="25" ry="4" style={{ fill: 'var(--peach)' }} />
    </svg>
  )
}

function CvFolder() {
  return (
    <svg viewBox="0 0 112 88" className={ART} aria-hidden="true">
      <rect x="22" y="6" width="64" height="80" rx="3" style={{ fill: 'var(--surface)' }} />
      {[22, 32, 42, 52].map((y) => (
        <rect key={y} x="32" y={y} width={y === 22 ? 30 : 44} height="4" rx="2" style={{ fill: 'var(--hairline-strong)' }} />
      ))}
      {/* The clear plastic sleeve over it. */}
      <rect x="16" y="2" width="76" height="86" rx="4" style={{ fill: 'var(--ink-3)', opacity: 0.18 }} />
    </svg>
  )
}

function VisitingCard() {
  return (
    <svg viewBox="0 0 112 88" className={ART} aria-hidden="true">
      <rect x="10" y="24" width="92" height="52" rx="4" style={{ fill: 'var(--surface)' }} />
      <rect x="20" y="36" width="40" height="5" rx="2.5" style={{ fill: 'var(--ink-2)' }} />
      <rect x="20" y="48" width="56" height="4" rx="2" style={{ fill: 'var(--hairline-strong)' }} />
      <rect x="20" y="58" width="34" height="4" rx="2" style={{ fill: 'var(--hairline-strong)' }} />
      <rect x="86" y="24" width="16" height="52" style={{ fill: 'var(--accent)' }} />
    </svg>
  )
}

function LinkedInStamp() {
  return (
    <svg viewBox="0 0 112 88" className={ART} aria-hidden="true">
      <rect x="46" y="4" width="20" height="30" rx="9" style={{ fill: 'var(--ink-2)' }} />
      <rect x="40" y="32" width="32" height="10" rx="3" style={{ fill: 'var(--ink-2)' }} />
      <rect x="28" y="42" width="56" height="16" rx="3" style={{ fill: 'var(--ink)' }} />
      {/* The impression it leaves. */}
      <rect x="30" y="64" width="52" height="22" rx="3" style={{ fill: 'var(--info)', opacity: 0.85 }} />
    </svg>
  )
}

/* -------------------------------------------------------------- the table */

/* A long address may wrap, but only after the @ (and copies cleanly). */
function breakAfterAt(email: string) {
  const at = email.indexOf('@')
  if (at < 0) return email
  return (
    <>
      {email.slice(0, at + 1)}
      <wbr />
      {email.slice(at + 1)}
    </>
  )
}

type TableObject = {
  id: string
  label: string
  note?: ReactNode
  art: ReactNode
} & ({ href: string; external?: boolean } | { onPress: (el: HTMLElement) => void })

const OBJECT_CLASS =
  'group flex min-h-11 flex-col items-center gap-3 rounded-[16px] px-2 pb-2 pt-1 text-center'
const ART_WRAP =
  'transition-transform duration-[var(--duration-hover)] ease-[var(--ease-settle)] group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0'

export function SiteFooter() {
  const { toast } = useEggs()
  const [pours, setPours] = useState(0)
  const time = useKarachiTime()
  const resume = filled(contact.resumeUrl)
  const whatsapp = filled(contact.whatsapp)
  const phone = filled(contact.phone)
  const linkedin = filled(contact.linkedin)
  const cups = filled(eggContent.chaiCups)

  const objects: TableObject[] = [
    { id: 'notebook', label: 'About', note: 'The notebook', art: <Notebook />, href: '/about' },
    ...(resume ? [{ id: 'cv', label: 'Resume', note: 'In a file folder', art: <CvFolder />, href: resume, external: true }] : []),
    { id: 'envelope', label: 'Email', note: breakAfterAt(person.email), art: <Envelope />, href: `mailto:${person.email}` },
    ...(whatsapp || phone
      ? [
          {
            id: 'card',
            label: whatsapp ? 'WhatsApp' : 'Call',
            note: 'The visiting card',
            art: <VisitingCard />,
            href: whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, '')}` : `tel:${phone}`,
            external: !!whatsapp,
          },
        ]
      : []),
    ...(linkedin ? [{ id: 'linkedin', label: 'LinkedIn', note: 'The stamp', art: <LinkedInStamp />, href: linkedin, external: true }] : []),
    { id: 'id-card', label: 'Experience', note: 'The ID card', art: <IdCard />, href: '#experience' },
    {
      id: 'chai',
      label: 'Chai',
      note: 'Pour a cup',
      art: <ChaiCup pours={pours} />,
      onPress: () => {
        // The table's cup pours for fun; the chai egg is the cup on the
        // rooftop in the hero.
        setPours((n) => n + 1)
        if (cups) toast(`${cups} cups of chai behind this portfolio`)
      },
    },
  ]

  return (
    <footer id="contact" className="mt-section pb-28">
      {/* Same column as the sections above (Experience): max-w-page, padded. */}
      <div className="mx-auto w-full max-w-page px-6 lg:px-8">
        <h2 className="font-display text-[clamp(40px,4.6vw,64px)] leading-[1.04] tracking-[-0.045em] text-ink">
          Let’s talk
        </h2>

        {/* The table top, with the objects on it. */}
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 rounded-[28px] bg-raised px-4 pb-8 pt-10 sm:grid-cols-3 lg:flex lg:justify-around lg:px-8">
          {objects.map((object) => {
            const inner = (
              <>
                <span className={ART_WRAP}>{object.art}</span>
                <span className="flex flex-col">
                  <span className="text-[16px] font-medium leading-6 text-ink underline-offset-4 group-hover:underline">
                    {object.label}
                  </span>
                  {object.note && <span className="text-[14px] leading-5 text-ink-2">{object.note}</span>}
                </span>
              </>
            )
            return (
              <li key={object.id} className="flex justify-center">
                {'href' in object ? (
                  <a
                    href={object.href}
                    onClick={(e) => handleLinkClick(e, object.href)}
                    className={OBJECT_CLASS}
                    {...(object.external && { target: '_blank', rel: 'noreferrer' })}
                  >
                    {inner}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => object.onPress(e.currentTarget)}
                    className={OBJECT_CLASS}
                  >
                    {/* Named by its visible text ("Chai, Pour a cup"), plus the count. */}
                    {inner}
                    {pours > 0 && <span className="sr-only">{`, ${pours} poured`}</span>}
                  </button>
                )}
              </li>
            )
          })}
        </ul>

        <p className="mt-8 text-[16px] leading-6 text-ink-2">
          {closingLine.text} <span className="text-accent-text">{closingLine.accent}</span>.
        </p>
        <p className="mt-2 text-[14px] leading-5 text-ink-3 tabular-nums">
          Last updated {BUILT_LABEL}.{' '}
          <span className={time ? undefined : 'invisible'}>{time || '00:00 am'} in Karachi.</span>
        </p>
      </div>
    </footer>
  )
}
