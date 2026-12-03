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
  assets/               images, video and SVGs imported by components
public/content/media/   images the content files point to
scripts/                build, pre-render, image and OG-image scripts
```

## Content

Components read their text and images through `useContent()` in
`src/content/context.ts`, which returns the JSON in `src/content/snapshot/`
(`content.json` and `caseStudies.json`). Those two files are the source of
content: edit them directly. The site is fully static and depends on no
service at runtime. Each component also keeps a hardcoded last-resort value
beside it.

## Routes

| Path | Page |
|---|---|
| `/` | Home |
| `/about` | About |
| `/work/shukar-hai` | Shukar Hai (hand-built) |
| `/work/<slug>` | Any other case study, rendered from content blocks |

`vercel.json` rewrites every path to `index.html` so these work on a hard
refresh.
