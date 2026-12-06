//! Frost surface effect: falling snow, a snow-capped top edge, and rime-frosted corners
//! around any child content. Flake layout matches the Rust SSR and React generators.

use dioxus::prelude::*;

/// Snow-cap ridge drawn in a `0 0 200 10` viewBox (stretched to the surface width).
pub const FROST_CAP_PATH: &str = "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";

pub const FROST_MAX_FLAKES: u32 = 80;

/// Returns one inline `style` string of `--av-frost-*` custom properties per flake.
pub fn frost_flakes(count: u32, seed: u32) -> Vec<String> {
    let n = count.min(FROST_MAX_FLAKES);
    let mut state = seed;
    let mut next = || {
        state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        state >> 8
    };
    (0..n)
        .map(|_| {
            let x = next() % 1000;
            let y = next() % 90;
            let size = 12 + next() % 18;
            let dur = 7 + next() % 9;
            let delay = next() % (dur * 10);
            let drift = (next() % 25) as i64 - 12;
            let alpha = 45 + next() % 50;
            format!(
                "--av-frost-x:{}.{}%;--av-frost-y:{y}%;--av-frost-size:{}.{}px;--av-frost-dur:{dur}s;--av-frost-delay:-{}.{}s;--av-frost-drift:{drift}px;--av-frost-alpha:0.{alpha}",
                x / 10,
                x % 10,
                size / 10,
                size % 10,
                delay / 10,
                delay % 10,
            )
        })
        .collect()
}

#[component]
pub fn FrostSurface(
    #[props(default = 28)] flakes: u32,
    #[props(default = 1)] seed: u32,
    /// Render flakes resting in place (no animation), e.g. behind a user pause toggle.
    #[props(default = false)] still: bool,
    children: Element,
) -> Element {
    let styles = frost_flakes(flakes, seed);
    let root_cls = if still { "av-frost av-frost--still" } else { "av-frost" };
    rsx! {
        div { class: "{root_cls}",
            div { class: "av-frost__sky", "aria-hidden": "true",
                for (i, style) in styles.into_iter().enumerate() {
                    span { key: "{i}", class: "av-frost__flake", style: "{style}" }
                }
            }
            div { class: "av-frost__surface",
                svg {
                    class: "av-frost__cap",
                    view_box: "0 0 200 10",
                    preserve_aspect_ratio: "none",
                    "aria-hidden": "true",
                    "focusable": "false",
                    path { d: FROST_CAP_PATH }
                }
                span { class: "av-frost__rime av-frost__rime--start", "aria-hidden": "true" }
                span { class: "av-frost__rime av-frost__rime--end", "aria-hidden": "true" }
                div { class: "av-frost__content", {children} }
            }
        }
    }
}
