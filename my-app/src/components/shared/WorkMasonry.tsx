import type { CSSProperties, MouseEvent } from 'react'
import { caseStudies, type CaseStudyCard } from '../../content/site'
import { handleLinkClick } from '../../router'
import { DEFAULT_LOOK, type MasonryLook } from './masonryLook'
import { CARD_SIZES, srcSetOf } from './srcSet'

/* The home page's case studies: two columns of framed images, each card
   as tall as its image, so the columns run uneven. Odd cards stack on the
   left, even on the right; under 1024px one column, 01 to 08 (the column
   wrappers drop out and each card's order puts it back in sequence). No
   script, so nothing moves once the page has laid out.

   A card is the frame, the image and its chips: the name, then the tags,
   bottom left; "Coming soon" top left. Nothing under it. Until a cover is
   supplied the image is a tinted block at the card's mockRatio.

   A "coming soon" card is not a link and takes no focus or hover; a
   screen reader hears "Project 3 of 8: Title, tags, coming soon", so the
   sequence survives the columns. A live card with an href is one link,
   with the focus ring.

   Reading order on desktop runs down the left column, then the right
   (1, 3, 5, 7, then 2, 4, 6, 8), because each column is its own list.
   While every card is "coming soon" nothing takes focus, so that is only
   what a screen reader walks. When cards become links, revisit the tab
   order: either accept column order, or keep one list in sequence and
   place it into columns some other way.

   The same cards in every mode. Sketch swaps the frame for an ink outline
   and the chips for ink ones in the serif (home/InkCaseFrame.tsx, in the
   sketch chunk) through `look`. No motion. */

const CHIP = 'rounded-[7px] px-2 py-[3px] text-[12px] font-medium leading-4'

const label = (card: CaseStudyCard, index: number) =>
  `Project ${index + 1} of ${caseStudies.length}: ` + [card.title, ...card.tags, card.status === 'live' ? '' : 'coming soon'].filter(Boolean).join(', ')

function Card({ card, index, look }: { card: CaseStudyCard; index: number; look: MasonryLook }) {
  const [w, h] = card.mockRatio ?? [16, 11]
  const body = (
    <>
      <span className="sr-only">{label(card, index)}</span>
      <span aria-hidden="true" className={`relative block p-1.5 ${look.frameClass}`}>
        {look.frame?.(index)}
        <span className="relative block overflow-hidden rounded-[10px]">
          {card.cover ? (
            <img
              src={card.cover.src}
              srcSet={srcSetOf(card.cover.srcSet)}
              sizes={card.cover.srcSet?.length ? CARD_SIZES : undefined}
              alt={card.cover.alt}
              width={card.cover.width}
              height={card.cover.height}
              loading="lazy"
              decoding="async"
              className="block h-auto w-full object-cover"
            />
          ) : (
            <span className="flex w-full items-center justify-center bg-raised text-[13px] leading-4 text-ink-2" style={{ aspectRatio: `${w} / ${h}` }}>
              Mockup image
            </span>
          )}
          {card.status === 'coming-soon' && (
            <span className="absolute left-2 top-2 rounded-full border border-hairline bg-surface px-2 py-[3px] text-[11px] leading-[14px] text-ink-2">Coming soon</span>
          )}
          <span className="absolute inset-x-2 bottom-2 flex flex-wrap items-end gap-1">
            <span className={`${CHIP} ${look.nameChipClass}`}>{card.title}</span>
            {card.tags.slice(0, 3).map((tag) => (
              <span key={tag} className={`${CHIP} ${look.tagChipClass}`}>
                {tag}
              </span>
            ))}
          </span>
        </span>
      </span>
    </>
  )
  const href = card.status === 'live' ? card.href : undefined
  // Narrow screens: one column, back in reading order.
  const order: CSSProperties = { order: index }
  return (
    <li style={order}>
      {href ? (
        <a href={href} onClick={(e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)} className="block rounded-[14px]">
          {body}
        </a>
      ) : (
        body
      )}
    </li>
  )
}

export function WorkMasonry({ look = DEFAULT_LOOK }: { look?: MasonryLook }) {
  const cards = caseStudies.map((card, index) => ({ card, index }))
  const column = (side: 0 | 1) => (
    <ul role="list" className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-3">
      {cards
        .filter(({ index }) => index % 2 === side)
        .map(({ card, index }) => (
          <Card key={card.slug} card={card} index={index} look={look} />
        ))}
    </ul>
  )
  return (
    <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-start">
      {column(0)}
      {column(1)}
    </div>
  )
}
