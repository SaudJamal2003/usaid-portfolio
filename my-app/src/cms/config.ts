/**
 * The one switch for the CMS integration. See ./README.md.
 *
 * Off: the portfolio makes no request to the CMS and renders from the snapshot
 * bundled in src/content/snapshot. On: it behaves exactly as it did before the
 * integration was parked -- live content fetched behind the signature loader,
 * CMS-authored case studies and draft previews.
 *
 * A constant rather than an environment variable on purpose. Vite inlines env
 * vars at build time, so a variable missing on the host silently ships a build
 * with the CMS off; with a constant, what is committed is what is deployed.
 */
const ENABLED: boolean = false

/* VITE_CMS_URL overrides the address (http://localhost:3001 for local CMS
   work). Without it, production builds use the real CMS and dev stays offline,
   so a plain `npm run dev` never depends on a service being up. */
const CONFIGURED_URL: string =
  import.meta.env.VITE_CMS_URL ?? (import.meta.env.PROD ? 'https://cms.usaidux.space' : '')

/** Base URL of the CMS, or '' when the integration is off or unconfigured.
 *  Every CMS request in the portfolio is gated on this being non-empty. */
export const CMS_URL = ENABLED ? CONFIGURED_URL.replace(/\/$/, '') : ''
