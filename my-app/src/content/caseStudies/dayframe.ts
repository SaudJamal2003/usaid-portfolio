import type { CaseStudyPage } from './types'

/* Dayframe: the final copy, from Usaid's Dayframe plan and rules files.
   Fields with no copy stay empty (facts.team, next); the draft view
   (?draft=1 in development) lists them.

   The images are composed from 2x captures of the real Dayframe prototype
   running its portfolio seed (?seed=portfolio): the default demo data with
   invented teammate and project names. Usaid, ByteCorp Design and Talent
   Forge are the only real names. "Before" is not the team's sheet: it is
   an HTML table laid out like it, with invented sample rows. The import
   preview reads the app's import-demo workbook, renamed the same way. */

const DIR = '/work/dayframe'

/* "All screens": the same portfolio-seed captures (scripts/case-screens.mjs). */
const screen = ([name, caption, alt]: string[]) => ({
  description: name,
  src: `${DIR}/screen-${name}.webp`,
  srcSet: [
    { src: `${DIR}/screen-${name}-800.webp`, width: 800 },
    { src: `${DIR}/screen-${name}.webp`, width: 1440 },
  ],
  alt,
  caption,
  width: 1440,
  height: 900,
})

const SCREENS = [
  ["my-sheet", "My Sheet, week view", "My Sheet for week 3 with two logged rows on Monday and an empty row on each day"],
  ["suggestions", "The day pre-filled from suggestions", "My Sheet with faded suggestion rows under Monday, each with an add button"],
  ["log-time", "Log time, with the duration read back", "The Log time dialog with a task filled in and \"1h30\" read as 1h 30m"],
  ["backfill", "Backfill, one day cleared", "The Backfill page with one day collapsed to a summary and the next open"],
  ["puzzle", "The daily puzzle", "The daily puzzle solved on the first try, with the team list by finish time"],
  ["my-work", "My Work, one week", "My Work: total hours, days logged, hours per day, hours by project and a timesheet"],
  ["projects", "Projects", "Project cards with hours this month and items awaiting feedback"],
  ["project", "One project", "The Talent Forge project: hours per week, contributors and activity"],
  ["team", "Team, by day", "The team board for Monday, one column per person"],
  ["dashboard", "Lead dashboard", "The lead dashboard with team hours, workload per person and hours by project"],
  ["import-upload", "Import: choose the old sheet", "The import dialog asking for an Excel or CSV file, or pasted cells"],
  ["import-who", "Import: which block is yours", "The import dialog asking which person in the sheet you are"],
  ["import-preview", "Import: preview and fix", "The import preview with rows grouped by day and guessed projects"],
  ["reminders", "Reminders", "Reminder settings with a preview of the Slack message"],
  ["integrations", "Integrations (simulated)", "Integration settings for Google Calendar, Slack and Figma, simulated in the demo"],
  ["login", "Sign in", "The Dayframe sign-in screen: \"Your day, framed in 60 seconds\" beside a 3D calendar"],
]

const dayframe: CaseStudyPage = {
  slug: 'dayframe',
  name: 'Dayframe',
  title: 'Dayframe: replacing the workload sheet my design team kept forgetting',
  summary: "A daily work log for ByteCorp's design team, designed to take under 60 seconds and built as a working prototype.",
  tags: ['Product build', 'Interaction design', 'Design system'],
  cover: {
    description: 'My Sheet, with the lead dashboard',
    src: `${DIR}/cover-1200.webp`,
    srcSet: [
      { src: `${DIR}/cover-800.webp`, width: 800 },
      { src: `${DIR}/cover-1200.webp`, width: 1200 },
      { src: `${DIR}/cover.webp`, width: 1600 },
    ],
    alt: "Dayframe in its dark theme: My Sheet for week 3, 16 to 20 November, with today's first two rows logged, and the lead dashboard in front of it showing team hours, working days logged and workload per person",
    width: 1600,
    height: 1000,
    loop: {
      webm: `${DIR}/reel.webm`,
      mp4: `${DIR}/reel.mp4`,
      small: { webm: `${DIR}/reel-800.webm`, mp4: `${DIR}/reel-800.mp4` },
      label:
        'A 25-second loop of Dayframe in its dark theme: a row logged as "1h 30m", the day pre-filled from suggestions, a missed day caught up in Backfill, the daily puzzle solved, the lead dashboard exported to Excel, the old sheet imported, and a switch to the light theme and back.',
    },
  },
  facts: {
    role: 'Product designer and prototype builder',
    timeline: 'Started November 2026',
    tools: 'React, TypeScript, Tailwind, HeroUI, Claude Code',
    status: 'Working demo; backend to follow',
  },
  tldr: {
    problem: 'Every day, each designer on our team logs their work in a shared monthly Google Sheet. People forget, then rebuild a week or two from memory.',
    solution: 'A portal that makes logging a day take under a minute.',
    impact: 'Predicted: logging in under a minute, fewer gaps in the record, and less cleanup for leads.',
  },
  inAMinute: {
    problem:
      'Every day, each designer on our team logs their work in a shared monthly Google Sheet. People forget, then rebuild a week or two from memory. Leads and PMs still use that sheet as proof of workload.',
    designed:
      "A portal that makes logging a day take under a minute. It pre-fills what it can from the calendar, yesterday's open work and recurring tasks, reads time however you type it, and exports in the same layout as the current sheet. In the prototype the integrations are simulated with realistic data.",
    owned: [
      'The product: scope, roles, rules and flows.',
      'The interface and its design system.',
      'The working prototype, built as a front end with a mock data layer.',
      'The pitch story for the team.',
    ],
    outcome: "A working demo of the whole flow, from logging a task to the lead's export. The backend and real integrations come next.",
  },
  before: {
    text: 'The team logs work in one shared Google Sheet. Weeks sit side by side and people stack down the page. Each person gets a table per weekday with task, time taken, delivery time, status and comment. Holidays are merged cells.',
    image: {
      description: "the team's sheet, redrawn with sample entries",
      src: `${DIR}/before.webp`,
      alt: 'A Google Sheet with two weeks side by side, week 1 (2 to 6 November) and week 2 (9 to 13 November). Two people, Usaid and Maren, are stacked down the page, each with a small table per weekday: tasks assigned, time taken, delivery time PST, status and comment. Times are typed in mixed forms such as "15 min", "1.75" and "2 hours", statuses are coloured cells, and a public holiday and a day of leave are grey merged cells',
      caption: "The team's sheet, redrawn with sample entries.",
      width: 1600,
      height: 1244,
    },
  },
  problem: {
    text: 'The sheet breaks down in five places:',
    points: [
      'People forget, then backfill one or two weeks later from memory.',
      'Time arrives in every shape: "0.3", "7 min", "1 hour", "1.75".',
      'Recurring work, such as standups and UX flashcards, is retyped every day.',
      'Meetings already on Google Calendar are typed in by hand.',
      'Holidays live in merged cells, not as real days off.',
    ],
    closing: 'Leads and PMs rely on this sheet as proof of workload, so the data is weakest exactly where it matters.',
    quote: { text: 'A log that feels like a scoreboard gets gamed.' },
    reaction: {
      src: `${DIR}/reaction.png`,
      alt: 'Pixel art: a designer at a desk stares at a spreadsheet. Weeks one and two are filled in, week three is empty, and a tumbleweed rolls across it',
      caption: 'Fig. 1: The monthly sheet, in week three.',
      seconds: 2.4,
    },
  },
  rules: [
    { rule: 'Under a minute a day.', why: 'The system pre-fills; people confirm.' },
    { rule: 'Type it your way.', why: 'Time is free entry, and the field shows how it was read ("= 1h 30m") so a person can correct it.' },
    { rule: 'Familiar before clever.', why: 'People are moving from a spreadsheet, so the home screen is a spreadsheet.' },
    { rule: 'Light, never guilty.', why: 'Streaks and a daily puzzle make the habit pleasant. A missed day is never shamed, and weekends, holidays and leave never break a streak.' },
    { rule: 'Count the work, not the people.', why: 'Hours are never ranked. Leaderboards rank streaks and puzzles only.' },
  ],
  solutions: [
    {
      id: 'log-a-day',
      title: 'Log a day in a minute',
      aside: 'Spreadsheet muscle memory, kept.',
      decision:
        'The home screen, My Sheet, behaves like the spreadsheet it replaces: week tabs, day blocks, arrow-key movement, type to edit, and paste rows straight from Excel or Google Sheets. It saves per cell, and every day ends with one empty row ready to type into. Status colours match the old sheet, so nothing needs relearning.',
      tradeoff:
        'Free-entry time makes a bare "8" ambiguous. A bare number up to 12 is read as hours and anything above as minutes. The field shows its reading, and a day over 12 hours triggers a warning, not a block.',
      images: [
        {
          description: 'My Sheet, week view',
          src: `${DIR}/my-sheet.webp`,
          alt: 'My Sheet in the dark theme, week 3, 16 to 20 November: Monday has two logged rows, a Talent Forge standup and a design team sync, both completed, and every day from Monday to Friday ends with an empty row; week tabs run along the bottom',
          caption: 'My Sheet, week 3. Each day ends with an empty row. Demo data.',
          width: 1600,
          height: 1060,
        },
      ],
    },
    {
      id: 'pre-fill',
      title: 'Pre-fill the day',
      decision:
        'Suggestions appear as faded rows inside each day: calendar events, yesterday\'s work that is still in progress or awaiting feedback, recurring tasks and Figma activity. One click adds a row, and "Add all" adds the lot. A chip on each day shows how many are waiting.',
      tradeoff: 'Calendar and Figma are simulated in the prototype, so the sheet shows how the pre-fill would feel without touching anyone\'s real accounts.',
      images: [
        {
          description: 'a close crop of the suggestion rows on My Sheet',
          src: `${DIR}/suggestions.webp`,
          alt: 'Monday on My Sheet, dark theme, with two logged rows, then six faded suggestion rows, each with an add button: a client call from Calendar, two tasks continued from yesterday, a recurring UX Flashcards task and two tasks from Figma, above an empty row',
          caption: 'Faded rows are suggestions from the calendar, yesterday\'s work, recurring tasks and Figma (simulated).',
          width: 1600,
          height: 1000,
        },
      ],
    },
    {
      id: 'catch-up',
      title: 'Catch up and keep the habit',
      aside: 'Forgot last Tuesday? Everyone did.',
      decision:
        'Backfill lists each unlogged working day, oldest first, with the same sheet, the same suggestions and a progress bar. A cleared day collapses to a one-line summary, and clearing them all ends in a small celebration. A streak counts any day with at least one entry. A daily puzzle unlocks once you have logged today, and the team list shows finish times, never hours.',
      tradeoff:
        'A backfilled day restores the streak only within two working days. After that the day still counts as logged, but the streak stays broken, so the number stays honest.',
      images: [
        {
          description: 'Backfill, one day cleared',
          src: `${DIR}/backfill.webp`,
          alt: 'The Backfill page in the dark theme: 2 days to backfill, 1 of 3 cleared on the progress bar. Wednesday 28 October is collapsed to one line, 4 rows, 2h 55m, with a tick. Thursday 29 October is open below it with eight faded suggestion rows from the calendar, the day before, a recurring task and Figma, an Add all button and an empty row',
          caption: 'Backfill, one day cleared. Demo data.',
          width: 1600,
          height: 1060,
        },
        {
          description: 'the daily puzzle result',
          src: `${DIR}/puzzle.webp`,
          alt: 'Daily puzzle number 46, dark theme, a hex match, solved on the first try in 3 seconds, with the result card, its share string and a Copy result button, and the team list ordered by finish time',
          caption: 'The daily puzzle result, with a shareable string. Demo data.',
          width: 1600,
          height: 1060,
        },
      ],
    },
    {
      id: 'lead-proof',
      title: 'Proof for leads, without ranking people',
      decision:
        'The lead dashboard shows team hours, days logged, active projects and items awaiting feedback. Workload per person is drawn against an 8-hour-a-day capacity and sorted A to Z, and a consistency grid shows who has filled which day. Export produces a real .xlsx in the current sheet\'s layout.',
      tradeoff: 'It is a capacity view, not a leaderboard. It answers "is someone overloaded?", not "who worked most?".',
      images: [
        {
          description: 'the lead dashboard',
          src: `${DIR}/dashboard.webp`,
          alt: 'The lead dashboard in the dark theme, 9 to 13 November: team hours, working days logged, active projects and awaiting feedback tiles; workload per person against capacity, sorted A to Z; hours by project; a logging consistency grid by day; and the awaiting-feedback list',
          caption: 'Lead dashboard, one week. Demo data.',
          width: 1600,
          height: 1380,
        },
      ],
    },
    {
      id: 'import',
      title: 'Bring the old sheet along',
      aside: 'Your old sheet gets a retirement party.',
      decision:
        'Import reads the team\'s real sheet layout, with weeks side by side and people stacked, from an .xlsx, a .csv or pasted cells. A preview lets you fix dates, times, statuses and projects before anything is saved. The old sheet has no project column, so projects are guessed from the task text and highlighted when unsure.',
      tradeoff: 'Imported days count as logged for history but never restore a past streak.',
      images: [
        {
          description: 'the import preview',
          src: `${DIR}/import.webp`,
          alt: 'The Import your old sheet dialog in the dark theme, at step 3, Preview and fix: 38 rows over 3 weeks, rows grouped by day with the time as typed and how it was read, a status and a guessed project for each, and an Import 34 rows button',
          caption: 'Import preview, before anything is saved.',
          width: 1600,
          height: 1196,
        },
      ],
    },
  ],
  gallery: SCREENS.map(screen),
  impact: {
    items: [
      {
        headline: "Logging stops being a chore",
        why: "Pre-filled suggestions, free-entry time and a sheet-like home screen cut the typing, so a day should take under a minute.",
        measure: "Median time to log a day, and days backfilled more than two working days late.",
      },
      {
        headline: "Fewer gaps in the record",
        why: "Streaks, a daily puzzle and a no-shame backfill make the habit pleasant, and a missed day is recoverable on one screen.",
        measure: "Days logged per person per week, and the share of working days with at least one entry.",
      },
      {
        headline: "Less cleanup for leads",
        why: "Time is read the same way every time and the export keeps the old sheet's layout, so leads stop reformatting data before they use it.",
        measure: "Time a lead spends preparing the monthly workload report, and entries corrected after the fact.",
      },
      {
        headline: "A fairer view of workload",
        why: "The dashboard is a capacity view, never a ranking, so it answers \"is someone overloaded?\" without turning hours into a scoreboard.",
        measure: "Overloaded days flagged and acted on, and team feedback on whether the view feels fair.",
      },
    ],
  },
  system: {
    text: [
      'The look is a soft bento dashboard: white cards on a cool grey canvas, one violet accent, and a black pill for the active menu item. Status colours mirror the old sheet. Work screens stay calm and chart-free; charts live only on My Work, Projects, Team and Dashboard.',
      '3D appears only in moments: the streak flame, the puzzle tile, celebration and empty states, and the login. Never more than one per card, and about three on a screen.',
      "Colours, radii and shadows are defined once as CSS variables on top of HeroUI's theme. Light is the default, dark is supported, and the target is 4.5:1 text contrast in both.",
    ].join('\n\n'),
    image: {
      description: 'the tokens and components board',
      src: `${DIR}/system.webp`,
      alt: "Dayframe's colour tokens for the light theme and the dark theme side by side, chart colours, type scale in Inter, and radius and spacing values, beside components captured from the app: a bento tile, status chips, the active nav item, the Log button and the Slack reminder preview",
      caption: "Tokens and components, built from the app's real values.",
      width: 1600,
      height: 1786,
    },
  },
  build: {
    text: 'The product spec and the design rules live in two documents, and I built the prototype one phase at a time with Claude Code, reviewing each phase before starting the next. It is front end only: a mock data layer sits behind async services, integrations are simulated, and data persists in the browser. The types are the contract for the backend, so developers can replace the services with real APIs. Duration parsing, streaks and summaries have unit tests.',
  },
  outcome: {
    stats: [],
    text: "A working demo of the whole flow, from logging a task to the lead's export. The backend and real integrations come next.",
  },
  reflection: [
    "The demo proves the flow, not the habit. What it can't show yet is whether a real team keeps using it. The next step is a short trial with teammates: time how long a day takes to log, and check whether the reminder is still needed once suggestions do most of the work.",
    'The rule I would defend hardest is not ranking people by hours.',
  ],
  next: [],
  published: false,
}

export default dayframe
