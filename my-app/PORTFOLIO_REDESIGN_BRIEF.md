# usaidux.space: Phase 2 redesign brief

Read this whole file before writing any code. It is the source of truth for the redesign. If something here conflicts with your habits or defaults, this file wins. If it conflicts with something Usaid says in chat, Usaid wins.

---

## 0. How to work

- **Work in phases (section 9).** Finish one phase, show screenshots, and wait for approval before starting the next. Never build everything in one go.
- **Branch first.** Commit any open work, then create `redesign-phase-2`. Never delete a route or component tree without a file-level plan that Usaid approved.
- **Use the design skills if they are installed here:**
  - `hallmark`: its Floor rules and the `sloplint` check
  - `unslop`: the audit, the nine passes and the checklist
  - `ui-ux-pro-max`: UX, accessibility and motion lookups
  - `frontend-design`

  If a skill is missing, the rules in this file are the floor. Don't stop to install anything without asking.
- **Look before you judge.** Run the dev server and screenshot every change at 1440×900 and 390×844 with Playwright. Judge the screenshots, not only the code.
- **Never invent facts.** No made-up metrics, testimonials, logos, client names, dates or job bullets. Where real content is missing, leave a clearly marked `TODO(usaid): …` slot in the content file and list it in your report.
- **Keep the existing brand.** Accent `#ff8e63`, Helvetica Now Display for display and Figtree for body. Keep the black-and-white portrait with handwritten notes. Keep the curved WebGL work carousel already built. Reuse the project's existing tokens and component names.

---

## 1. The goal in one paragraph

Usaid is a product designer in Karachi (ByteCorp) applying for senior product design roles. The site must read as **senior and crafted, never AI-generated**. The model for the *experience* is Shivam Kumar's portfolio (https://shivam-design.vercel.app/): a living illustrated scene at the top, a sky that follows the time of day, a day/night switch, weather and seasons, 15 hidden easter eggs with a tracker, a floating bottom dock, and a footer made of objects. **Take those mechanics, never his art, assets, copy or code.** Usaid's version is set on a Karachi rooftop at dusk, drawn in his marker style, with the work one scroll away.

Other references, for restraint and proof (study them, copy nothing):

- https://www.saatvik.space/ : audience tabs (For everyone / Recruiters / Founders), "Worked with" strip, outcome-first work captions
- https://toobajatoi.com/ : a hero you can read in 5 seconds, real experience lines with real results
- https://ishitaaabhore.framer.website/ : specific positioning headline, case-study index with a spec sidebar
- https://sudarveldesignportfolio.framer.website/ : outcome-style card titles, NDA cards that say "email me for details"
- https://www.rishiashar.com/ : testimonials with name and role

---

## 2. Quality floor (non-negotiable, from Hallmark + Unslop)

1. Every colour and font comes from a token at `:root` (or the theme block). No literal hex or `font-family` in components.
2. Never `transition: all`. Never animate `width`, `height`, `top`, `left` or margins. Animate only `transform` and `opacity` (and colour for hovers).
3. Every animation has a `prefers-reduced-motion: reduce` fallback, and all content is visible with scripting off.
4. `overflow-x: clip` on `html` and `body`. Never `100vw` for widths.
5. Every interactive element has a visible `:focus-visible` style, and every scene hotspot is reachable by keyboard with a clear `aria-label`.
6. No eyebrow labels and no tracked uppercase labels ("CASE STUDY" style). Labels are the body face, a step smaller, sentence case.
7. No emoji as icons or decoration in the UI. This includes the current "Click me 👆🏻" and "Coming soon 👀" cursor labels: keep the words and drop the emoji. Use one line-icon set at one size and stroke.
8. No purple-to-blue gradients, no gradient text, no glows, no coloured shadows, no blobs or orbs, no glassmorphism, no card inside a card, no `animate-pulse` on things that aren't live.
9. No middle-dot-joined meta strings, no arrows glued to link text, no exclamation marks in UI copy, no hype words.
10. Spacing on a 4px grid. Same thing, same size. One primary button style, one container width (capped and centred; at 1920 the gutters grow, not the content).
11. Type: body 16px or more. Weights 400 to 600. Hierarchy from size and colour, not weight. Tabular figures for numbers. No italic emphasis inside a roman heading.
12. The hero's headline, intro sentence and primary action are visible at 1280×800 without scrolling.
13. Performance: main content painted in under 2.5 s on a mid-range phone, CLS under 0.1, images in WebP or AVIF, the scene's heavy layers loaded after first paint, animation paused when off-screen.
14. Template check before every handover: if you swapped in another designer's name, would the page still fit? If yes, push harder on the scene, the copy and the signature details.

If `hallmark`'s `scripts/sloplint.mjs` is available, run it with `--render` against the dev server URL at the end of every phase and fix every FAIL.

---

## 3. Fix first: what's wrong on the live site today

1. **Experience section.** All four roles (ByteCorp, Codefied, Techtree.io, Improdata) repeat the same ByteCorp bullets about QuickPass. Codefied and Techtree.io also show the same dates. Keep the ByteCorp bullets on ByteCorp only. Replace the others with `TODO(usaid)` slots. Do not write bullets for them.
2. **Work cards.** All four show the placeholder "Voice that finally works is here…". Deploy the carousel with the real descriptions already written. Karo Car stays `TODO(usaid)` if it has no real line.
3. **Stats bento.** Remove "100+ Clients", "90% Return On Investment", "$2.5K+ Revenue Generated", "Earn Back On Your Investment Within 30 Days" and "4.8/5" from the homepage. Freelance numbers may come back only inside the Clients audience tab, and only if Usaid confirms them.
4. **"The Mentors Behind My Growth".** Move it off the homepage to the About page, unchanged.

---

## 4. Direction

- **Product:** Usaid's portfolio, for hiring managers and recruiters first and freelance clients second.
- **Character:** warm, exact, a little mischievous.
- **World:** a Karachi rooftop at dusk. Water tanks, satellite dishes, washing lines, kites, crows on a wire, a cup of chai, the Arabian Sea and the Clifton skyline in the distance.
- **Moments (where colour and richness live):** the sky scene, and the work carousel covers. Everything else is quiet: tinted warm neutrals plus the orange accent.
- **Signature detail:** Usaid's handwritten marker notes ("problem!", "solution!"). Use the same hand for scene labels and egg reveals. Nowhere else.

---

## 5. Theme system

### 5.1 Time of day

- The sky follows the **visitor's local time** by default: dawn, day, golden hour, dusk, night.
- Drive everything from one number, `t` between 0 and 24. It sets the sky colours, sun or moon position, light on the rooftops, and window lights at night.
- Interpolate between 5 to 6 keyframed palettes. Keep the palettes as tokens.
- Dragging the sun or moon sets `t` manually. A reset control in the dock returns to live time.

### 5.2 Day and night

- The whole site has a light theme and a dark theme. The dock switch overrides the time-of-day theme.
- Both themes are token sets. Components never branch on theme; they read tokens.
- Night is a deep ink blue-black (not pure black). Day is Usaid's current warm off-white.

### 5.3 Weather

- **Day options:** Clear, Monsoon (rain), Heatwave (a gentle heat shimmer on the skyline only), Winter fog.
- **Night options:** Starry, Storm, Chaand raat (crescent moon, fairy lights on every rooftop, a handwritten "Eid Mubarak").
- Particles (rain and similar) go on one `<canvas>` layer behind the rooftops, capped at a sensible count, and paused when off-screen or hidden.
- With reduced motion, show a still frame of the weather with no particles moving.

### 5.4 Saved state

- Theme override, weather and found eggs persist in `localStorage`.
- Wrap all storage access in `try/catch`, and fall back to defaults if storage is unavailable.

---

## 6. Homepage structure (top to bottom)

1. **Scene band.** Full-bleed, about 45% of the first viewport. See section 7.
2. **Hero:**
   - **Layout:** two columns on desktop. Stacked on mobile, portrait first at about 60% width.
   - **Audience tabs** above the headline: For everyone / Recruiters / Clients.
     - Recruiters: title, years, domains, a resume button, an "open to senior product design roles" line, and the top 3 case studies first.
     - Clients: freelance proof (only confirmed numbers) and a "Start a project" button.
     - Tabs are real `role="tablist"` controls, and they swap content without a layout jump.
   - **Headline (default):** "Design is my favorite thing to [Untangle / Simplify / Ship]". The bracketed word rotates. The handwritten note by the portrait changes with it: "messy flows!", "less clicks!", "live!".
   - **Intro (one sentence, real facts only):** "I'm a product designer at ByteCorp in Karachi. I led QuickPass, now used in 500+ societies with 28,000+ downloads."
   - **Actions:** "See my work" (primary) and "Resume" (secondary).
   - **"Worked with" strip:** ByteCorp, Codefied, Techtree.io, Improdata as text or logos. No other names without Usaid's OK.
3. **Proof strip.** Replaces the stats bento. Show only 28,000+ QuickPass downloads and 500+ societies live. Add `TODO(usaid)` slots for "products shipped" and "years designing". Large figures, small labels, no icons, no sparklines.
4. **Work carousel.** The existing curved carousel. Captions are outcome-first sentences.
   - NDA projects get a card with the cover blurred and "Under NDA, email me for details".
   - Keep the cursor label, without emoji.
5. **Experience.** A clean list per role, with real dates. Bullets only where real (see section 3).
6. **Testimonials.** 2 to 3 slots with name, role and company. Leave as `TODO(usaid)` until he sends quotes, and render nothing visible while empty. Never placeholder quotes.
7. **Footer, "the chai table".** A "let's talk" heading and a table of objects, each one a contact route:

   | Object | Route |
   | --- | --- |
   | Notebook | About |
   | CV in a plastic file folder | Download resume |
   | Envelope with a Pakistan Post stamp | Email |
   | Visiting card | Phone / WhatsApp |
   | LinkedIn stamp | LinkedIn profile |
   | ByteCorp ID card on a lanyard | Experience |
   | Cup of chai | Easter egg 6 |

   Below the table: "Last updated <date>" and Karachi local time.

**Bottom dock** (floating, on every page). It replaces most of the top nav.

- **Left:** avatar (home) and a WhatsApp/call button.
- **Middle:** work filters with real counts: Case studies, Client work, Motion, Play.
- **Right:** weather, the day/night switch, a sound toggle (hidden in v1), and a Karachi clock with a live status by hour. For example:
  - "8:22 pm in Karachi, probably designing"
  - "2:10 am, asleep, reply by morning"
  - "5:00 pm, chai break"
- **Egg tracker:** top-right of the page. Shows a "0/15" counter. Opens a panel listing the 15 eggs, blurred until found, plus a "Show me a hint" control.
- **Mobile:** the dock condenses to avatar, filters (menu) and theme.

Case study pages get the dock and at most a thin strip of sky. The full scene is home-only.

---

## 7. The scene

### 7.1 Art approach for v1

Usaid will replace the art later with his own Figma layers. Build v1 so it already looks finished: **layered silhouettes**, not detailed illustration.

- **Back to front:** sky, sun or moon, distant sea, Clifton skyline, far rooftops, near rooftops, props.
- **Fill:** each layer is a flat fill from the current time-of-day palette, getting darker toward the front. Depth comes from layering and atmospheric tint, like a matte painting. No outlines and no gradients on objects.
- **Props:** drawn as simple silhouettes. The "alive" details (kite string, chai steam, the "Bo kata!" note, scene labels) are drawn in Usaid's marker-stroke style as SVG paths.
- **Files:** each layer is its own SVG in `src/scene/layers/` with a stable id, so Usaid can drop in his Figma export with the same name and viewBox.
- **Must not look like:** clip-art, cartoon or emoji style. When in doubt, simpler.

### 7.2 Layout

The scene is about 45% of the viewport tall and full-bleed. Hotspot positions are a percentage of the scene width, so they hold at every size:

| Hotspot | Position |
| --- | --- |
| Stars | Upper-left sky |
| Kite | Centre sky, string down to the middle rooftop |
| Sun / moon | Right of centre |
| Egg tracker | Top-right corner of the page |
| Sea + Clifton skyline | Right, behind the rooftops |
| Crows on a wire | Left, above the first rooftop |
| Water tank + cricket bat | Left rooftop |
| Stair door with light switch | Left rooftop, right side |
| Satellite dish + small TV | Middle rooftop |
| Chai cup | Middle rooftop ledge |
| Washing line | Right rooftop |
| Rickshaw | Street, bottom right |

---

## 8. The 15 easter eggs

Each egg:

- is reachable by mouse, touch and keyboard
- has an `aria-label`
- marks itself found in the tracker with a small handwritten "found!" reveal
- never blocks content
- respects reduced motion by changing state without animating

| # | Egg | Trigger | Result |
| --- | --- | --- | --- |
| 1 | Drag the sun or moon | Drag across the sky | Time of day changes; the dock clock shows the chosen time with a reset |
| 2 | Day / night | Dock switch | Whole site swaps theme |
| 3 | Weather | Dock weather menu | Clear, Monsoon, Heatwave, Winter fog; at night Starry, Storm |
| 4 | Chaand raat | Night weather option | Crescent moon, fairy lights on all rooftops, handwritten "Eid Mubarak" |
| 5 | Fly a kite | Drag the kite string | A rival kite drifts in. Crossing strings cuts one, with a handwritten "Bo kata!" |
| 6 | Pour chai | Click the cup | Steam rises; a small counter reads "cups of chai behind this portfolio" (a fixed, honest number Usaid sets) |
| 7 | Scatter the crows | Click the crows | They fly off and return after about 20 s |
| 8 | Load shedding | Flip the stair-door switch | Site dims to near-black for 2 s, a soft UPS beep (only if sound is on), then a toast: "UPS on. Back to work." |
| 9 | Rooftop cricket | Click the bat | Ball arcs off-screen for a six; a small scoreboard shows "150/0" and links to the CricPR case study |
| 10 | Tune the dish | Drag or rotate the dish | The rooftop TV flicks through 3 to 4 stills or short loops of Usaid's motion work; click opens Play |
| 11 | Rickshaw | Click the rickshaw | It drives across the street; the back reads "Hire Usaid" in truck-art lettering; click again opens the resume |
| 12 | Rewrite my note | Click the note by the portrait | Cycles "problem!", "solution!", "shipped!" |
| 13 | Inspect mode | Press `I`, or the ruler icon in the dock | Overlay of the real grid, column lines, spacing values on hover, and the type scale; press `I` or Esc to exit |
| 14 | Critique mode | Press `C` | A marker cursor; draw scribbles anywhere on a full-page canvas; "Clear" and Esc to exit; nothing saved |
| 15 | Read the stars | Hover or focus the stars at night | They connect into a constellation of a UX law (start with Hick's law) with one handwritten line; `TODO(usaid)` for the line itself |

**Bonus (not counted):** a short `console.log` note for developers with Usaid's email.

**Mobile:** eggs 13 and 14 are desktop-only. The tracker counts 13 on touch devices.

---

## 9. Phases (stop after each one)

### Phase 0: Audit and plan (no code changes)

1. Read the project: stack, routes, components, tokens and content files.
2. Run the `unslop` audit on the current homepage, one line per sign with file and line.
3. If `ui-ux-pro-max` is available, run its design-system search for "designer portfolio, playful illustrated, senior" and use the output only where it fits section 4.
4. Reply with:
   - the file-level plan for Phases 1 to 6: files to touch, new folders, libraries to add (keep it lean, and justify each one)
   - the `TODO(usaid)` list
   - a token plan for day, night and time-of-day palettes
5. Wait for approval.

### Phase 1: Content fixes and tokens

- Do everything in section 3.
- Add the full token set: light, dark and time-of-day palettes, spacing, radius, motion durations and easing.
- Screenshots, then wait.

### Phase 2: Hero and proof

- Audience tabs, headline with the rotating word and linked note, intro, actions, "Worked with" strip, proof strip.
- Check the 1280×800 fold rule.
- Screenshots, then wait.

### Phase 3: Scene and theme engine

- Layered silhouette scene, time-of-day engine, day/night switch, weather layer, the dock with the Karachi clock and status.
- Eggs 1 to 4.
- Screenshots at 4 times of day and in each weather, then wait.

### Phase 4: Easter egg system and eggs 5 to 12

- The tracker, saved progress, hint control, found reveal, and eggs 5 to 12.
- A short screen recording or GIF of each egg, then wait.

### Phase 5: Eggs 13 to 15, footer, experience and testimonials

- Inspect mode, critique mode, stars.
- The chai-table footer.
- Experience list and the testimonial slots.
- Screenshots, then wait.

### Phase 6: Quality sweep

1. `sloplint --render` and the `unslop` checklist.
2. Keyboard-only walkthrough of every egg.
3. Screen-reader labels.
4. Reduced motion on and off.
5. Lighthouse on a production build: performance ≥ 90, accessibility ≥ 95, CLS < 0.1.
6. Mobile at 390 px.
7. The template check.

Report every remaining issue honestly.

---

## 10. Definition of done

- A recruiter who ignores every egg still understands who Usaid is, sees real proof and reaches a case study in one scroll.
- A curious visitor finds at least 3 eggs without hints, and each one feels made for this site.
- Nothing on the page could be lifted onto someone else's portfolio unchanged.
- No invented facts anywhere. Every gap is a visible `TODO(usaid)` in the content file, not on the live page.
