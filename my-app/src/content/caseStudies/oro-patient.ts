import type { CaseStudyPage } from './types'

/* Oro patient: an empty scaffold. Only confirmed content goes in; the draft
   view (?draft=1 in development) lists what is missing. Unpublished: out of a
   production build (vite.config.ts, UNPUBLISHED). */

const oroPatient: CaseStudyPage = {
  slug: 'oro-patient',
  name: 'Oro patient',
  title: 'Oro patient',
  category: 'mobile-app',
  summary: '',
  tags: [],
  cover: { description: 'Cover', width: 1600, height: 1000 },
  facts: { role: '', team: '', timeline: '', tools: '', status: '' },
  inAMinute: { problem: '', designed: '', owned: [], outcome: '' },
  before: { text: '', image: { description: 'Before', width: 1600, height: 1000 } },
  problem: { text: '', points: [], closing: '' },
  rules: [],
  solutions: [],
  system: { text: '', image: { description: 'The system', width: 1600, height: 1000 } },
  build: { text: '' },
  outcome: { stats: [], text: '' },
  reflection: [],
  next: [],
  published: false,
}

export default oroPatient
