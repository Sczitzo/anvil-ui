//! `FrostSurface` effect block: falling snow, a snow-capped top edge, and rime-frosted
//! corners wrapped around trusted, pre-rendered content HTML. Optional weather presets,
//! combinable decorations (icicles, sparkle, candy canes, northern lights), and slow
//! snow build-up (`grow`).
//!
//! Layouts are deterministic (seeded LCG with integer-only formatting), so the Rust SSR
//! builder, the Dioxus adapter, and the React adapter emit identical styles and classes
//! for the same settings.

/// Snow-cap ridge drawn in a `0 0 200 10` viewBox (stretched to the surface width).
pub const FROST_CAP_PATH: &str = "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";

/// Upper bound on rendered flakes to keep the effect cheap.
pub const FROST_MAX_FLAKES: u32 = 80;

/// Icicles per corner patch rendered by the `icicles` decoration.
pub const FROST_ICICLES: u32 = 6;

/// Number of candy canes rendered by the `candy-cane` decoration.
pub const FROST_CANES: u32 = 5;

/// Candy cane hook drawn in a `0 0 12 24` viewBox (stroked twice: white base, red dashes).
pub const FROST_CANE_PATH: &str = "M4 23V8.5a3.5 3.5 0 0 1 7 0V10";

/// Weather preset (pick one).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum Weather {
    /// Gentle default snowfall.
    #[default]
    Snow,
    /// Heavy, fast, windy snowfall.
    Blizzard,
    /// A few slow, big, soft flakes.
    Flurry,
    /// No falling snow (decorations only).
    Clear,
}

impl Weather {
    /// Flake count used when `flakes` is not set explicitly.
    pub fn default_flakes(self) -> u32 {
        match self {
            Weather::Snow => 28,
            Weather::Blizzard => 70,
            Weather::Flurry => 12,
            Weather::Clear => 0,
        }
    }

    fn modifier(self) -> Option<&'static str> {
        match self {
            Weather::Snow => None,
            Weather::Blizzard => Some("blizzard"),
            Weather::Flurry => Some("flurry"),
            Weather::Clear => Some("clear"),
        }
    }
}

/// Combinable decoration.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Decor {
    Icicles,
    Sparkle,
    CandyCane,
    Aurora,
}

impl Decor {
    /// Canonical order used for class names in every adapter.
    pub const ALL: [Decor; 4] = [Decor::Icicles, Decor::Sparkle, Decor::CandyCane, Decor::Aurora];

    /// Kebab-case name (matches the React `decor` strings and CSS modifiers).
    pub fn name(self) -> &'static str {
        match self {
            Decor::Icicles => "icicles",
            Decor::Sparkle => "sparkle",
            Decor::CandyCane => "candy-cane",
            Decor::Aurora => "aurora",
        }
    }
}

/// Northern lights colour palette (only used with [`Decor::Aurora`]).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum AuroraColor {
    /// Classic green with violet and pink fringes.
    #[default]
    Green,
    /// Deep crimson red and warm amber gold.
    Crimson,
    /// Purple and pink.
    Violet,
    /// Cool blue and teal.
    Ice,
    /// Solar storm: emerald green front curtain with magenta-crimson upper curtains.
    Storm,
}

impl AuroraColor {
    fn modifier(self) -> Option<&'static str> {
        match self {
            AuroraColor::Green => None,
            AuroraColor::Crimson => Some("crimson"),
            AuroraColor::Violet => Some("violet"),
            AuroraColor::Ice => Some("ice"),
            AuroraColor::Storm => Some("storm"),
        }
    }
}

/// Surface chrome around the content.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum Surface {
    /// Bordered, shadowed panel.
    #[default]
    Card,
    /// No background, border, or shadow: decorates whatever element is inside.
    Bare,
}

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

/// Returns one inline `style` string per icicle: two patches (bottom-left and
/// bottom-right corners) of `per_corner` icicles each, longest at the corner.
pub fn frost_icicles(per_corner: u32, seed: u32) -> Vec<String> {
    let n = per_corner.min(20);
    let mut state = seed ^ 0x9E37_79B9;
    // Closure state is moved into `next`; `flat_map` needs it by mutable reference.
    let mut next = move || {
        state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        state >> 8
    };
    let next = &mut next;
    (0..2u32)
        .flat_map(|side| {
            let mut off = 2 + next() % 4;
            (0..n)
                .map(|i| {
                    let width = 2 + next() % 3;
                    let len = 5 + (n - i) * 18 / n + next() % 6;
                    let dur = 7 + next() % 6;
                    let delay = next() % (dur * 10);
                    let x = if side == 0 {
                        format!("{off}px")
                    } else {
                        format!("calc(100% - {}px)", off + width)
                    };
                    off += 3 + next() % 6;
                    format!(
                        "--av-frost-ix:{x};--av-frost-iw:{width}px;--av-frost-ilen:{len}px;--av-frost-idur:{dur}s;--av-frost-idelay:-{}.{}s",
                        delay / 10,
                        delay % 10,
                    )
                })
                .collect::<Vec<_>>()
        })
        .collect()
}

/// Returns one inline `style` string per candy cane (spread out with seeded jitter,
/// tilt, size, and mirror).
pub fn frost_canes(count: u32, seed: u32) -> Vec<String> {
    let n = count.min(12);
    let mut state = seed ^ 0x85EB_CA6B;
    let mut next = || {
        state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        state >> 8
    };
    (0..n)
        .map(|i| {
            let base = ((i * 1000 + 500) / n) as i64;
            let x = (base + (next() % 121) as i64 - 60).clamp(20, 920);
            let rot = (next() % 57) as i64 - 28;
            let scale = 75 + next() % 40;
            let flip = if next() % 2 == 0 { 1 } else { -1 };
            format!(
                "--av-frost-cx:{}.{}%;--av-frost-cr:{rot}deg;--av-frost-cs:{}.{:02};--av-frost-cf:{flip}",
                x / 10,
                x % 10,
                scale / 100,
                scale % 100,
            )
        })
        .collect()
}

/// Root class list shared by every adapter (decorations in [`Decor::ALL`] order).
pub fn frost_root_class(
    weather: Weather,
    decor: &[Decor],
    aurora_color: AuroraColor,
    surface: Surface,
    still: bool,
    grow: u32,
) -> String {
    let mut cls = String::from("av-frost");
    if still {
        cls.push_str(" av-frost--still");
    }
    if let Some(m) = weather.modifier() {
        cls.push_str(" av-frost--");
        cls.push_str(m);
    }
    if surface == Surface::Bare {
        cls.push_str(" av-frost--bare");
    }
    if grow > 0 {
        cls.push_str(" av-frost--grow");
    }
    for d in Decor::ALL {
        if decor.contains(&d) {
            cls.push_str(" av-frost--");
            cls.push_str(d.name());
        }
    }
    if let (true, Some(m)) = (decor.contains(&Decor::Aurora), aurora_color.modifier()) {
        cls.push_str(" av-frost--aurora-");
        cls.push_str(m);
    }
    cls
}

/// Root inline style for the growth clock, or `None` when `grow` is off.
pub fn frost_root_style(grow: u32, elapsed: u32) -> Option<String> {
    (grow > 0).then(|| format!("--av-frost-grow:{grow}s;--av-frost-elapsed:-{elapsed}s"))
}

/// Decorative snow effect around trusted content.
#[derive(Debug, Clone)]
pub struct FrostSurface {
    /// Trusted, pre-rendered (already escaped) inner HTML.
    pub content_html: String,
    /// Flake count; `None` uses the weather default.
    pub flakes: Option<u32>,
    pub seed: u32,
    /// Freeze all motion, e.g. behind a user pause toggle.
    pub still: bool,
    pub weather: Weather,
    pub decor: Vec<Decor>,
    /// Northern lights palette (only used with `Decor::Aurora`).
    pub aurora_color: AuroraColor,
    pub surface: Surface,
    /// Seconds for the snow line (and icicles) to build up; 0 = off.
    pub grow: u32,
    /// Seconds of growth already elapsed (resume after reload). Read when the page
    /// mounts the layers; the browser runs the clock from there.
    pub elapsed: u32,
}

impl FrostSurface {
    /// `content_html` must contain trusted/escaped HTML.
    pub fn new(content_html: impl Into<String>) -> Self {
        Self {
            content_html: content_html.into(),
            flakes: None,
            seed: 1,
            still: false,
            weather: Weather::Snow,
            decor: Vec::new(),
            aurora_color: AuroraColor::Green,
            surface: Surface::Card,
            grow: 0,
            elapsed: 0,
        }
    }

    pub fn still(mut self, still: bool) -> Self {
        self.still = still;
        self
    }

    pub fn flakes(mut self, flakes: u32) -> Self {
        self.flakes = Some(flakes);
        self
    }

    pub fn seed(mut self, seed: u32) -> Self {
        self.seed = seed;
        self
    }

    pub fn weather(mut self, weather: Weather) -> Self {
        self.weather = weather;
        self
    }

    pub fn decor(mut self, decor: &[Decor]) -> Self {
        self.decor = decor.to_vec();
        self
    }

    pub fn aurora_color(mut self, color: AuroraColor) -> Self {
        self.aurora_color = color;
        self
    }

    pub fn surface(mut self, surface: Surface) -> Self {
        self.surface = surface;
        self
    }

    pub fn grow(mut self, seconds: u32) -> Self {
        self.grow = seconds;
        self
    }

    pub fn elapsed(mut self, seconds: u32) -> Self {
        self.elapsed = seconds;
        self
    }

    pub fn render(&self) -> String {
        let count = if self.weather == Weather::Clear {
            0
        } else {
            self.flakes.unwrap_or(self.weather.default_flakes())
        };
        let flakes_html: String = frost_flakes(count, self.seed)
            .iter()
            .map(|style| format!("<span class=\"av-frost__flake\" style=\"{style}\"></span>"))
            .collect();
        let root_cls = frost_root_class(self.weather, &self.decor, self.aurora_color, self.surface, self.still, self.grow);
        let root_style = frost_root_style(self.grow, self.elapsed)
            .map(|s| format!(" style=\"{s}\""))
            .unwrap_or_default();
        let has = |d: Decor| self.decor.contains(&d);
        let canes = if has(Decor::CandyCane) {
            let items: String = frost_canes(FROST_CANES, self.seed)
                .iter()
                .map(|style| {
                    format!(
                        "<svg class=\"av-frost__cane\" style=\"{style}\" viewBox=\"0 0 12 24\" focusable=\"false\"><path class=\"av-frost__cane-base\" d=\"{FROST_CANE_PATH}\"/><path class=\"av-frost__cane-stripe\" d=\"{FROST_CANE_PATH}\"/></svg>"
                    )
                })
                .collect();
            format!("<span class=\"av-frost__canes\" aria-hidden=\"true\">{items}</span>")
        } else {
            String::new()
        };
        let icicles = if has(Decor::Icicles) {
            let items: String = frost_icicles(FROST_ICICLES, self.seed)
                .iter()
                .map(|style| format!("<span class=\"av-frost__icicle\" style=\"{style}\"></span>"))
                .collect();
            format!("<span class=\"av-frost__icicles\" aria-hidden=\"true\">{items}</span>")
        } else {
            String::new()
        };
        format!(
            "<div class=\"{root_cls}\"{root_style}><div class=\"av-frost__sky\" aria-hidden=\"true\">{flakes_html}</div><div class=\"av-frost__surface\"><svg class=\"av-frost__cap\" viewBox=\"0 0 200 10\" preserveAspectRatio=\"none\" aria-hidden=\"true\" focusable=\"false\"><path d=\"{FROST_CAP_PATH}\"/></svg>{canes}<span class=\"av-frost__rime av-frost__rime--start\" aria-hidden=\"true\"></span><span class=\"av-frost__rime av-frost__rime--end\" aria-hidden=\"true\"></span>{icicles}<div class=\"av-frost__content\">{}</div></div></div>",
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
    fn frost_icicles_are_deterministic_spaced_and_golden() {
        assert_eq!(frost_icicles(6, 3), frost_icicles(6, 3));
        assert_ne!(frost_icicles(6, 3), frost_icicles(6, 4));
        assert_eq!(frost_icicles(6, 3).len(), 12);
        assert!(frost_icicles(6, 3)[6].starts_with("--av-frost-ix:calc(100% - "));
        assert!(frost_icicles(0, 1).is_empty());
        assert_eq!(frost_icicles(500, 1).len(), 40);
        // Golden value shared with the React/Dioxus adapters and showroom generator.
        assert_eq!(frost_icicles(FROST_ICICLES, 1)[0], "--av-frost-ix:3px;--av-frost-iw:2px;--av-frost-ilen:24px;--av-frost-idur:7s;--av-frost-idelay:-4.8s");
    }

    #[test]
    fn frost_canes_are_deterministic_and_golden() {
        assert_eq!(frost_canes(5, 3), frost_canes(5, 3));
        assert_ne!(frost_canes(5, 3), frost_canes(5, 4));
        assert!(frost_canes(0, 1).is_empty());
        assert_eq!(frost_canes(99, 1).len(), 12);
        // Golden value shared with the React/Dioxus adapters and showroom generator.
        assert_eq!(frost_canes(FROST_CANES, 1)[0], "--av-frost-cx:4.2%;--av-frost-cr:25deg;--av-frost-cs:0.77;--av-frost-cf:-1");
    }

    #[test]
    fn frost_root_class_is_canonical() {
        assert_eq!(frost_root_class(Weather::Snow, &[], AuroraColor::Green, Surface::Card, false, 0), "av-frost");
        // Palette class only appears together with the aurora decoration.
        assert_eq!(frost_root_class(Weather::Snow, &[], AuroraColor::Ice, Surface::Card, false, 0), "av-frost");
        assert_eq!(
            frost_root_class(Weather::Snow, &[Decor::Aurora], AuroraColor::Ice, Surface::Card, false, 0),
            "av-frost av-frost--aurora av-frost--aurora-ice"
        );
        assert_eq!(
            frost_root_class(
                Weather::Blizzard,
                &[Decor::Aurora, Decor::Icicles, Decor::Icicles],
                AuroraColor::Green,
                Surface::Bare,
                true,
                60
            ),
            "av-frost av-frost--still av-frost--blizzard av-frost--bare av-frost--grow av-frost--icicles av-frost--aurora"
        );
        assert_eq!(frost_root_style(0, 5), None);
        assert_eq!(
            frost_root_style(1200, 300).as_deref(),
            Some("--av-frost-grow:1200s;--av-frost-elapsed:-300s")
        );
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
        assert!(!html.contains("av-frost__canes") && !html.contains("av-frost__icicles"));

        let none = FrostSurface::new("").flakes(0).render();
        assert!(!none.contains("av-frost__flake"));

        let paused = FrostSurface::new("").still(true).render();
        assert!(paused.starts_with("<div class=\"av-frost av-frost--still\">"));

        assert_eq!(FrostSurface::new("").render().matches("av-frost__flake").count(), 28);
        assert_eq!(
            FrostSurface::new("").weather(Weather::Blizzard).render().matches("av-frost__flake").count(),
            70
        );
        assert!(!FrostSurface::new("").weather(Weather::Clear).flakes(9).render().contains("av-frost__flake"));

        let decorated = FrostSurface::new("x")
            .decor(&[Decor::CandyCane, Decor::Icicles])
            .grow(1200)
            .elapsed(60)
            .render();
        assert!(decorated.contains("style=\"--av-frost-grow:1200s;--av-frost-elapsed:-60s\""));
        assert_eq!(decorated.matches("class=\"av-frost__cane\"").count(), FROST_CANES as usize);
        assert_eq!(decorated.matches("class=\"av-frost__icicle\"").count(), 2 * FROST_ICICLES as usize);
        assert!(decorated.contains("<span class=\"av-frost__canes\" aria-hidden=\"true\"><svg class=\"av-frost__cane\""));
    }
}
