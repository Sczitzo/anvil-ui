# Lessons Learned — anvil-ui

> Record `what happened -> root cause -> rule that prevents it` whenever a bug ships, a verification fails, or an assumption breaks.

## 2026-12-01 — Keep Preview Server Open for User Visual Review
- **What happened**: Closed the local preview server (`127.0.0.1:4173`) right after automated browser QA and told the user how to start it themselves.
- **Root cause**: Treated QA server cleanup as finishing the review before the user had actually viewed the Showroom tab themselves.
- **Rule**: When a live UI milestone is ready for the user to inspect or pick a visual option, keep the `127.0.0.1` preview server running and leave the built-in browser tab open at desktop size (`1440x900`) scrolled to the top until the user finishes reviewing (stop it only once they're done).

## 2026-12-01 — `dioxus-liveview 0.7.10` `with_app("/", ...)` + Axum 0.8 Root 404
- **What happened**: Calling `Router::new().with_app("/", app)` in `dioxus-liveview 0.7.10` returned `404 Not Found` on `GET /`.
- **Root cause**: `dioxus-liveview`'s `axum_adapter.rs` turns `"/"` into `"/{*route}"`, which in Axum 0.8 (`matchit 0.8`) requires at least one path segment and does not match `"/"`.
- **Rule**: Register explicit `.route("/", get(serve_index))` and `.route("/ws", get(...))` using `LiveViewPool` + `axum_socket` + `interpreter_glue("/ws")` when serving a Dioxus 0.7 Liveview app on Axum 0.8 root `"/"`.

## 2026-12-05 — Dioxus 0.7 SVG Attributes Not in `dioxus_elements::svg`
- **What happened**: `frost_surface.rs` used `focusable: "false"` on an `svg`; `cargo test --workspace` passed, but `examples/dioxus-live-proof` failed with `E0425: cannot find value focusable in module dioxus_elements::svg`.
- **Root cause**: The root workspace never compiles `adapters/dioxus/`; only the live proof does, and Dioxus only knows typed attributes it declares.
- **Rule**: Use quoted string attributes (`"focusable": "false"`) for attributes Dioxus doesn't type, and always run `cargo test --manifest-path examples/dioxus-live-proof/Cargo.toml` after touching any Dioxus adapter.

## 2026-12-05 — Shared Generators Need a Cross-Language Golden Value
- **What happened**: `FrostSurface` has the same seeded flake generator in Rust SSR, Dioxus, React, and `showroom.js`.
- **Rule**: When logic is duplicated across languages, compute the golden output in one language (Node) and assert it in another (Rust test); prove the test fails on a wrong value before trusting it.

## 2026-12-05 — Frost decorations: "behind content" claim vs real stacking
- **What happened**: Spec/docs said decorations sit behind content, but lights/garland/cap have higher z-index than content; card padding hid it, `surface: bare` exposed it. Hit-test QA passed because `pointer-events: none` keeps clicks working.
- **Root cause**: Verified clickability, not visual overlap; treated a passing hit-test as proof of the layering claim.
- **Rule**: When docs promise "never covers content", check geometry (decoration rect vs content rect) in every surface mode, not just `elementFromPoint`.

## 2026-12-05 — Headless QA: smooth scrolling makes elementFromPoint return null
- **What happened**: Hit-test checks returned `null` right after `scrollIntoView()` because the showroom uses smooth scrolling.
- **Rule**: In CDP QA, scroll with `{ behavior: 'instant' }` before measuring, and report the blocking element's class (not just `false`) so failures are diagnosable.

## 2026-12-16 — ARIA-Disabled Controls vs `:not(:disabled)` Hover Specificity
- **What happened**: `.av-btn--primary:hover:not(:disabled)` (specificity `(0,3,0)`) overrode `.av-btn[aria-disabled="true"]` `(0,2,0)`, causing ARIA-disabled buttons, inputs, and selects to shift fill or border colors on hover.
- **Root cause**: Guarded interactive `:hover`/`:active` rules only against native `:disabled`, omitting `[aria-disabled="true"]`.
- **Rule**: Always pair `:not(:disabled)` with `:not([aria-disabled="true"])` on every interactive `:hover` and `:active` rule, and lock it in `examples/react-starter/verify.mjs`.

## 2026-12-16 — Append-Only Field Order in Multi-Language Token Generators
- **What happened**: Adding 12-step state tokens in the middle of `COLOR_FIELDS` or `SHARED_TOKEN_FIELDS` in `tools/generate_tokens.py` would shift positional constructor indices across Python, Rust, Kotlin, C#, and Swift outputs.
- **Root cause**: Generated token structs/records emit fields in list order, so mid-list insertions break callers using positional construction.
- **Rule**: Always append new additive token fields at the end of `COLOR_FIELDS` and `SHARED_TOKEN_FIELDS` and assert preserved indices (`0..39`) in `tools/test_generate_tokens.py`.
