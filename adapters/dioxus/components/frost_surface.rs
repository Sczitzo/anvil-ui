//! Frost surface effect: falling snow, a snow-capped top edge, and rime-frosted corners
//! around any child content, with weather presets, combinable decorations, and slow
//! snow build-up (`grow`). Layouts and classes match the Rust SSR and React adapters.

use dioxus::prelude::*;

/// Snow-cap ridge drawn in a `0 0 200 10` viewBox (stretched to the surface width).
pub const FROST_CAP_PATH: &str = "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";

pub const FROST_MAX_FLAKES: u32 = 80;
/// Icicles per corner patch.
pub const FROST_ICICLES: u32 = 6;
pub const FROST_CANES: u32 = 5;

/// Candy cane hook drawn in a `0 0 12 24` viewBox (stroked twice: white base, red dashes).
pub const FROST_CANE_PATH: &str = "M4 23V8.5a3.5 3.5 0 0 1 7 0V10";

/// Weather preset (pick one).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum FrostWeather {
    #[default]
    Snow,
    Blizzard,
    Flurry,
    Clear,
}

impl FrostWeather {
    pub fn default_flakes(self) -> u32 {
        match self {
            FrostWeather::Snow => 28,
            FrostWeather::Blizzard => 70,
            FrostWeather::Flurry => 12,
            FrostWeather::Clear => 0,
        }
    }

    fn modifier(self) -> Option<&'static str> {
        match self {
            FrostWeather::Snow => None,
            FrostWeather::Blizzard => Some("blizzard"),
            FrostWeather::Flurry => Some("flurry"),
            FrostWeather::Clear => Some("clear"),
        }
    }
}

/// Combinable decoration.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FrostDecor {
    Icicles,
    Sparkle,
    CandyCane,
    Aurora,
}

impl FrostDecor {
    /// Canonical order used for class names in every adapter.
    pub const ALL: [FrostDecor; 4] = [
        FrostDecor::Icicles,
        FrostDecor::Sparkle,
        FrostDecor::CandyCane,
        FrostDecor::Aurora,
    ];

    pub fn name(self) -> &'static str {
        match self {
            FrostDecor::Icicles => "icicles",
            FrostDecor::Sparkle => "sparkle",
            FrostDecor::CandyCane => "candy-cane",
            FrostDecor::Aurora => "aurora",
        }
    }
}

/// Northern lights colour palette (only used with `FrostDecor::Aurora`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum FrostAuroraColor {
    #[default]
    Green,
    Crimson,
    Violet,
    Ice,
    Storm,
}

impl FrostAuroraColor {
    fn modifier(self) -> Option<&'static str> {
        match self {
            FrostAuroraColor::Green => None,
            FrostAuroraColor::Crimson => Some("crimson"),
            FrostAuroraColor::Violet => Some("violet"),
            FrostAuroraColor::Ice => Some("ice"),
            FrostAuroraColor::Storm => Some("storm"),
        }
    }
}

/// Surface chrome around the content.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum FrostSurfaceKind {
    #[default]
    Card,
    Bare,
}

fn lcg(seed: u32) -> impl FnMut() -> u32 {
    let mut state = seed;
    move || {
        state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        state >> 8
    }
}

/// Returns one inline `style` string of `--av-frost-*` custom properties per flake.
pub fn frost_flakes(count: u32, seed: u32) -> Vec<String> {
    let n = count.min(FROST_MAX_FLAKES);
    let mut next = lcg(seed);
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
    let mut next = lcg(seed ^ 0x9E37_79B9);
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
    let mut next = lcg(seed ^ 0x85EB_CA6B);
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

/// Root class list shared by every adapter (decorations in [`FrostDecor::ALL`] order).
pub fn frost_root_class(
    weather: FrostWeather,
    decor: &[FrostDecor],
    aurora_color: FrostAuroraColor,
    surface: FrostSurfaceKind,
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
    if surface == FrostSurfaceKind::Bare {
        cls.push_str(" av-frost--bare");
    }
    if grow > 0 {
        cls.push_str(" av-frost--grow");
    }
    for d in FrostDecor::ALL {
        if decor.contains(&d) {
            cls.push_str(" av-frost--");
            cls.push_str(d.name());
        }
    }
    if let (true, Some(m)) = (decor.contains(&FrostDecor::Aurora), aurora_color.modifier()) {
        cls.push_str(" av-frost--aurora-");
        cls.push_str(m);
    }
    cls
}

#[component]
pub fn FrostSurface(
    /// Flake count (0-80); `None` uses the weather default.
    flakes: Option<u32>,
    #[props(default = 1)] seed: u32,
    /// Freeze all motion, e.g. behind a user pause toggle.
    #[props(default = false)]
    still: bool,
    #[props(default)] weather: FrostWeather,
    #[props(default)] decor: Vec<FrostDecor>,
    /// Northern lights palette (only used with `FrostDecor::Aurora`).
    #[props(default)]
    aurora_color: FrostAuroraColor,
    #[props(default)] surface: FrostSurfaceKind,
    /// Seconds for the snow line (and icicles) to build up; 0 = off.
    #[props(default = 0)]
    grow: u32,
    /// Seconds of growth already elapsed (resume after reload). Read when the layers
    /// mount; decorations switched on mid-growth start their own clock from this value.
    #[props(default = 0)]
    elapsed: u32,
    children: Element,
) -> Element {
    let count = if weather == FrostWeather::Clear {
        0
    } else {
        flakes.unwrap_or(weather.default_flakes())
    };
    let styles = frost_flakes(count, seed);
    let root_cls = frost_root_class(weather, &decor, aurora_color, surface, still, grow);
    let root_style =
        (grow > 0).then(|| format!("--av-frost-grow:{grow}s;--av-frost-elapsed:-{elapsed}s"));
    let canes = if decor.contains(&FrostDecor::CandyCane) {
        Some(frost_canes(FROST_CANES, seed))
    } else {
        None
    };
    let icicles = if decor.contains(&FrostDecor::Icicles) {
        Some(frost_icicles(FROST_ICICLES, seed))
    } else {
        None
    };
    rsx! {
        div { class: "{root_cls}", style: root_style,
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
                if let Some(canes) = canes {
                    span { class: "av-frost__canes", "aria-hidden": "true",
                        for (i, style) in canes.into_iter().enumerate() {
                            svg {
                                key: "{i}",
                                class: "av-frost__cane",
                                style: "{style}",
                                view_box: "0 0 12 24",
                                "focusable": "false",
                                path { class: "av-frost__cane-base", d: FROST_CANE_PATH }
                                path { class: "av-frost__cane-stripe", d: FROST_CANE_PATH }
                            }
                        }
                    }
                }
                span { class: "av-frost__rime av-frost__rime--start", "aria-hidden": "true" }
                span { class: "av-frost__rime av-frost__rime--end", "aria-hidden": "true" }
                if let Some(icicles) = icicles {
                    span { class: "av-frost__icicles", "aria-hidden": "true",
                        for (i, style) in icicles.into_iter().enumerate() {
                            span { key: "{i}", class: "av-frost__icicle", style: "{style}" }
                        }
                    }
                }
                div { class: "av-frost__content", {children} }
            }
        }
    }
}
