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
