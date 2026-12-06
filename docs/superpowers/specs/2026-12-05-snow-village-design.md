# Snow Village — Design (Build 2 of 2)

Status: locked via /grill-me, ready for final approval · Date: 2026-12-05 · Asset: `snow-village` (extends Build 1 commit `ee0a42d`)

## Goal

Add `SnowVillage` (`snow-village`), asset #26 in `anvil-ui`: a small, original
winter character living along the top edge of **any decorated element** (card,
prompt bar, button, image tile, or heading) who builds a cozy winter village
over the December season.

- **Calendar + live dual clock:** Calendar dates drive seasonal progress from
  **Dec 1** (bare arrival) to **Dec 25** (finished village). While the page is
  open, the character actively works on today's project over **20 minutes**
  (configurable).
- **Persistent daily progress:** Today's elapsed work time is saved in browser
  `localStorage` so reloading or returning later the same day picks up right
  where the character left off.
- **Outside the season:** Bare snow ridge before December (**Mar 1 – Nov 30**);
  finished village stays up through winter after Christmas (**Dec 26 – Feb 28/29**).
- **Showroom time machine:** Interactive date slider, day-progress scrubber,
  and 20-second preview speed so every day and build stage can be inspected
  without waiting 20 minutes.
- **Zero new dependencies:** 100% original clean-room inline SVG + CSS animation,
  working across Rust SSR, Dioxus 0.7, React/TSX, and the static Showroom.

## Non-goals

- No canvas, WebGL, Lottie, or JS `requestAnimationFrame` animation loops.
- No changes to `FrostSurface` defaults or existing Build 1 API.
- No audio, interactive mini-games, or server-side user accounts/databases.
- No cartoon mascots, googly eyes, or third-party artwork — strictly original,
  clean-room vector geometry.

## Architecture: Standalone Asset That Composes With `FrostSurface`

`snow-village` ships as its own modular block (`id: "snow-village"`,
`kind: "block"`, `category: "effects"`, `dependencies: []`) rather than bloating
`frost-surface`:

- `crates/anvil-ui/src/village.rs` (Rust SSR, `std` only)
- `adapters/dioxus/components/snow_village.rs` (Dioxus 0.7, `dioxus::prelude::*` only)
- `adapters/react/components/snow-village.tsx` (React/TSX, `react` only)
- Scoped `.av-village*` styles in `core/styles/anvil.css`

**Why standalone + composable:**
1. Apps that only want snowfall/aurora keep `frost-surface` small and fast.
2. `anvil add snow-village` installs cleanly with zero extra component dependencies.
3. Wrapping `<SnowVillage>` directly inside `<FrostSurface surface="bare">`
   pairs snowfall/aurora behind the village automatically via a small scoped CSS
   rule (`.av-frost > .av-frost__surface > .av-frost__content > .av-village`
   removes redundant top padding and hides the duplicate `.av-frost__cap` when
   supported via `:has()`, so snowflakes and northern lights drift directly
   behind the village ridge).

## Visual Direction & Craft

**Style:** Minimalist Nordic woodblock / paper-cut storybook diorama — crisp
geometric silhouettes, soft snow contours, and restrained warm ember highlights
rather than thick-outlined cartoons.

- **Original Character ("The Keeper"):** Small hooded alpine silhouette (~17 SVG
  units tall in a `480 × 68` diorama) with a slate-indigo winter coat, a single
  terracotta-crimson scarf tail that flutters softly, and a small silhouette
  prop matching today's task (snowball, snow block, firewood, ice auger/rod,
  lantern, or warm mug).
- **Winter Fox Companion (joins Dec 10):** A tiny paper-cut winter fox
  silhouette (warm rust coat `--av-village-fox` `#c86432` light / `#e07b48`
  dark with a pale snow-tipped curled tail) that arrives once the campfire
  is established and curls up warmly beside the embers (with a subtle slow
  tail/breath motion) through the rest of winter.
- **Theme-Adaptive Palette (Light & Dark across `forge`, `vellum`, `obsidian`):**
  All colors live in overridable `--av-village-*` CSS custom properties:
  - `--av-village-snow`: matches `--av-frost-snow` (`color-mix(in srgb, var(--av-text) 35%, white)` with `--av-text-muted` fallback) plus `--av-village-snow-shade` for gentle depth.
  - `--av-village-pine`: muted alpine evergreen (`#2f5d50` light / `#4a7c6d` dark).
  - `--av-village-wood`: warm cedar (`#7c5638` light / `#9c7150` dark).
  - `--av-village-cloak`: slate-indigo (`#2d3a4b` light / `#cbd5e1` dark).
  - `--av-village-scarf`: warm crimson accent (`#c2413b` light / `#e05a52` dark) so the character is immediately legible at a glance.
  - `--av-village-ember` / `--av-village-glow`: warm amber firelight and window halos (`#f59e0b` / `#fbbf24`), softly luminous in dark mode.
  - `--av-village-ice`: glacial ice pond tint (`#79acd6` light / `#93c5fd` dark).
- **Undistorted Panorama Across Any Element Width:**
  - The snow ground ridge (`.av-village__ground`) stretches full width
    (`preserveAspectRatio="none"`) along the top edge, matching `FrostSurface`.
  - The village diorama SVG (`.av-village__scene`, `viewBox="0 0 480 68"`) never
    stretches horizontally (`preserveAspectRatio="xMidYMax meet"`).
  - Using CSS container queries (`container-type: inline-size` on `.av-village__stage`):
    - **Wide (`>= 28rem`):** Full 7-zone panorama centered along the top edge.
    - **Medium (`16rem`–`28rem`) & Compact (`< 16rem`, e.g., buttons):** The
      diorama keeps a readable scale centered on the active project's horizontal
      position (`--av-village-focus-x`) with a soft horizontal edge mask so
      neither the character nor landmarks ever shrink to unreadable specks or
      slice awkwardly at container edges.
- **No Content Overlap Guarantee:** `.av-village__stage` occupies the reserved
  `padding-top: var(--av-village-height)` band strictly above `.av-village__surface`
  (`pointer-events: none`, `aria-hidden="true"`). Wrapped buttons, inputs,
  headings, and cards are never covered in either `card` or `bare` mode.

## 25-Day Seasonal Progression (Dec 1 – Dec 25)

Eight cohesive horizon zones arranged left-to-right across the `480`-unit stage,
divided into 25 distinct daily milestones so every day adds a visible step
without turning the horizon into clutter:

| Day | Zone (`actor_x`) | Project Label | Visible Addition | Character Action |
|---|---|---|---|---|
| **Pre** | — | Before December (Mar 1 – Nov 30) | Bare snow ridge only | none |
| **Dec 1** | Center (`240`) | First Footprints & Trail Marker | Stomped snow tracks & wooden stake | `walk` |
| **Dec 2** | Pine Grove (`46`) | Pine Grove — First Sapling | Small snow-dusted pine #1 | `build` |
| **Dec 3** | Pine Grove (`64`) | Pine Grove — Tall Spruce | Tall alpine spruce #2 | `build` |
| **Dec 4** | Pine Grove (`84`) | Pine Grove — Split-Rail Fence | Pine #3 & low cedar rail | `build` |
| **Dec 5** | Snowman (`124`) | Snowman — Rolling the Base | Large packed snow base sphere | `roll` |
| **Dec 6** | Snowman (`124`) | Snowman — Stacking Torso & Head | Mid & head snowballs stacked | `roll` |
| **Dec 7** | Snowman (`124`) | Snowman — Scarf, Twig Arms & Cap | Knit scarf, twig arms, charcoal dots, cap | `build` |
| **Dec 8** | Campfire (`190`) | Campfire — Stone Ring & Woodpile | River-stone ring & stacked cedar logs | `chop` |
| **Dec 9** | Campfire (`190`) | Campfire — First Warm Flame | Kindling & softly flickering amber fire | `build` |
| **Dec 10** | Campfire (`190`) | Campfire — Log Bench, Kettle & Winter Fox | Sitting log, steaming kettle & curious winter fox curling by the fire | `build` |
| **Dec 11** | Igloo (`260`) | Igloo — Packed Snow Foundation | Curved base course of snow blocks | `stack` |
| **Dec 12** | Igloo (`260`) | Igloo — Raising the Dome | Mid-course arched snow bricks | `stack` |
| **Dec 13** | Igloo (`260`) | Igloo — Capstone & Entry Tunnel | Completed snow dome & arched tunnel | `stack` |
| **Dec 14** | Igloo (`260`) | Igloo — Hearth Glow Inside | Warm amber light glowing from doorway | `lantern` |
| **Dec 15** | Ice Pond (`330`) | Ice Fishing — Clearing & Digging Hole | Glacial ice patch & dark carved fishing hole | `dig` |
| **Dec 16** | Ice Pond (`330`) | Ice Fishing — Stool, Bucket & Rod | Wooden stool, bucket & propped ice rod | `fish` |
| **Dec 17** | Ice Pond (`330`) | Ice Fishing — Bobber & Winter Catch | Gently bobbing line & small catch on ice | `fish` |
| **Dec 18** | Camp Path (`386`) | Toboggan Sled & Supply Pack | Cedar sled with tied winter bundle | `build` |
| **Dec 19** | Camp Path (`396`) | Village Lantern Posts | Two timber lantern posts with warm halos | `lantern` |
| **Dec 20** | Camp Path (`372`) | Stepping Stones & Signpost | Snow path markers & trail signpost | `build` |
| **Dec 21** | Shelter (`436`) | Timber Shelter — A-Frame Beams | Steep timber A-frame walls | `chop` |
| **Dec 22** | Shelter (`436`) | Timber Shelter — Snow Roof & Window | Snow-blanketed roof & warm windowpane | `build` |
| **Dec 23** | Shelter (`436`) | Timber Shelter — Chimney & Smoke | Stone chimney with curling hearth smoke | `build` |
| **Dec 24** | Village Tree (`158`) | Village Spruce — Warm Starlight | Tall central spruce with subtle warm lights | `lantern` |
| **Dec 25** | Village Tree (`158`) | Solstice Finale — Crown Star | Raising the star topper & full village glow | `lantern` |
| **Post** | Campfire (`206`) | Finished Winter Village (Dec 26 – Feb 28/29) | All 25 milestones complete; Keeper & winter fox resting by the fire | `rest` |

## Dual Clock, Live Build & Browser Persistence

### 1. Season Date Logic (`village_season_state`)
Shared deterministically across Rust SSR, Dioxus, React, and `showroom.js`:

- **Mar 1 – Nov 30:** `PreSeason` (`completed_days = 0`, `active_day = None`).
  Bare snow ground only.
- **Dec 1 – Dec 25:** `Building(day)` where `day` is `1..=25`. Days `1..day-1`
  render complete; day `day` builds over `workDuration` (default `1200` s = 20 min).
  When `elapsed >= workDuration` (or `workDuration == 0`), day `day` renders
  complete and the character switches to `rest`.
- **Dec 26 – Dec 31 and Jan 1 – Feb 29:** `WinterComplete` (`completed_days = 25`,
  `active_day = None`). All 25 layers render solid with gentle ambient life
  (campfire flicker, curling smoke, warm window/lantern glow, villager resting
  by the fire).
- Invalid or malformed `date` strings clamp/fall back safely to `PreSeason`
  (never panic or throw).

### 2. Pure-CSS 20-Minute Build Animation (Zero 60fps JS Loop)
Following the same CSS clock pattern proven in Build 1 (`FrostSurface`'s `grow` /
`elapsed`), today's active SVG group animates smoothly from `0%` to `100%` over
`--av-village-duration` (default `1200s`) starting at negative
`--av-village-delay` (`-<elapsed>s`) with `animation-fill-mode: both`:

- **0% – 25% (Starting):** Work spot & snow foundation appear while the Keeper
  makes gentle back-and-forth trips (`~14s` pure-CSS shuttle between a nearby
  supply spot and today's site, with soft bobbing stride, facing flip, and
  carried prop).
- **25% – 75% (Building):** Main structure reveals smoothly (`clip-path` /
  `transform` / `opacity`) while the Keeper continues short working trips and
  crafts at the site (`roll`, `stack`, `dig`, `chop`, `fish`, `build`,
  `lantern`).
- **75% – 99% (Finishing touches):** Fine details (scarf, kettle steam, warm
  glow, winter fox, ornaments) fade in.
- **100% (Done):** Today's project is solid; a synced one-shot CSS animation
  transitions the Keeper from working trips to a calm resting pose beside
  the campfire with the winter fox (or holding a warm lantern near the site
  before Day 9).

All animations strictly animate GPU-composited `transform`, `opacity`, and
`clip-path` only. Looping fire/glow/smoke motions use slow periods (2.5s–6s,
strictly compliant with WCAG 2.3.1 — zero rapid flashing).

### 3. Browser Persistence (`localStorage`)
- **Key:** `anvil:snow-village:v1:<storageKey>` (default `"default"`).
- **Payload:** `{ "date": "YYYY-MM-DD", "elapsed": <integer seconds> }`.
- **Lifecycle (React, Dioxus client, Showroom):**
  - Active only when `persist` is `true` and neither manual `date`, `elapsed`,
    nor `progress` overrides are supplied.
  - On mount, reads and strictly validates JSON (`date` matches local today
    `YYYY-MM-DD`, `elapsed` finite non-negative integer clamped to
    `0..=workDuration`). Different date or corrupt data resets to `0`.
  - Advances a lightweight 1-second bookkeeping interval **only while**
    `document.visibilityState === "visible"`, `!still`, not reduced-motion, and
    `elapsed < workDuration`; persists every 5 seconds and on `visibilitychange`
    / `pagehide`.
  - Pausing (`still`) or hiding the tab banks elapsed seconds so resuming keeps
    CSS `--av-village-delay` and `localStorage` aligned.
  - Unavailable or quota-blocked `localStorage` degrades silently in memory.
- **Rust SSR:** Uses `std::time::SystemTime` UTC civil date when `date` is
  omitted (zero external crates) and renders deterministic markup for any
  explicit `(date, elapsed, progress)`.
- **Dioxus 0.7:** Compiles cleanly with `dioxus::prelude::*` only (zero extra
  crates). Uses `dioxus::document::eval` inside `use_effect` for client-side
  `localStorage` sync when `persist` is enabled, with clean fallback to explicit
  `elapsed` / `progress` props.

## Public API (Identical Semantics Across React, Dioxus, Rust SSR)

| Prop (React / Dioxus & Rust) | Values | Default | Meaning |
|---|---|---|---|
| `children` / `content_html` | element / trusted HTML | required | Any wrapped element. |
| `surface` | `card` · `bare` | `card` | `card` = bordered panel; `bare` = transparent wrapper around any element. |
| `date` | ISO `"YYYY-MM-DD"` | today (local client / UTC SSR) | Pin a calendar date (overrides `localStorage`). |
| `workDuration` / `work_duration` | seconds (`u32`) | `1200` (20 min) | Duration of today's live build (`0` = show complete immediately). |
| `elapsed` | seconds (`u32`) | saved or `0` | Manual elapsed build seconds (overrides `localStorage`). |
| `progress` | `0.0..=1.0` | none | Pin today's build at an exact fraction (pauses build clock, keeps ambient life). |
| `still` | `bool` | `false` | Pause all motion and freeze build progress in place. |
| `persist` | `bool` | `true` | Save/resume today's elapsed seconds in `localStorage`. |
| `storageKey` / `storage_key` | string | `"default"` | Namespace suffix for `localStorage`. |

Rust builder mirrors this cleanly:
```rust
SnowVillage::new(content_html)
    .surface(VillageSurface::Bare)
    .date(12, 12)
    .work_duration(1200)
    .elapsed(420)
    .still(false)
    .render()
```

## Accessibility & Reduced Motion

- The entire `.av-village__stage` and `.av-village__ground` are
  `aria-hidden="true"` and `pointer-events: none` (never focusable, never
  intercept clicks, never alter content contrast).
- **`still` (`av-village--still`):** Pauses today's build clock right where it
  is (`animation-play-state: paused`) and pauses character/fire/smoke loops.
  Unpausing resumes cleanly.
- **`@media (prefers-reduced-motion: reduce)`:** Stops all animations
  (`animation: none !important`) and displays the village for that day standing
  still (all milestones through `day` shown solid, character still, no flicker).

## Determinism & Cross-Language Parity

`village_season_state`, `village_root_class`, and `village_root_style` share one
exact specification across Rust SSR, Dioxus, React, and `showroom.js`.

Golden test cases verified in Rust (`crates/anvil-ui/src/village.rs`) and
cross-checked in Node (`examples/react-starter/verify.mjs`):
1. `Nov 30` → `PreSeason` (bare ground, 0 built, no character).
2. `Dec 1`, `elapsed = 0` → `Building(1)` (First Footprints, stage 0, `0%`).
3. `Dec 7`, `elapsed = 600 / 1200` → `Building(7)` (Snowman finishing, `50%`, `actor_x = 124`, `action = build`).
4. `Dec 12`, `elapsed = 1200 / 1200` → `Building(12)` complete (`100%`, `action = rest`).
5. `Dec 25`, `elapsed = 0` → `Building(25)` (Solstice Finale, `0%`).
6. `Dec 26`, `Jan 15`, `Feb 28` → `WinterComplete` (all 25 built, `action = rest`).
7. `Mar 1` & invalid dates (`00/00`, `13/45`) → safe `PreSeason` fallback.

## Showroom "Time Machine" (`#village-block`)

A dedicated Snow Village section in `showroom/index.html` + `showroom/showroom.js`:
1. **Time Machine controls:**
   - **Mode toggle:** `Live Today` (real calendar + `localStorage` persistence) vs
     `Time Machine` (scrubbing never overwrites saved daily progress).
   - **Season date slider:** 27 stops (`Nov 30` → `Dec 1..25` → `Jan 15`) with a
     live readout (`"Dec 12 · Igloo — Raising the Dome"`).
   - **Day progress scrubber (`0%`–`100%`)** + **Build speed** (`20 min` / `20 sec
     preview`) + **Watch day build** replay button.
   - **Pause / Resume** (`still`), **Reset today's progress**, and **"Pair with
     Frost sky (snow + aurora)"** toggle.
2. **Multi-element gallery (matching Build 1):**
   - Full-width **Prompt card** (`surface="card"`, toggleable `FrostSurface` sky).
   - **Button**, **Image tile**, and **Page heading** (`surface="bare"`).

## Files Planned for Implementation (After Approval)

- **New:** `crates/anvil-ui/src/village.rs`, `adapters/dioxus/components/snow_village.rs`,
  `adapters/react/components/snow-village.tsx`, `examples/react-starter/src/anvil/snow-village.tsx`.
- **Updated:** `crates/anvil-ui/src/lib.rs`, `adapters/dioxus/components/mod.rs`,
  `adapters/react/index.ts`, `core/styles/anvil.css`, `core/registry.json`,
  `core/specs/components.json`, `crates/anvil-cli/src/registry.rs`,
  `crates/anvil-cli/src/main.rs`, `crates/anvil-cli/src/mcp.rs`,
  `examples/react-starter/src/App.tsx`, `examples/react-starter/src/anvil/anvil.css`,
  `examples/react-starter/verify.mjs`, `showroom/index.html`, `showroom/showroom.js`,
  `README.md`, `CHANGELOG.md`, `docs/mcp-setup.md`.
- **Catalog count:** 25 → 26 assets.

## Verification & Acceptance Plan

1. **TDD & Golden Parity:** Write failing Rust unit tests for `village_season_state`,
   civil date math, class/style generation, and HTML rendering first; verify they
   fail, then implement. Cross-check identical outputs in Node (`verify.mjs`).
2. **Full Repo Suite:** `python tools/generate_tokens.py --check`,
   `node --check showroom/showroom.js`, strict `tsc --noEmit` (starter + adapters),
   Vite `npm run build`, `node examples/react-starter/verify.mjs` (byte parity +
   `.av-*` CSS class parity), `cargo test --workspace`, `cargo run -p anvil-cli -- check`,
   `cargo test --manifest-path examples/dioxus-live-proof/Cargo.toml`, and CLI
   `anvil add snow-village` into temp React & Dioxus directories.
3. **Browser QA (Headless Chromium over CDP):**
   - Light & dark modes across `forge` / `vellum` / `obsidian`.
   - Geometry check: `.av-village__stage` never overlaps `.av-village__content`
     in `card` or `bare` mode (prompt, button, tile, heading).
   - Time Machine checks: `Nov 30` bare snow, `Dec 7` snowman, `Dec 12` igloo,
     `Dec 16` ice fishing, `Dec 25` / `Jan 15` finished village.
   - `localStorage` reload check: advance live progress, reload page, assert
     saved elapsed time resumes.
   - Pause (`still`) freezes in place; `prefers-reduced-motion: reduce` stops
     all animations and shows the day's village standing still.
   - 20-second preview check: visible build progress change over a few seconds.
   - Pairing check: `SnowVillage` inside `FrostSurface` aurora + snow has no
     double cap and zero horizontal overflow at `390px`.
4. **Independent Read-Only Review & Visual Preview:** Fresh adversarial review,
   fix material findings, keep showroom open on `127.0.0.1` for user review.
