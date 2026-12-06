import type { CaseStudyPage } from './types'

/* Dayframe: confirmed text only. Everything left empty stays off the
   public page until Usaid supplies it (the draft view, ?draft=1 in
   development, lists it). The image descriptions are only labels for the
   draft view's placeholders.

   The images are composed from captures of the real Dayframe prototype
   (its own demo data). Teammates' names and two client project names in
   that data are shown as neutral labels ("Designer A", "Client A"). The
   old shared sheet is not in the Dayframe project, so "before" has no
   image yet. */

const SIZE = { width: 1600, height: 1000 }
const DIR = '/work/dayframe'

const dayframe: CaseStudyPage = {
  slug: 'dayframe',
  name: 'Dayframe',
  title: 'Dayframe: replacing the workload sheet my design team kept forgetting',
  summary: "A daily work log for ByteCorp's design team, designed and built as a working prototype.",
  tags: ['Product build'],
  cover: {
    description: 'the Dayframe dashboard',
    src: `${DIR}/cover.webp`,
    alt: "Dayframe's My Work week view, with total hours, days logged and hours per day, and the November streak calendar in front of it",
    width: 1600,
    height: 1000,
  },
  facts: {
    role: 'Designer and prototype builder',
    timeline: 'Started November 2026',
    tools: 'React, Tailwind, HeroUI, Claude Code',
  },
  inAMinute: {
    problem: 'Our design team logs daily work in a monthly shared sheet that leads and PMs review. People forget to fill it, then backfill it weeks later from memory.',
    designed:
      'A portal where you pick a project, log the task, time and status in a few seconds, and get reminders, weekly and monthly summaries, and per-project analytics. It fills standups and meetings from Slack and Google Calendar.',
    owned: [],
  },
  before: { image: { description: 'the monthly shared workload sheet', ...SIZE } },
  problem: {
    text: 'The sheet fails for a simple reason: logging is a chore at the end of the day, so it slips, and slipped entries get reconstructed later. That makes the data weakest exactly when leads and PMs rely on it.',
  },
  rules: [
    { rule: 'Logging must take seconds.', why: 'Time is free entry, so nobody has to fit a format.' },
    { rule: "Remind, don't nag.", why: 'Prompts arrive where people already work: Slack and Google Calendar.' },
    { rule: "Everyone can see everyone's log.", why: 'It matches how the sheet already works, so there is no new privacy rule to learn.' },
    { rule: 'It should be pleasant enough to return to.', why: 'Streaks and a daily puzzle make the habit light.' },
  ],
  solutions: [
    {
      id: 'log',
      title: 'Log a task',
      decision: 'Pick a project, add the task, time and status.',
      images: [
        {
          description: 'logging a task',
          src: `${DIR}/log.webp`,
          alt: 'The Log time dialog filled in with project Talent Forge, a task, a duration of 1h 30m and the status In Progress, with the project list open beside it',
          caption: 'Log a task, with project, time and status',
          width: 1600,
          height: 1120,
        },
      ],
    },
    {
      id: 'reminders',
      title: 'Reminders and streaks',
      images: [
        {
          description: 'a reminder and the logging streak',
          src: `${DIR}/reminders.webp`,
          alt: 'Reminder settings for a daily 6:30 PM nudge by Slack DM with a preview of the message, beside the November calendar showing a 7-day streak',
          caption: 'The daily reminder and its Slack DM preview, with the streak calendar',
          width: 1600,
          height: 1120,
        },
      ],
    },
    {
      id: 'summaries',
      title: 'Summaries and project analytics',
      decision: 'Weekly and monthly views, and per-project analytics, in a soft bento dashboard.',
      images: [
        {
          description: 'the weekly and monthly summaries and project analytics',
          src: `${DIR}/summaries.webp`,
          alt: 'My Work for November 2026 with total hours, days logged, hours per day and hours by project, beside the written monthly summary with Copy summary and Export month buttons',
          caption: 'The month view and its written summary',
          width: 1600,
          height: 1120,
        },
      ],
    },
    {
      id: 'integrations',
      title: 'Slack and Google Calendar',
      decision: 'Standups and meetings fill in automatically so people confirm instead of type.',
      images: [
        {
          description: 'a standup and meetings filled from Slack and Google Calendar',
          src: `${DIR}/integrations.webp`,
          alt: "My Sheet for Monday 16 November with eight suggested rows, from Calendar, yesterday's work, a recurring task and Figma, each ready to add or dismiss",
          caption: "Calendar meetings, yesterday's work, recurring tasks and Figma files arrive as suggestions",
          width: 1600,
          height: 1200,
        },
      ],
    },
  ],
  system: {
    text: 'Built on HeroUI components, icons and fonts, with a soft bento layout and a sparing 3D touch used only where it adds meaning.',
    image: {
      description: 'the tokens and components board',
      src: `${DIR}/system.webp`,
      alt: "Dayframe's colour, type, radius and spacing tokens, beside components captured from the app: a bento tile, status chips, the active nav item, the Log button and the reminder preview",
      caption: 'Tokens and components from the app',
      width: 1600,
      height: 1398,
    },
  },
  build: {
    text: 'I designed the screens, then built the working UI phase by phase from a written plan with Claude Code, so the pitch could show a real flow, not static frames. Developers build the backend after the pitch.',
  },
  outcome: { stats: [] },
  reflection: [],
  next: [],
  published: false,
}

export default dayframe
