import type { MouseEvent, ReactNode } from 'react'
import { caseStudies } from '../../content/site'
import { handleLinkClick } from '../../router'
import { cardLabel, placeCards, RATIO, RATIO_BESIDE_WIDE, RATIO_LABEL, SPAN, type PlacedCard } from './caseGridData'

/* The home page's case studies: a static grid of cards, in the order and
   shapes of content/site.ts (caseStudies). The image is the card: no
   frame, shadow or border, just the cover in its slot, cropped to the
   slot's ratio (never stretched), the name and type under it. Until a
   cover is supplied the slot shows its ratio and "Mockup image"; the
   cover takes its place with no change to the layout.

   A "coming soon" card is not a link and takes no focus or hover; a
   screen reader hears "Title, type, coming soon". A live card with an
   href is one link, with the focus ring.

   The same grid in every mode. Sketch adds its own ink frame round each
   slot and the sketch serif (home/InkCaseFrame.tsx, in the sketch chunk),
   through `frame`, `slotClass` and `titleClass`. No motion. */

type Props = {
  /** Drawn over each slot, as tall and wide as it. */
  frame?: (card: PlacedCard) => ReactNode
  /** The slot's surface, under the placeholder. */
  slotClass?: string
  titleClass?: string
}

const PILL = 'rounded-full border border-hairline bg-surface px-2 py-[3px] text-[11px] leading-[14px] text-ink'

function Slot({ card, frame, slotClass }: { card: PlacedCard; frame?: Props['frame']; slotClass: string }) {
  const [phone, tablet, wide] = RATIO_LABEL[card.layout]
  return (
    <div className={`relative ${card.besideWide ? RATIO_BESIDE_WIDE : RATIO[card.layout]}`}>
      <div className={`absolute inset-0 overflow-hidden rounded-[12px] ${slotClass}`}>
        {card.cover ? (
          <img
            src={card.cover.src}
            alt={card.cover.alt}
            width={card.cover.width}
            height={card.cover.height}
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <div aria-hidden="true" className="flex size-full flex-col items-center justify-center gap-1 text-ink-2">
            <span className="text-[13px] leading-4 tabular-nums">
              <span className="min-[720px]:hidden">{phone}</span>
              <span className="hidden min-[720px]:inline xl:hidden">{tablet}</span>
              <span className="hidden xl:inline">{wide}</span>
            </span>
            <span className="text-[13px] leading-4">Mockup image</span>
          </div>
        )}
      </div>
      {frame?.(card)}
      <div aria-hidden="true" className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        {card.status === 'coming-soon' ? <span className={PILL}>Coming soon</span> : <span />}
        <span className={`${PILL} tabular-nums`}>{card.number}</span>
      </div>
    </div>
  )
}

function Card({ card, frame, slotClass, titleClass }: { card: PlacedCard } & Required<Pick<Props, 'slotClass' | 'titleClass'>> & Pick<Props, 'frame'>) {
  const body = (
    <>
      <span className="sr-only">{cardLabel(card)}</span>
      <Slot card={card} frame={frame} slotClass={slotClass} />
      <span aria-hidden="true" className="mt-3 flex items-baseline justify-between gap-3">
        <span className={`min-w-0 truncate text-ink ${titleClass}`}>{card.title}</span>
        <span className="shrink-0 text-[13px] leading-5 text-ink-2">{card.type}</span>
      </span>
    </>
  )
  const href = card.status === 'live' ? card.href : undefined
  return (
    <li className={`flex flex-col ${SPAN[card.layout]}`}>
      {href ? (
        <a href={href} onClick={(e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)} className="flex flex-1 flex-col rounded-[12px]">
          {body}
        </a>
      ) : (
        <div className="flex flex-1 flex-col">{body}</div>
      )}
    </li>
  )
}

export function CaseGrid({ frame, slotClass = 'bg-raised', titleClass = 'font-display text-[15px] font-medium leading-5' }: Props) {
  const cards = placeCards(caseStudies)
  return (
    <div className="mx-auto mt-14 w-full max-w-page px-6 lg:px-8">
      <ul className="grid grid-cols-12 gap-x-3 gap-y-5">
        {cards.map((card) => (
          <Card key={card.slug} card={card} frame={frame} slotClass={slotClass} titleClass={titleClass} />
        ))}
      </ul>
    </div>
  )
}
