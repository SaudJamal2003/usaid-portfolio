# CMS integration (currently switched off)

Everything in the portfolio that talks to the CMS lives in this folder. It is
parked, not deleted: the code is still type-checked and linted on every build,
so it cannot rot while it is off.

The CMS itself (the Next.js app in `/cms`, deployed at `cms.usaidux.space`) is a
separate application and is untouched by any of this. Only the portfolio's
connection to it is off.

## What "off" means

- The portfolio makes **no request** to the CMS, in the browser or at the edge.
- Content comes from the snapshot in `src/content/snapshot/`, with its images in
  `public/content/media/`. The snapshot is the CMS's published content at the
  moment it was last taken, so the site looks the same as it did live.
- CMS-authored case study pages (everything under `/work/` except the hand-built
  Shukar Hai page) render from the same snapshot.
- Draft previews (`/work/<slug>?preview=<token>`) do not work.
- Crawlers get the static meta tags in `index.html` for every page.

## Switching it back on

Three steps, from `my-app/`:

1. In `src/cms/config.ts`, set `ENABLED` to `true`.
2. Move the edge middleware back to the project root, where Vercel looks for it:

   ```bash
   git mv src/cms/edge/middleware.ts middleware.ts
   ```

3. Commit and deploy.

That restores the previous behaviour in full: live content fetched behind the
signature loader, CMS case studies, draft previews, and per-page OG tags for
crawlers. Nothing else in the portfolio needs to change.

For local work against a local CMS, also add `my-app/.env.local`:

```
VITE_CMS_URL=http://localhost:3001
```

Without `VITE_CMS_URL`, a production build uses `https://cms.usaidux.space` and
`npm run dev` stays offline. See `docs/running-locally.md` for running the CMS.

## Switching it off again

Reverse the steps: `ENABLED` back to `false`, and
`git mv middleware.ts src/cms/edge/middleware.ts`. Refresh the snapshot first
(below) so nothing published since is lost.

## Refreshing the snapshot

```bash
npm run content:snapshot
```

Fetches the CMS's published content and case studies, downloads their images
into `public/content/media/`, and rewrites the JSON to point at those local
copies. Set `CMS_URL` to snapshot a different CMS, for example
`CMS_URL=http://localhost:3001 npm run content:snapshot`.

## How it is wired

```
src/content/            the portfolio's content layer (not CMS-specific)
  types.ts              the content shape every source must supply
  context.ts            useContent(): live content if a provider has it, else the snapshot
  snapshot/             generated JSON

src/cms/                this folder
  config.ts             the switch, and the CMS address
  index.ts              the only file the rest of the portfolio imports from
  CmsContentProvider    fetches /api/v1/content and feeds useContent()
  useCmsCaseStudy       fetches one case study, or a draft preview
  edge/middleware.ts    parked Vercel middleware (OG tags for crawlers)
```

The portfolio touches this folder in exactly two places: `src/App.tsx` mounts
`CmsContentProvider`, and `src/pages/CaseStudy.tsx` calls `useCmsCaseStudy`.
Components read content through `useContent()` and never import from here.

`@vercel/functions` in `package.json` is used only by the parked middleware. It
stays installed so the file keeps type-checking and step 2 needs no install.
