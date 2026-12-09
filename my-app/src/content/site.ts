/* Site copy for the redesign, and every gap only Usaid can fill.

   Copy that belongs to the redesign lives here, and wins over the content
   files in src/content/snapshot for every field it defines.

   Rule: nothing here is invented. Where the real fact is missing the value is
   `todo('…')`, which components treat as absent: it is never rendered. Search
   for "todo(" to see everything still waiting on Usaid. */

/** A gap only Usaid can fill. Never rendered. */
export type Todo = { readonly todo: string }

export const todo = (note: string): Todo => ({ todo: `TODO(usaid): ${note}` })

export function isTodo(value: unknown): value is Todo {
  return typeof value === 'object' && value !== null && 'todo' in value
}

/** A text slot: the real value, or a TODO until Usaid fills it. */
export type Slot = string | Todo

/** The value, or undefined while it is still a TODO. */
export function filled<T>(value: T | Todo): T | undefined {
  return isTodo(value) ? undefined : value
}

/* ------------------------------------------------------------------ person */

export const person = {
  name: 'Usaid Ahmed',
  title: 'Product Designer',
  company: 'ByteCorp',
  city: 'Karachi',
  email: 'usaid.ahmedmay@gmail.com',
}

/* -------------------------------------------------------------- experience */

export type ExperienceEntry = {
  /** Matches the content.json entry (for its logo and location) by this name. */
  company: string
  role: string
  /** When the role started, "YYYY-MM". */
  startMonth: YearMonth | Todo
  /** When it ended, "YYYY-MM", or 'present'. */
  endMonth: YearMonth | 'present' | Todo
  bullets: string[] | Todo
}

/** A month, "YYYY-MM", like "2026-01". */
export type YearMonth = `${number}-${number}`

export const experience: ExperienceEntry[] = [
  {
    company: 'Bytecorp Technologies',
    role: 'Product Designer',
    startMonth: '2026-01',
    endMonth: 'present',
    // The original design carried these three, and the live site showed them
    // under every role. Confirm they are ByteCorp's and true before using:
    //   'Own end to end product design across Resident App, ERP, Payments, Helpdesk, and Smart Devices.'
    //   'Led the design and launch of QuickPass, now used across 500+ societies with 28,000+ downloads.'
    //   'Redesigned the Helpdesk ecosystem and contributed to large scale payments and access control experiences.'
    bullets: todo('ByteCorp bullets: the QuickPass set above, the content.json set, or new ones'),
  },
  {
    company: 'Codefied',
    role: 'UX Designer',
    startMonth: todo('Codefied start month, "YYYY-MM"'),
    endMonth: todo('Codefied end month, "YYYY-MM"'),
    bullets: todo('Codefied bullets, in your words'),
  },
  {
    company: 'Techtree.io',
    role: 'UX Designer',
    startMonth: todo('Techtree.io start month, "YYYY-MM"'),
    endMonth: todo('Techtree.io end month, "YYYY-MM"'),
    bullets: todo('Techtree.io bullets, in your words'),
  },
  {
    company: 'Improdata',
    role: 'UI/UX Designer Intern',
    startMonth: todo('Improdata start month, "YYYY-MM"'),
    endMonth: todo('Improdata end month, "YYYY-MM"'),
    bullets: todo('Improdata bullets, in your words'),
  },
]

/* ----------------------------------------------------------- proof (ph. 2) */

export type ProofFigure = { value: number; suffix?: string; label: string }

/** The home page's stats band (pixel counters in light and dark, ink
    counters in sketch). Off for now: the components and their content stay
    in the repo, and with this false neither home page imports them (the
    bundler drops them), so the band costs nothing. Set it to true to bring
    the band back between the hero and Selected work. */
export const SHOW_STATS = false

/* The hero's stats. Typed figures only where Usaid has given them; the rest
   are counted from the site itself in ProofStrip (companies in Experience,
   case studies on the site), so they can never drift from what is shown. */
export const proof = {
  // Usaid is confirming these two.
  quickPassDownloads: { value: 28000, suffix: '+', label: 'QuickPass downloads' } as ProofFigure,
  quickPassSocieties: { value: 500, suffix: '+', label: 'societies using QuickPass' } as ProofFigure,
  /** The year Usaid started designing, like 2019. Hidden until given;
      the figure is then counted from it. */
  designingSince: todo('the year you started designing, like 2019') as number | Todo,
}

/* ------------------------------------------------------------ hero (ph. 2) */

export const hero = {
  headlinePrefix: 'Design is my favorite thing to',
  /** Each word comes with the handwritten note shown by the portrait. */
  words: [
    { word: 'Untangle', note: 'messy flows!' },
    { word: 'Simplify', note: 'less clicks!' },
    { word: 'Ship', note: 'live!' },
  ],
  intro:
    "I'm a product designer at ByteCorp in Karachi. I led QuickPass, now used in 500+ societies with 28,000+ downloads.",
  /** The hero, the same in every mode (shared/HeroCopy.tsx): the greeting
      as the headline, then one sentence built from the intro's facts.
      Phrases between ** are set in bold. */
  greeting: "Hi, I'm Usaid.",
  sentence:
    "I'm a **product designer** at ByteCorp in Karachi, where I led **QuickPass**, now used in **500+ societies** with 28,000+ downloads.",
  /** The handwritten note when the portrait is clicked. Until Usaid writes
      his own, the page shows the default below. */
  portraitNote: todo("the portrait's click note (default: Yes, that's me)") as string | Todo,
  workedWith: ['ByteCorp', 'Codefied', 'Techtree.io', 'Improdata'],
}

/** The footer's quiet closing line (every mode), its last word in the
    accent. Also the site's meta description (index.html). */
export const closingLine = { text: 'Design is my favorite thing to', accent: 'Overthink' }

export const audiences: {
  recruiters: Record<'title' | 'years' | 'domains' | 'openTo' | 'topCaseStudies', Slot>
  clients: Record<'proof' | 'startProjectUrl', Slot>
} = {
  recruiters: {
    title: todo('your title as recruiters should read it'),
    years: todo('years of experience'),
    domains: todo('domains, like fintech, proptech, SaaS'),
    openTo: todo('confirm: "Open to senior product design roles"'),
    topCaseStudies: todo('the 3 case studies recruiters see first, by slug'),
  },
  clients: {
    proof: todo('confirmed freelance numbers only, or leave empty'),
    startProjectUrl: todo('where "Start a project" goes: email, form or booking link'),
  },
}

/* ---------------------------------------------------------------- contact */

/** The profile the recommendations (below) link into. */
const LINKEDIN_PROFILE = 'https://www.linkedin.com/in/usaid-ahmed-838643222/'

/** The resume: the PDF in public/resume/, under a name that never changes.
    Its size is read when the site is built (vite.config.ts); with no file
    there, nothing about a resume is shown. */
export const resume: { href: string; fileName: string; size: string } | null = __RESUME_BYTES__
  ? { href: '/resume/Usaid-Ahmed-Resume.pdf', fileName: 'Usaid-Ahmed-Resume.pdf', size: `${Math.round(__RESUME_BYTES__ / 1024)} KB` }
  : null

export const contact: { email: string } & Record<'resumeUrl' | 'instagram' | 'whatsapp' | 'phone' | 'linkedin' | 'portraitCutout', Slot> = {
  email: person.email,
  resumeUrl: resume?.href ?? todo('resume PDF'),
  instagram: todo('<FILL> Instagram profile, the full URL'),
  whatsapp: todo('<FILL> WhatsApp number, international format, digits only'),
  phone: todo('phone number, if you are happy to publish it'),
  linkedin: LINKEDIN_PROFILE,
  portraitCutout: todo('the portrait as a transparent PNG or WebP cutout, for night mode'),
}

/* --------------------------------------------------------------- socials */

export type Social = {
  id: 'linkedin' | 'instagram' | 'whatsapp'
  /** As written in a list of links. */
  name: string
  /** The icon button's accessible name. */
  label: string
  href: string
}

const WHATSAPP_GREETING = 'Hi Usaid, I found you through your portfolio.'
const whatsappLink = (number: string | undefined) => number && `https://wa.me/${number}?text=${encodeURIComponent(WHATSAPP_GREETING)}`

/** Every social link the site shows, in order. One that is still a <FILL>
    above is left out. */
export const socials: Social[] = [
  { id: 'linkedin' as const, name: 'LinkedIn', label: 'LinkedIn', href: filled(contact.linkedin) },
  { id: 'instagram' as const, name: 'Instagram', label: 'Instagram', href: filled(contact.instagram) },
  { id: 'whatsapp' as const, name: 'WhatsApp', label: 'Message Usaid on WhatsApp', href: whatsappLink(filled(contact.whatsapp)) },
].filter((s): s is Social => !!s.href)

/* ------------------------------------------------------- work (ph. 1 to 3) */

export const work: { layout: 'masonry' | 'carousel'; ndaSlugs: string[]; ndaNote: Slot; filters: Slot } = {
  /** The home page's case studies: the two-column masonry of framed cards
      (caseStudies, below), or the WebGL carousel, parked until its
      animation is redone. */
  layout: 'masonry',
  /** Project slugs to show as NDA cards (blurred cover, email for details). */
  ndaSlugs: [],
  ndaNote: todo('which projects, if any, are under NDA'),
  // Captions and highlights live in components/home/work/projectMeta.ts;
  // Karo Car's line is a TODO there.
  filters: todo('which projects count as client work, motion and play'),
}

/* ------------------------------------------------------------------ /work */

/** /work's heading (its grid is the home page's "Selected work" section,
    with type filters). Its title and description: content/pages.ts. */
export const workPage = {
  heading: "Things I've designed and built",
}

/* ---------------------------------------------- case study cards (masonry) */

/* The home page's case studies (components/shared/WorkMasonry.tsx), in
   this order: on wide screens odd cards stack on the left, even on the
   right; on narrow screens one column, 01 to 08. No one-liners, metrics or
   dates: the cover, the name and the tags.

   - tags: up to three; for now only the project type. Add more only when
     they are true.
   - status: "coming-soon" is a plain card, not a link; "live" with an href
     makes the whole card a link.
   - cover: optional. Without it the card shows a placeholder at mockRatio
     (width:height); with it the image shows at its own ratio. The cards
     without a case study yet show their own pixel sky (sky() below).

   Covers: public/work/<slug>/cover.webp, WebP, 1600px wide, 1000 to 2000px
   tall (16:10 to 4:5), exported at the image's own ratio, with that width
   and height entered in cover. Optional srcSet: smaller copies
   (cover-800.webp, cover-1200.webp) with their widths; the card sets sizes. */

export type WorkCategory = 'website' | 'web-app' | 'mobile-app'

/** /work's filters, in this order after "All": the button's label, its
    ?type= value, and how a result is announced. A filter with no projects
    is not shown; the counts come from the cards. */
export const workCategories: { id: WorkCategory; label: string; query: string; one: string; many: string }[] = [
  { id: 'website', label: 'Websites', query: 'websites', one: 'website', many: 'websites' },
  { id: 'web-app', label: 'Web apps', query: 'web-apps', one: 'web app', many: 'web apps' },
  { id: 'mobile-app', label: 'Mobile apps', query: 'mobile-apps', one: 'mobile app', many: 'mobile apps' },
]

export type CaseStudyCard = {
  slug: string
  title: string
  /** Which /work filter shows it. */
  category: WorkCategory
  tags: string[]
  status: 'coming-soon' | 'live'
  /** Only used when status is "live". */
  href?: string
  cover?: { src: string; alt: string; width: number; height: number; srcSet?: { src: string; width: number }[] }
  /** The cover with its screens in motion, played on hover
      (shared/CardVideo.tsx). Only a cover with screens has one, and it ships
      only where that cover's screens and project do. */
  video?: { webm: string; mp4: string }
  /** The placeholder's shape until a cover arrives, width to height. */
  mockRatio?: [number, number]
  /** A case page that is written but not published: in development, or
      with ?preview=1 in the URL, a "coming soon" card becomes a link to
      it with a "Preview" pill. The production build never links it (the
      pre-rendered home has no href). tags: the case page's chips, for the
      link's accessible name. */
  preview?: { href: string; tags: string[] }
}

/** A card image and its 800 and 1200 copies: <name>.webp, -1200, -800. */
function images(slug: string, name: string) {
  const dir = `/work/${slug}`
  return {
    src: `${dir}/${name}-1200.webp`,
    srcSet: [
      { src: `${dir}/${name}-800.webp`, width: 800 },
      { src: `${dir}/${name}-1200.webp`, width: 1200 },
      { src: `${dir}/${name}.webp`, width: 1600 },
    ],
  }
}

/** A card's image from scripts/card-skies.mjs: 1600 wide at `height`, with
    its 800 and 1200 copies. Sky-only images show nothing, so their alt is
    empty; one with screens says what is on them. */
function sky(slug: string, height: number, alt = ''): NonNullable<CaseStudyCard['cover']> {
  return { ...images(slug, 'cover'), alt, width: 1600, height }
}

/** A card's hover video: public/work/<slug>/card.webm and card.mp4. */
const clip = (slug: string) => ({ webm: `/work/${slug}/card.webm`, mp4: `/work/${slug}/card.mp4` })

/** Talent Forge's screens on its sky (scripts/talent-forge-card.mjs), only
    where __TF_MOCKUPS__ allows (vite.config.ts); the sky alone elsewhere. */
export const TF_MOCKUPS: boolean = __TF_MOCKUPS__
const talentForge = TF_MOCKUPS
  ? {
      ...images('talent-forge', 'mockups'),
      alt: 'Talent Forge dashboard showing track progress, learning streak, documents and certificates, with the profile and getting started screens behind it',
      width: 1600,
      height: 1400,
    }
  : sky('talent-forge', 1400)

/** Oro's screens on its sky, only where unpublished work is included (client
    material until permission is confirmed); the sky alone elsewhere. */
export const ORO_MOCKUPS: boolean = __INCLUDE_UNPUBLISHED__
const oro = ORO_MOCKUPS
  ? {
      ...images('oro-patient', 'mockups'),
      alt: "The Oro patient app's Home screen beside the provider portal's dashboard",
      width: 1600,
      height: 1200,
    }
  : sky('oro-patient', 1200)

export const caseStudies: CaseStudyCard[] = [
  {
    slug: 'dayframe',
    title: 'Dayframe',
    category: 'web-app',
    tags: ['Product build'],
    status: 'coming-soon',
    preview: __INCLUDE_UNPUBLISHED__ ? { href: '/work/dayframe', tags: ['Product build', 'Interaction design', 'Design system'] } : undefined,
    cover: {
      src: '/work/dayframe/cover-1200.webp',
      alt: "Dayframe in its dark theme: My Sheet for week 3 of November, with the lead dashboard in front of it",
      width: 1600,
      height: 1000,
      srcSet: [
        { src: '/work/dayframe/cover-800.webp', width: 800 },
        { src: '/work/dayframe/cover-1200.webp', width: 1200 },
        { src: '/work/dayframe/cover.webp', width: 1600 },
      ],
    },
    video: __INCLUDE_UNPUBLISHED__ ? clip('dayframe') : undefined,
    mockRatio: [16, 13],
  },
  { slug: 'oro-patient', title: 'Oro patient', category: 'mobile-app', tags: ['Healthcare app'], status: 'coming-soon', preview: __INCLUDE_UNPUBLISHED__ ? { href: '/work/oro-patient', tags: ['Healthcare', 'Mobile app', 'Design system'] } : undefined, cover: oro, video: ORO_MOCKUPS ? clip('oro-patient') : undefined },
  { slug: 'talent-forge', title: 'Talent Forge', category: 'web-app', tags: ['Portal web app'], status: 'coming-soon', cover: talentForge, video: TF_MOCKUPS ? clip('talent-forge') : undefined },
  {
    slug: 'shukar-hai',
    title: 'Shukar Hai',
    category: 'website',
    tags: ['Website'],
    status: 'coming-soon',
    video: clip('shukar-hai'),
    cover: sky(
      'shukar-hai',
      1000,
      "Two screens of the Shukar Hai website on a golden pixel sky: the home page's hero, with smiling children in a street and a Dawat box order form (1 to 100 boxes, PKR 500, what are you grateful for today?), and in front of it a full-page design exploration with a meal slider (08 meals, Rs. 7600) above an orange section, Show Gratitude through Sacrifice",
    ),
  },
  { slug: 'bytecorp', title: 'ByteCorp', category: 'website', tags: ['Website'], status: 'coming-soon', cover: sky('bytecorp', 1000) },
  { slug: 'physics-with-talha', title: 'Physics with Talha', category: 'website', tags: ['Website'], status: 'coming-soon', cover: sky('physics-with-talha', 1400) },
  { slug: 'cricpr', title: 'CricPR', category: 'mobile-app', tags: ['App'], status: 'coming-soon', cover: sky('cricpr', 1500) },
  { slug: 'karocar', title: 'Karocar', category: 'web-app', tags: ['Portal web app'], status: 'coming-soon', cover: sky('karocar', 1000) },
]

/* -------------------------------------------------------- testimonials (5) */

/** A recommendation as it was given, staged as a short chat (home/
    Recommendations.tsx): Usaid's framing lines, the recommendation word for
    word (one bubble per paragraph), and Usaid's reply. */
export type Testimonial = {
  id: string
  name: string
  firstName: string
  initials: string
  role: string
  /** How they know Usaid, shown as the card's tag. */
  tag: 'Client' | 'Colleague' | 'Manager' | 'Teammate'
  /** false: no photo supplied, so the initials show (shared/Avatar.tsx). */
  photo?: false
  /** When it was given on LinkedIn, YYYY-MM-DD. */
  isoDate: string
  source: 'LinkedIn'
  url: string
  // framing and reply are Usaid's chat lines, not part of the recommendation
  framing: string[]
  /** The recommendation itself, exactly as written: one entry per paragraph. */
  quote: string[]
  reply: string
}

const LINKEDIN_RECOMMENDATIONS = `${LINKEDIN_PROFILE}details/recommendations/`

/** Real recommendations only. Empty renders nothing. */
export const testimonials: Testimonial[] = [
  {
    id: 'talha',
    name: 'Talha Ahmed',
    firstName: 'Talha',
    initials: 'TA',
    role: 'Founder, Physics with Talha',
    tag: 'Client',
    isoDate: '2026-11-30',
    source: 'LinkedIn',
    url: LINKEDIN_RECOMMENDATIONS,
    framing: ['Hey Talha', 'Be honest, how was the redesign?'],
    quote: [
      "I worked with Usaid on redesigning the website for my online academy, Physics with Talha (physicswithtalha.com), and I couldn't be happier with the result.",
      'He understood the vision right away and delivered a clean, modern, and student-friendly design that genuinely elevates the brand. Even though a few remaining pages are still in the rollout phase, the live transformation has already made a huge difference.',
      "Usaid is reliable, receptive to feedback, and executes with real attention to detail. I'd gladly recommend him to anyone looking to revamp their web presence.",
    ],
    reply: 'Law of conservation of compliments: I owe you one back. Thank you, Talha.',
  },
  {
    id: 'laiba',
    name: 'Laiba Tariq',
    firstName: 'Laiba',
    initials: 'LT',
    role: 'Founder, Momentum',
    tag: 'Client',
    isoDate: '2026-10-02',
    source: 'LinkedIn',
    url: LINKEDIN_RECOMMENDATIONS,
    framing: ['Hey Laiba', 'Be honest, was I annoying when I pushed back?'],
    quote: [
      'Usaid developed the UI/UX of my marketing agency with speed, efficiency and clear understanding of how to make a website flow work in the best possible way.',
      'He was communicative, asked the right questions and pushed back when requests did not make technical sense. I would highly recommend him to anyone looking for a senior UI/UX designer!!',
    ],
    reply: 'Pushed back and still got a recommendation. Best client ever. Thank you, Laiba.',
  },
  {
    id: 'mahnoor',
    name: 'Mahnoor Pirzada',
    firstName: 'Mahnoor',
    initials: 'MP',
    role: 'Junior UX Designer, ByteCorp Technologies',
    tag: 'Teammate',
    photo: false,
    isoDate: '2026-12-08',
    source: 'LinkedIn',
    url: LINKEDIN_RECOMMENDATIONS,
    framing: ['Hey Mahnoor', 'Be honest, did my storyboards ever make sense?'],
    quote: [
      "I can vouch for the creativity and quality that shine through in Usaid's work. I've seen the thought and detail he puts into his designs, especially when it comes to branding, and also got to see his thought process and workflow firsthand when we worked together on marketing video storyboards.",
      'He works fast, stays up to date with the latest tools and tech (I learnt a LOT from him in this area), and has an impeccable sense of design.',
      "If you're looking for someone adaptable and efficient, who's always learning, growing, and staying industry-relevant, Usaid is your person.",
    ],
    reply: 'Noted. First pick of the next storyboard is yours. Thank you, Mahnoor.',
  },
]

/* ------------------------------------------------------------- eggs (3-5) */

export const eggs: Record<'chaiCups' | 'hicksLawLine' | 'tvStills' | 'playUrl' | 'tankNote', Slot> = {
  chaiCups: todo('a fixed, honest count of cups of chai behind this portfolio'),
  hicksLawLine: todo('one handwritten line for the Hick\'s law constellation'),
  tvStills: todo('3 or 4 stills or short loops of your motion work for the rooftop TV'),
  playUrl: todo('where "Play" goes; there is no Play page yet'),
  // Until this is filled the scene shows the default, "Karachi, 6am".
  tankNote: todo('the note beside the overflowing water tank (egg 12)'),
}

/* ------------------------------------------------------------------- meta */

/* Mirrored by hand in index.html, which is static HTML read by crawlers. */
export const meta = {
  title: 'Usaid Ahmed - Product Designer',
  description: 'Usaid Ahmed, product designer at ByteCorp in Karachi.',
  // public/og-image.png is drawn by scripts/og-image.mjs from the scene.
}
