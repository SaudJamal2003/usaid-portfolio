import type { CaseStudyPage } from './types'

/* Dayframe: confirmed text only. Everything left empty stays off the
   public page until Usaid supplies it (the draft view, ?draft=1 in
   development, lists it). The image descriptions are only labels for the
   draft view's placeholders; the sizes are placeholders too, to replace
   with each file's real width and height. */

const SIZE = { width: 1600, height: 1000 }

const dayframe: CaseStudyPage = {
  slug: 'dayframe',
  name: 'Dayframe',
  title: 'Dayframe: replacing the workload sheet my design team kept forgetting',
  summary: "A daily work log for ByteCorp's design team, designed and built as a working prototype.",
  tags: ['Product build'],
  cover: { description: 'the Dayframe dashboard', ...SIZE },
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
    { id: 'log', title: 'Log a task', decision: 'Pick a project, add the task, time and status.', images: [{ description: 'logging a task', ...SIZE }] },
    { id: 'reminders', title: 'Reminders and streaks', images: [{ description: 'a reminder and the logging streak', ...SIZE }] },
    {
      id: 'summaries',
      title: 'Summaries and project analytics',
      decision: 'Weekly and monthly views, and per-project analytics, in a soft bento dashboard.',
      images: [{ description: 'the weekly and monthly summaries and project analytics', ...SIZE }],
    },
    {
      id: 'integrations',
      title: 'Slack and Google Calendar',
      decision: 'Standups and meetings fill in automatically so people confirm instead of type.',
      images: [{ description: 'a standup and meetings filled from Slack and Google Calendar', ...SIZE }],
    },
  ],
  system: {
    text: 'Built on HeroUI components, icons and fonts, with a soft bento layout and a sparing 3D touch used only where it adds meaning.',
    image: { description: 'the tokens and components board', ...SIZE },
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
