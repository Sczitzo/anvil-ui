//! `FrostSurface` effect block: falling snow, a snow-capped top edge, and rime-frosted
//! corners wrapped around trusted, pre-rendered content HTML.
//!
//! The flake layout is deterministic (seeded LCG with integer-only formatting), so the
//! Rust SSR builder, the Dioxus adapter, and the React adapter emit identical styles for
//! the same `flakes` / `seed` pair.

/// Snow-cap ridge drawn in a `0 0 200 10` viewBox (stretched to the surface width).
pub const FROST_CAP_PATH: &str = "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";

/// Upper bound on rendered flakes to keep the effect cheap.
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

/// Decorative snow effect around trusted content.
#[derive(Debug, Clone)]
pub struct FrostSurface {
    /// Trusted, pre-rendered (already escaped) inner HTML.
    pub content_html: String,
    pub flakes: u32,
    pub seed: u32,
    /// Render flakes resting in place (no animation), e.g. behind a user pause toggle.
    pub still: bool,
}

impl FrostSurface {
    /// `content_html` must contain trusted/escaped HTML.
    pub fn new(content_html: impl Into<String>) -> Self {
        Self {
            content_html: content_html.into(),
            flakes: 28,
            seed: 1,
            still: false,
        }
    }

    pub fn still(mut self, still: bool) -> Self {
        self.still = still;
        self
    }

    pub fn flakes(mut self, flakes: u32) -> Self {
        self.flakes = flakes;
        self
    }

    pub fn seed(mut self, seed: u32) -> Self {
        self.seed = seed;
        self
    }

    pub fn render(&self) -> String {
        let flakes_html: String = frost_flakes(self.flakes, self.seed)
            .iter()
            .map(|style| format!("<span class=\"av-frost__flake\" style=\"{style}\"></span>"))
            .collect();
        let root_cls = if self.still {
            "av-frost av-frost--still"
        } else {
            "av-frost"
        };
        format!(
            "<div class=\"{root_cls}\"><div class=\"av-frost__sky\" aria-hidden=\"true\">{flakes_html}</div><div class=\"av-frost__surface\"><svg class=\"av-frost__cap\" viewBox=\"0 0 200 10\" preserveAspectRatio=\"none\" aria-hidden=\"true\" focusable=\"false\"><path d=\"{FROST_CAP_PATH}\"/></svg><span class=\"av-frost__rime av-frost__rime--start\" aria-hidden=\"true\"></span><span class=\"av-frost__rime av-frost__rime--end\" aria-hidden=\"true\"></span><div class=\"av-frost__content\">{}</div></div></div>",
            self.content_html
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn frost_flakes_are_deterministic_clamped_and_well_formed() {
        assert_eq!(frost_flakes(12, 7), frost_flakes(12, 7));
        assert_ne!(frost_flakes(12, 7), frost_flakes(12, 8));
        assert!(frost_flakes(0, 1).is_empty());
        assert_eq!(frost_flakes(500, 1).len(), FROST_MAX_FLAKES as usize);
        // Golden value shared with the React/Dioxus adapters and showroom generator.
        assert_eq!(
            frost_flakes(1, 1)[0],
            "--av-frost-x:6.5%;--av-frost-y:3%;--av-frost-size:2.3px;--av-frost-dur:12s;--av-frost-delay:-6.1s;--av-frost-drift:2px;--av-frost-alpha:0.60"
        );
        for style in frost_flakes(80, 42) {
            assert!(style.starts_with("--av-frost-x:"));
            assert!(style.contains("--av-frost-delay:-"));
            assert!(!style.contains('"') && !style.contains('<'));
        }
    }

    #[test]
    fn frost_surface_renders_decorative_layers_and_content() {
        let html = FrostSurface::new("<p>Hello</p>").flakes(3).seed(9).render();
        assert!(html.starts_with("<div class=\"av-frost\">"));
        assert_eq!(html.matches("class=\"av-frost__flake\"").count(), 3);
        assert!(html.contains("<div class=\"av-frost__sky\" aria-hidden=\"true\">"));
        assert!(html.contains("class=\"av-frost__cap\""));
        assert!(html.contains("av-frost__rime--start"));
        assert!(html.contains("av-frost__rime--end"));
        assert!(html.contains("<div class=\"av-frost__content\"><p>Hello</p></div>"));

        let still = FrostSurface::new("").flakes(0).render();
        assert!(!still.contains("av-frost__flake"));

        let paused = FrostSurface::new("").still(true).render();
        assert!(paused.starts_with("<div class=\"av-frost av-frost--still\">"));
    }
}
