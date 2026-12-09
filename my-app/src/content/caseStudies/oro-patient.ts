import type { CaseMedia, CaseStudyPage } from './types'

/* Oro: the patient app and the provider portal. Copy as supplied; an empty
   field stays empty (the draft view, ?draft=1 in development, lists them).
   Unpublished: out of a production build (vite.config.ts, UNPUBLISHED).
   Every screen shown is from the clickable prototype, with dummy data. */

const DIR = '/work/oro-patient'

/** A composed image and its 800 and 1200 copies. */
const shot = (name: string, height: number, alt: string, caption?: string, loop?: CaseMedia['loop']): CaseMedia => ({
  description: name,
  src: `${DIR}/${name}-1200.webp`,
  srcSet: [
    { src: `${DIR}/${name}-800.webp`, width: 800 },
    { src: `${DIR}/${name}-1200.webp`, width: 1200 },
    { src: `${DIR}/${name}.webp`, width: 1600 },
  ],
  alt,
  caption,
  width: 1600,
  height,
  loop,
})

/** One captured screen for "All screens": a phone or a portal window. */
const screen = ([name, caption, alt]: string[]): CaseMedia => {
  const phone = name.startsWith('app-')
  const [small, large] = phone ? [390, 780] : [800, 1440]
  return {
    description: name,
    src: `${DIR}/screen-${name}.webp`,
    srcSet: [
      { src: `${DIR}/screen-${name}-${small}.webp`, width: small },
      { src: `${DIR}/screen-${name}.webp`, width: large },
    ],
    alt,
    caption,
    width: large,
    height: phone ? 1688 : 900,
  }
}

const SCREENS = [
  ['app-home', 'Patient: Home', "Home in the patient app: today's tasks, with 2 of 4 logged"],
  ['app-care-plan', 'Patient: Care plan', 'The care plan in the patient app, grouped by type'],
  ['app-what-changed', 'Patient: What changed', 'What changed in the care plan: an item added, one changed and one stopped'],
  ['app-pain-drawing', 'Patient: Pain drawing', 'A pain drawing on a body outline with areas marked'],
  ['app-flare', 'Patient: Flare report', 'A flare report with urgent guidance in red'],
  ['app-progress', 'Patient: Progress', "The patient's own entries over seven days, with a missed day left as a gap"],
  ['portal-dashboard', 'Portal: Review queue', "The provider portal's dashboard, a queue of submissions to review"],
  ['portal-monitoring', 'Portal: Monitoring', 'A patient record on its monitoring tab, with missed days drawn as gaps'],
  ['portal-first-visit', 'Portal: First visit', 'A first visit history with unanswered fields marked Not asked'],
  ['portal-exam', 'Portal: Examination', 'An examination with an acknowledged clinical warning'],
  ['portal-ai-draft', 'Portal: Optional AI draft', 'An AI draft of possibilities, each with evidence for and against'],
  ['portal-release', 'Portal: Sign and release', 'A released care plan beside a preview of what the patient will see'],
]

const oroPatient: CaseStudyPage = {
  slug: 'oro-patient',
  name: 'Oro patient',
  title: 'Oro: one design system for patients and clinicians',
  category: 'mobile-app',
  summary: 'A patient app and a provider portal for an orofacial pain clinic platform, designed on one system and built as a complete clickable prototype.',
  tags: ['Healthcare', 'Mobile app', 'Design system'],
  /* The cover is the reel's first frame (design-sources/oro/reel.mjs, local
     only): the app's Home beside the portal's Dashboard. */
  cover: shot(
    'hero',
    1000,
    "The Oro patient app's Home screen beside the provider portal's dashboard, which greets Dr. Chen with 9 submissions to review",
    undefined,
    {
      webm: `${DIR}/reel.webm`,
      mp4: `${DIR}/reel.mp4`,
      small: { webm: `${DIR}/reel-800.webm`, mp4: `${DIR}/reel-800.mp4` },
      label:
        'A 24-second loop of the Oro prototype: in the patient app, Home, the care plan, what changed in the plan and progress; in the provider portal, the dashboard, the patient list, a first visit, an examination with a warning acknowledged, an optional AI draft, and a care plan signed and released.',
    },
  ),
  facts: { role: 'Product designer, patient app and provider portal', team: '', timeline: '', tools: '', status: 'Phase 1 prototype' },
  tldr: {
    problem: 'A clinic needs patients and clinicians to work from the same care plan between visits, without a missing answer ever being read as a normal one.',
    solution: "A patient mobile app and a provider web portal on one design system, held to five clinical rules from the client's proposal, and a complete clickable prototype of both.",
    impact: 'Predicted: missing data never mistaken for a normal answer, patients who know what to do today, and faster, safer visits.',
  },
  inAMinute: {
    problem: 'A clinic needs patients and clinicians to work from the same care plan between visits, without a missing answer ever being read as a normal one.',
    designed: "A patient mobile app and a provider web portal on one design system, held to five clinical rules from the client's proposal, and a complete clickable prototype of both.",
    owned: ['The patient mobile app.', 'The Phase 1 provider web portal.', 'The design system they share.', 'A clickable prototype of both, every screen and flow.'],
    outcome: 'A complete Phase 1 prototype of both products, with every screen and flow clickable.',
  },
  before: { text: '', image: { description: 'Before', width: 1600, height: 1000 } },
  problem: {
    text: 'Care for orofacial pain happens mostly between visits, in exercises, a night splint, medication and daily habits. Two people share one plan: a clinician who writes and signs it, and a patient who lives with it.',
    points: [],
    closing: 'In clinical software the risky part is the data. A question left blank and read as "No", or a missing value read as zero, can change a clinical decision.',
    reaction: {
      src: `${DIR}/reaction.png`,
      alt: 'Pixel art: a question on a clipboard is stamped Unknown, and a second stamp reading No is crossed out',
      caption: 'A blank is not a No.',
      seconds: 4,
    },
  },
  rules: [
    { rule: 'Missing is not "No".', why: 'Unknown, declined, not asked, not examined and not recorded each get their own dashed or striped style. They are never shown as No, Normal or 0.' },
    { rule: 'Warn, never block.', why: 'Clinical warnings are visible but never stop the clinician. Urgent guidance for patients uses pre-approved wording, in red.' },
    { rule: 'AI is optional and for providers only.', why: 'The differential is a draft with evidence for and against, and the patient never sees it.' },
    { rule: 'Sign, then release.', why: 'Signing and releasing are separate actions, and patients only see content that is signed and released.' },
    { rule: 'No scores for patients.', why: 'Patients see their own entries and trends, with gaps shown as gaps. No health scores, no diagnoses.' },
  ],
  solutions: [
    {
      id: 'plan',
      title: 'A plan the patient can follow',
      aside: 'A plan that says what changed, so nobody plays spot the difference.',
      decision:
        'The patient app opens on Home, today at a glance, with the plan one tap away on Care plan. Plan items are grouped by type, such as exercises, splint and sleep, and medication, each with its own tint, and every item opens to a detail screen. When the clinician revises the plan, "What changed" shows what is different. The app has five tabs: Home, Care plan, Log, Progress and Messages.',
      tradeoff: '',
      images: [
        shot(
          'plan',
          1120,
          'Three phone screens. Home: 2 of 4 tasks logged today, with the next exercise set. Your care plan: two assigned exercises, a new night splint, self-care guidance and medication instructions. What changed: night splint added, jaw relaxation changed from 2 to 3 times daily, warm compress stopped',
          'Home, Care plan and What changed. Dummy data.',
        ),
      ],
    },
    {
      id: 'check-in',
      title: 'Check in one topic at a time',
      decision:
        'The daily check-in is split into one topic per screen: symptoms, pain, jaw activity, sleep, jaw habits, relief, afterward, a note and a review. A pain drawing lets the patient mark where it hurts, and a flare report is always reachable, with urgent guidance in red when it applies.',
      tradeoff: '',
      images: [
        shot(
          'check-in',
          1120,
          'Three phone screens. A pain drawing on a body outline with four areas marked. A daily check-in step asking how much jaw or facial pain there was today, with 4 of 10 chosen. A flare report with a red Need help now card and a Call 911 button, when it started and what happened',
          'Pain drawing, check-in and flare report with urgent guidance. Dummy data.',
        ),
      ],
    },
    {
      id: 'progress',
      title: 'Progress that shows gaps',
      decision: "Progress and the 8-week check show the patient's own entries over time. A day with no entry stays a gap and is never drawn as zero, and no score or diagnosis appears.",
      tradeoff: '',
      images: [
        shot(
          'progress',
          1120,
          'Two phone screens. Your progress: a seven day line chart of facial pain that breaks on Monday, the day with no entry, above a sleep quality chart. The 8-week check: four short forms to complete, with a note that no scores are shown here',
          'Progress and the 8-week check. Dummy data.',
        ),
      ],
    },
    {
      id: 'visit',
      title: 'A visit, from history to a signed plan',
      aside: 'The AI drafts. The clinician decides.',
      decision:
        'In the provider portal a first visit moves from history to examination, where missing answers keep their own style, to an optional AI differential that lists evidence for and against, to review and sign. The care plan then goes from draft to signed to released, with a preview of what the patient will see. Warnings are acknowledged, not blocking.',
      tradeoff: '',
      images: [
        shot(
          'visit',
          1042,
          'Four provider portal screens. A first visit history, with unanswered fields striped and marked Not asked. An examination with an acknowledged clinical warning about a new sensory change. An AI draft listing three possibilities, each with supporting, opposing and missing information. A released care plan beside a preview of what the patient will see',
          'First visit, examination warning, AI differential and release with patient preview. Dummy data.',
        ),
      ],
    },
    {
      id: 'record',
      title: 'The record between visits',
      decision:
        'The dashboard is a review queue. Each patient record has nine tabs, including questionnaires, monitoring with trends and gaps, messages and flare reports, follow-up visits, the care plan with its revisions, and documents with the audit history.',
      tradeoff: '',
      images: [
        shot(
          'record',
          1280,
          "Two provider portal screens. The dashboard's queue of patient submissions waiting for review. A patient record on its monitoring tab, with four weeks of pain ratings, missed days drawn as striped gaps, and the monitoring assignments below",
          'Review queue and a patient record with monitoring. Dummy data.',
        ),
      ],
    },
  ],
  gallery: SCREENS.map(screen),
  impact: {
    items: [
      {
        headline: "Blank never reads as No",
        why: "Unknown, declined and not examined each have their own style, so a missing answer cannot be mistaken for a normal one.",
        measure: "Record audits for missing values recorded as No, Normal or 0.",
      },
      {
        headline: "Patients know what to do today",
        why: "Home shows today's tasks and \"What changed\" shows plan revisions, so patients do not have to compare versions.",
        measure: "Share of plan items completed, and check-ins completed per week.",
      },
      {
        headline: "Faster, safer visits",
        why: "History, examination, the optional AI draft and signing sit in one flow, and warnings inform without blocking.",
        measure: "Time from the start of a visit to a signed note, and warnings acknowledged versus ignored.",
      },
      {
        headline: "Patients see only what is ready",
        why: "Signing and releasing are separate, so a draft plan never reaches the patient.",
        measure: "Patient messages about unclear or unexpected content, and releases made without a signed visit.",
      },
    ],
  },
  system: {
    text: [
      'The system is called botanical editorial: an ivory ground, white cards, ink text, a fresh green and a lime accent that marks the active tab and the arrow in primary buttons. Headlines mix a light and a bold weight. Buttons are pills; cards and inputs have generous radii; avatars use a leaf shape.',
      'Colour carries meaning. Plan types have their own tints, urgent red and notice amber are kept for those meanings only, and missing data has its own dashed and striped style.',
      'The patient app and the provider portal share tokens and components, so a patient and a clinician see one product. Icons are Lucide, and the type falls back from Helvetica Now to Inter Tight.',
    ].join('\n\n'),
    image: shot(
      'system',
      1304,
      'A board of the design system: colour swatches, the light and bold headline type, pill buttons, the tab bar and a leaf-shaped avatar, plan type tints, the urgent red and notice amber states, the missing data styles and a chart with a day left empty',
      'Tokens and components from the prototype.',
    ),
  },
  build: {
    text: 'Both products exist as one HTML prototype: every screen and every flow is clickable, with the final design written into the markup so developers can rebuild each screen as a component. The patient app targets Flutter and the provider portal targets Next.js. All names, dates and clinical text in it are dummy data.',
  },
  outcome: { stats: [], text: 'A complete Phase 1 prototype of both products, with every screen and flow clickable.' },
  reflection: [],
  next: [],
  published: false,
}

export default oroPatient
