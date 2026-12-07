# Talent Forge images

Made by `scripts/talent-forge-card.mjs` (except the two skies, from `scripts/card-skies.mjs`).

## For the future case study (not referenced by any page)

| File | What it is |
|---|---|
| `dashboard.webp` | Dashboard after progress: track progress, learning streak, documents, certificates. 1600 wide. |
| `profile.webp` | Profile page: photo, stats, the Subscription tab. 1600 wide. |
| `getting-started.webp` | Getting Started onboarding: four steps and what unlocks. 1600 wide. |

## The home card

| File | What it is |
|---|---|
| `cover*.webp`, `sketch*.webp` | The card's sky, pixel and ink. Shipped today. |
| `mockups*.webp`, `mockups-sketch*.webp` | The three screens composed on those skies. Waiting for approval. |

The screens show a person's photo, names and an email address. A production
build leaves out the three case study copies, the `mockups` files and this
README until `TF_MOCKUPS=1` (see `vite.config.ts`).
