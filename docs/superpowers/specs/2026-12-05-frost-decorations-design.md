# Frost Decorations — Design (Build 1 of 2)

Status: approved and implemented (see Implementation notes) · Date: 2026-12-05 · Asset: `frost-surface` (extends commit `3879ada`)

Build 2 (Snow Village scene) gets its own spec later. Nothing here depends on it,
except that the snow-growth clock is designed so the village can reuse it.

> [!NOTE]
> The decoration list and techniques below are the original draft. See **Revision 2**
> and **Revision 3** at the end for the current set and layouts (icicles, sparkle,
> candy-cane, aurora).

## Goal

Turn `FrostSurface` from a prompt-bar effect into a winter decoration that can wrap
**any element**, with snow that **builds up over time** and **nine combinable
variants**. Existing usage (`<FrostSurface>` with no new props) must look and behave
exactly as it does today.

## Non-goals

- No characters, scenes, or calendar logic (that is Build 2).
- No saving progress in the browser. Apps that want to resume pass `elapsed` (below).
- No new dependencies. No canvas, no JS animation loop: CSS + inline SVG only.

## Public API (same names in React, Dioxus, Rust SSR)

| Setting | Values | Default | Meaning |
|---|---|---|---|
| `flakes` | 0–80 | depends on `weather` | Number of flakes. Snow 28, blizzard 70, flurry 12, none 0. |
| `seed` | integer | 1 | Same seed → same layout on server and client. |
| `still` | bool | false | Freeze all motion (flakes, twinkle, aurora, growth shown complete). |
| `weather` | `snow` · `blizzard` · `flurry` · `none` | `snow` | Pick one. Blizzard: fast, dense, strong sideways wind. Flurry: few, big, slow flakes. |
| `decor` | list of: `lights` · `icicles` · `sparkle` · `candy-cane` · `garland` · `aurora` · `frosted-glass` | empty | Combine freely. |
| `surface` | `card` · `bare` | `card` | `card` = today's bordered panel. `bare` = no background/border/shadow, so it decorates whatever you put inside (button, image, header). |
| `grow` | seconds, 0 = off | 0 | Snow line starts as a thin dusting and thickens over this long. Icicles and frosted glass grow on the same clock. Showroom demo uses 1200 (20 min). |
| `elapsed` | seconds | 0 | How much growth already happened (lets an app resume after reload). |

Rust builder mirrors this: `.weather(Weather::Blizzard)`, `.decor(&[Decor::Lights, Decor::Icicles])`,
`.surface(Surface::Bare)`, `.grow(1200)`, `.elapsed(300)`.

Shape-wise, CSS custom properties stay the styling hook: `--av-frost-radius`,
`--av-frost-sky-height`, `--av-frost-light-1/2/3` (bulb colours), so apps can retheme
without new props.

## How each variant works

| Variant | Technique |
|---|---|
| Growing snow line | Cap SVG scales from 35% to 100% height (`transform-origin: bottom`) via a one-shot CSS animation of length `grow`, `animation-delay: -elapsed`. |
| Blizzard / flurry | Modifier class sets `--av-frost-speed` and `--av-frost-wind` multipliers (and a size multiplier for flurry) used inside the existing fall keyframes. |
| Festive lights | Inline SVG wire along the cap with 12 bulbs at fixed positions, cycling red / green / gold; staggered opacity twinkle. |
| Icicles | 14 icicles hanging from the bottom edge; lengths and positions from the seeded generator; grow with the snow clock. |
| Gold sparkle | Every 4th flake becomes a small gold four-point star with a twinkle. |
| Candy cane | Thin red-and-white diagonal stripe band just under the snow cap. |
| Pine garland | Inline SVG evergreen swag along the top edge with small round ornaments. |
| Northern lights | Soft green/purple gradient layer behind the flakes, slowly drifting. |
| Frosty glass | Frost pattern creeping in from all four corners; masked so the centre stays clear and content stays readable; grows with the snow clock. |

All decoration layers are `aria-hidden` and `pointer-events: none`. Top-edge pieces
(cap, lights, garland) drape over the top edge; in card mode the content padding keeps
text clear, and in bare mode the content gets extra top padding.

## Accessibility and motion

- `prefers-reduced-motion` and `still`: every animation stops; growth displays as
  complete; flakes rest in place (existing behaviour kept).
- Twinkle is a slow opacity change (no flashing faster than 3 per second, WCAG 2.3.1).
- Colour of content is never changed; decorations only.

## Determinism (one source of truth)

The existing seeded generator (`frost_flakes`) stays byte-identical. A second
generator `frost_icicles(count, seed)` uses the same LCG and gets its own golden test in
Rust and a matching check in TS. Bulb and garland positions are fixed constants shared
by all adapters.

## Files touched

Same set as the original asset: `frost.rs`, `frost-surface.tsx`, `frost_surface.rs`,
`anvil.css` (frost section only), starter copies, `components.json` spec, showroom
section, `App.tsx` demo, `CHANGELOG.md`. Item count stays 25 (same asset, new options).

## Showroom

The Frost section becomes a gallery:

1. Controls: weather picker, a toggle chip per decoration, Pause snow, and a growth
   toggle with "20 minutes" / "20 seconds (preview)".
2. The same effect applied to four different elements: prompt card, a button, an image
   tile, and a page header (`surface: bare`).

## Testing / acceptance

1. Rust golden tests for flakes (unchanged value) and icicles; prove the new one fails
   on a wrong value first.
2. Full existing checklist: token check, `node --check`, strict `tsc` ×2, starter build,
   `verify.mjs` parity, `cargo test --workspace`, `anvil-cli check`, dioxus proof tests,
   CLI `add` into temp folders.
3. Browser QA (headless Chromium over CDP): each variant visible in light and dark mode;
   combination of all decorations; reduced motion freezes everything with growth
   complete; `grow` starts thin and is thicker after a few seconds at preview speed;
   no horizontal overflow at 390 px; default `<FrostSurface>` screenshot matches today.
4. Independent read-only review; fix material findings; commit.

## Implementation notes (deviations from the draft)

- The no-snow weather value is `clear` (not `none`), to avoid clashing with Rust's `None`.
- `still` pauses snow build-up where it is (resuming continues); reduced motion stops
  everything and shows build-up complete.
- Festive lights use a repeating scalloped wire with a bulb every 2rem (red, green,
  gold in turn) instead of 12 fixed bulbs, so they scale to any width.
- `elapsed` is read when the layers mount; a decoration switched on mid-growth starts its
  own clock from that value (the showroom re-renders with a live elapsed value instead).
- `surface: bare` defaults to a 3.5rem sky, and `clear` weather (without aurora) to 1.5rem (2.5rem with candy canes).
  In bare mode, top-edge decorations add top padding so they sit above the element.
  Frosty glass, candy cane and rime sit behind content, so they only show around
  transparent content in bare mode.

## Revision 2 (2026-12-05, after user review)

- Removed: festive lights, pine garland, frosty glass (user did not like them).
- Northern lights rebuilt to look real: two curtains of vertical rays along curved arcs,
  bright green lower edge fading to violet/pink, rays drifting at two speeds, gentle
  sway and brightness pulse.
- Icicles: thinner (2–4px) and glassy, with a glint sliding down each and every third
  icicle occasionally dripping a water droplet. Generator now also emits per-icicle
  duration and delay.
- Candy cane: replaced the stripe band with 5 small striped canes stuck in the snow cap
  at seeded positions, tilts, sizes and mirroring, with a soft drop shadow
  (`frost_canes` generator, golden-tested).
- Decor list is now: `icicles`, `sparkle`, `candy-cane`, `aurora`.
- Review fixes: ray masks use period-sized tiles so the drift loops seamlessly; icicle
  drips travel 0.9rem inside a 2.25rem bottom padding; cane x is clamped to 92%.

## Revision 3 (2026-12-05, after user review)

- Northern lights: rebuilt with tileable SVG data-URI masks: two stitched
  `feTurbulence` ray textures (one pure vertical streaks, one with gentle vertical
  variation) intersected with a sinuous curtain whose brightness peaks at its lower
  edge and fades upward. Altitude colours: pink fringe, bright green, faint violet/red.
  Aurora raises the sky to 8rem (5rem bare). The masks live once in custom properties.
- Icicles: only at the bottom corners, in two patches of `per_corner` (6) icicles,
  longest at the corner (`frost_icicles(per_corner, seed)`; x is px from the left edge
  or `calc(100% - Npx)` from the right).
- Candy canes: 5 on wide elements, 3 under 44rem, 2 under 26rem, 1 under 12rem, via
  `container-type: inline-size` on the canes layer.

## Revision 4 (2026-12-05)

- Northern lights colour palettes via `aurora_color` / `auroraColor`: `green` (default),
  `crimson`, `violet`, `ice`, `storm`. Emitted as `av-frost--aurora-<name>` after the
  decoration classes, only when the `aurora` decoration is on. Each palette sets
  `--av-frost-aurora-1/2/3` and `--av-frost-aurora-edge`.
- Two-tone aurora balance: Color 2 enters the visible mid-to-upper gradient (`52%–70%`)
  and drives the taller rear curtain (`opacity: 0.78`, pulsing `0.55–0.9`). Crimson pairs
  deep red with warm amber gold; Storm keeps the front curtain emerald-to-cyan while
  the rear curtain glows magenta-crimson (avoiding a muddy complementary midpoint).
- Snowfall upgrade: flakes run decoupled vertical fall (`transform`) and horizontal sway
  (`translate`) animations with 3-layer parallax depth. `flurry` uses soft radial flakes
  waving side-to-side; `blizzard` splits flakes across 5 fast multi-directional wind
  trajectories (left gale, right cross-gust, two swirling eddies, and a zigzag squall).
