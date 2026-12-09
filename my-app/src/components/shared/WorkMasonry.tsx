import { useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react'
import { caseStudies, type CaseStudyCard } from '../../content/site'
import { handleLinkClick } from '../../router'
import { CardVideo } from './CardVideo'
import { DEFAULT_LOOK, type MasonryLook } from './masonryLook'
import { SECTION_BODY } from './SectionHeading'
import { CARD_SIZES, srcSetOf } from './srcSet'
import { WorkGrid } from './WorkGrid'

/* The case studies, on the home page and on /work: two columns of framed images, each card
   as tall as its image, so the columns run uneven. Odd cards stack on the
   left, even on the right; under 1024px one column, 01 to 08 (the column
   wrappers drop out and each card's order puts it back in sequence). No
   script, so nothing moves once the page has laid out.

   A card is the frame, the image and its chips: the name, then the tags,
   bottom left. Nothing under it. A card without a page yet says "Coming
   soon" in a pill centred on the image, on hover only where there is hover
   and always where there is not (index.css, .card-soon). Until a cover is
   supplied the image is a tinted block at the card's mockRatio. The first
   card's image loads eagerly, the rest lazily; width and height are set,
   so nothing shifts as they arrive.

   A "coming soon" card is not a link and takes no focus (the default
   cursor; its pill is aria-hidden); a screen reader hears "Project 3 of 8:
   Title, tags, coming soon", so the sequence survives the columns. A live card with an href is one link,
   with the focus ring.

   Reading order on desktop runs down the left column, then the right
   (1, 3, 5, 7, then 2, 4, 6, 8), because each column is its own list, and
   tab order follows it. Accepted for now: each card says its number ("Project
   3 of 8"), so the sequence survives. Revisit when more cards are links:
   keep one list in sequence and place it into columns some other way.

   Preview (development, or ?preview=1): a "coming soon" card with a
   written case page becomes a link to it, with a "Preview" pill and the
   page's tags in its name. The pre-rendered home never has it: the server
   snapshot below is false, so the built HTML has no href, and the browser
   turns it on after hydration. Hover zooms the image slightly inside its
   frame (no layout shift; none with reduced motion).

   The same cards in every mode. Sketch swaps the frame for an ink outline,
   the chips and pills for ink ones in the serif, and the images for the
   same skies drawn in ink (home/inkLook.ts, in the sketch chunk, so the
   default modes never name a sketch image) through `look`.

   A card whose picture shows screens can have a video of them
   (shared/CardVideo.tsx), played on hover; not in sketch, whose picture is
   another drawing. Such a card's "Coming soon" pill is small and sits bottom
   right, clear of the screens.

   Motion: shared/WorkGrid bends and blurs the pictures at the top and
   bottom of the screen; the data-fx attributes below are its handles. */

const CHIP = 'rounded-[7px] px-2 py-[3px] text-[12px] font-medium leading-4'

const label = (card: CaseStudyCard, index: number, total: number, preview: boolean) =>
  `Project ${index + 1} of ${total}: ` +
  (preview && card.preview
    ? [card.title, ...card.preview.tags.map((t) => t.toLowerCase()), 'preview']
    : [card.title, ...card.tags, card.status === 'live' ? '' : 'coming soon']
  )
    .filter(Boolean)
    .join(', ')

const noSubscribe = () => () => {}
/** Development, or ?preview=1 in the URL; always false while pre-rendering
    and hydrating. */
function usePreview() {
  return useSyncExternalStore(
    noSubscribe,
    () => import.meta.env.DEV || new URLSearchParams(window.location.search).get('preview') === '1',
    () => false,
  )
}

type CardProps = {
  card: CaseStudyCard
  index: number
  total: number
  look: MasonryLook
  previewOn: boolean
  onFirstScreen: boolean
  /** Rebuilt by a filter: paint the picture at once, not a frame later. */
  atOnce: boolean
}

function Card({ card, index, total, look, previewOn, onFirstScreen, atOnce }: CardProps) {
  const preview = previewOn && card.status === 'coming-soon' && !!card.preview
  const soon = card.status === 'coming-soon' && !preview
  const [w, h] = card.mockRatio ?? [16, 11]
  const own = card.cover
  const alt = own && look.covers?.[card.slug]
  const cover = own && (alt ? { ...own, ...alt, alt: alt.alt ?? own.alt } : own)
  const video = look.video ? card.video : undefined
  // A picture with screens: the pill keeps off them, in every look.
  const corner = soon && !!card.video
  const body = (
    <>
      <span className="sr-only">{label(card, index, total, preview)}</span>
      <span aria-hidden="true" data-fx-frame="" className={`relative block p-1.5 ${look.frameClass}`}>
        {look.frame?.(index)}
        <span data-fx="" className="relative block overflow-hidden rounded-[10px]">
          {cover ? (
            <img
              src={cover.src}
              srcSet={srcSetOf(cover.srcSet)}
              sizes={cover.srcSet?.length ? CARD_SIZES : undefined}
              alt={cover.alt}
              width={cover.width}
              height={cover.height}
              loading={index === 0 || onFirstScreen || atOnce ? 'eager' : 'lazy'}
              fetchPriority={onFirstScreen ? 'high' : undefined}
              decoding={atOnce ? 'sync' : 'async'}
              className={`block h-auto w-full object-cover ${preview && !video ? 'transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100' : ''}`}
            />
          ) : (
            <span className="flex w-full items-center justify-center bg-raised text-[13px] leading-4 text-ink-2" style={{ aspectRatio: `${w} / ${h}` }}>
              Mockup image
            </span>
          )}
          {video && <CardVideo {...video} />}
          {preview ? (
            <span data-fx-above="" className={`absolute left-2 top-2 ${look.previewPillClass}`}>Preview</span>
          ) : corner ? (
            <span data-fx-above="" className="pointer-events-none absolute bottom-2 right-2">
              <span className={`card-soon-pill block ${look.soonSmallClass}`}>Coming soon</span>
            </span>
          ) : (
            soon && (
              <span data-fx-above="" className="pointer-events-none absolute inset-0 grid place-items-center">
                <span className={`card-soon-pill ${look.soonPillClass}`}>Coming soon</span>
              </span>
            )
          )}
          <span data-fx-above="" className={`absolute inset-x-2 bottom-2 flex flex-wrap items-end gap-1 ${corner ? 'pr-28' : ''}`}>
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
  const href = card.status === 'live' ? card.href : preview ? card.preview?.href : undefined
  // Narrow screens: one column, back in reading order.
  const order: CSSProperties = { order: index }
  return (
    <li data-project={card.slug} data-category={card.category} style={order} className={soon ? 'card-soon cursor-default' : undefined}>
      {href ? (
        <a href={href} onClick={(e: MouseEvent<HTMLElement>) => handleLinkClick(e, href)} className="group block rounded-[14px]">
          {body}
        </a>
      ) : (
        body
      )}
    </li>
  )
}

export type MasonryProps = {
  look?: MasonryLook
  /** The cards to lay out, numbered and alternated as given: all of them,
      or /work's filtered set. */
  list?: CaseStudyCard[]
  /** How many cards are in view as the page opens (/work has the grid at
      the top), loaded at once and first. */
  firstScreen?: number
  /** Other cards to load the same way: the first of each filter, which
      opens at the top of its own URL. */
  lead?: Set<string>
  atOnce?: boolean
}

export function WorkMasonry({ look = DEFAULT_LOOK, list = caseStudies, firstScreen = 0, lead, atOnce = false }: MasonryProps) {
  const cards = list.map((card, index) => ({ card, index }))
  const previewOn = usePreview()
  const column = (side: 0 | 1) => (
    <ul role="list" className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-3">
      {cards
        .filter(({ index }) => index % 2 === side)
        .map(({ card, index }) => (
          <Card key={card.slug} card={card} index={index} look={look} total={list.length} previewOn={previewOn} onFirstScreen={index < firstScreen || !!lead?.has(card.slug)} atOnce={atOnce} />
        ))}
    </ul>
  )
  return (
    <WorkGrid className={`${SECTION_BODY} flex flex-col gap-3 lg:flex-row lg:items-start`}>
      {column(0)}
      {column(1)}
    </WorkGrid>
  )
}
