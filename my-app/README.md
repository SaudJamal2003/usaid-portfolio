# Usaid Ahmed — portfolio

The public portfolio site: React 19, TypeScript, Vite and Tailwind CSS 4,
deployed on Vercel.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check, then build to dist/
npm run lint
```

## Structure

```
src/
  main.tsx, App.tsx     entry point and route switch
  router.ts             small path router (no dependency)
  index.css             Tailwind theme tokens, keyframes and custom utilities
  pages/                one file per route: Home, About, ShukarHai, CaseStudy
  components/
    layout/             site chrome: header, footer, signature loader
    shared/             sections used on more than one page (Journey, ConnectCta)
    home/               home page sections
    about/              about page sections
    shukarHai/          the hand-built Shukar Hai case study
    caseStudy/          the template that renders block-authored case studies
  content/              where components get their content (see below)
  cms/                  the CMS integration, currently switched off
  assets/               images, video and SVGs imported by components
public/content/media/   images belonging to the content snapshot (generated)
scripts/                snapshot-content.mjs
```

## Content

Components read their text and images through `useContent()` in
`src/content/context.ts`. Today that returns the snapshot bundled in
`src/content/snapshot/`, so the site is fully static and depends on no service
at runtime. Each component also keeps a hardcoded last-resort value beside it.

The site was previously driven live by the CMS in `/cms`. That connection is
parked rather than removed. `src/cms/README.md` explains what is off, how to
switch it back on (three steps), and how to refresh the snapshot.

## Routes

| Path | Page |
|---|---|
| `/` | Home |
| `/about` | About |
| `/work/shukar-hai` | Shukar Hai (hand-built) |
| `/work/<slug>` | Any other case study, rendered from content blocks |

`vercel.json` rewrites every path to `index.html` so these work on a hard
refresh.
