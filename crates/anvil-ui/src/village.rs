//! `SnowVillage` effect block: a Nordic paper-cut winter village diorama living along
//! the top edge of any wrapped element, advancing across the 25 days of December
//! (`Dec 1`–`Dec 25`) with a pure-CSS live daily build clock.
//!
//! Pure `std` implementation with deterministic state, class, and inline style outputs
//! shared identically across Rust SSR, Dioxus 0.7, React/TSX, and the static Showroom.

use std::fmt::Write as _;
use std::time::{SystemTime, UNIX_EPOCH};

/// Snow ground ridge drawn in a `0 0 200 10` viewBox (stretched to surface width).
pub const VILLAGE_CAP_PATH: &str = "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";

/// Default daily live build duration in seconds (20 minutes).
pub const VILLAGE_DEFAULT_DURATION: u32 = 1200;

/// Surface chrome around the wrapped content.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum VillageSurface {
    /// Bordered, shadowed panel.
    #[default]
    Card,
    /// Transparent wrapper around any element (button, tile, heading, etc.).
    Bare,
}

/// Seasonal phase derived from the calendar date.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum VillageSeason {
    /// Mar 1 – Nov 30 (and invalid dates): bare snow ridge only.
    PreSeason,
    /// Dec 1 – Dec 25: days `1..day` completed/active; `day` builds over `work_duration`.
    Building(u8),
    /// Dec 26 – Dec 31 and Jan 1 – Feb 29: all 25 milestones complete with gentle ambient life.
    WinterComplete,
}

/// Keeper character activity / prop mode.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum VillageAction {
    None,
    Walk,
    Build,
    Roll,
    Chop,
    Stack,
    Lantern,
    Dig,
    Fish,
    Rest,
}

impl VillageAction {
    /// Kebab-case modifier suffix for `.av-village--act-<name>`.
    pub fn modifier(self) -> Option<&'static str> {
        match self {
            VillageAction::None => None,
            VillageAction::Walk => Some("walk"),
            VillageAction::Build => Some("build"),
            VillageAction::Roll => Some("roll"),
            VillageAction::Chop => Some("chop"),
            VillageAction::Stack => Some("stack"),
            VillageAction::Lantern => Some("lantern"),
            VillageAction::Dig => Some("dig"),
            VillageAction::Fish => Some("fish"),
            VillageAction::Rest => Some("rest"),
        }
    }
}

/// Single daily milestone descriptor in the `480 x 68` diorama coordinate space.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct VillageMilestone {
    pub day: u8,
    pub actor_x: u16,
    pub supply_x: u16,
    pub action: VillageAction,
    pub label: &'static str,
}

/// 25-day December progression table (`day = 1..=25`).
pub const VILLAGE_MILESTONES: [VillageMilestone; 25] = [
    VillageMilestone { day: 1, actor_x: 240, supply_x: 200, action: VillageAction::Walk, label: "First Footprints & Trail Marker" },
    VillageMilestone { day: 2, actor_x: 46, supply_x: 96, action: VillageAction::Build, label: "Pine Grove — First Sapling" },
    VillageMilestone { day: 3, actor_x: 64, supply_x: 104, action: VillageAction::Build, label: "Pine Grove — Tall Spruce" },
    VillageMilestone { day: 4, actor_x: 84, supply_x: 46, action: VillageAction::Build, label: "Pine Grove — Split-Rail Fence" },
    VillageMilestone { day: 5, actor_x: 124, supply_x: 88, action: VillageAction::Roll, label: "Snowman — Rolling the Base" },
    VillageMilestone { day: 6, actor_x: 124, supply_x: 88, action: VillageAction::Roll, label: "Snowman — Stacking Torso & Head" },
    VillageMilestone { day: 7, actor_x: 124, supply_x: 160, action: VillageAction::Build, label: "Snowman — Scarf, Twig Arms & Cap" },
    VillageMilestone { day: 8, actor_x: 190, supply_x: 150, action: VillageAction::Chop, label: "Campfire — Stone Ring & Woodpile" },
    VillageMilestone { day: 9, actor_x: 190, supply_x: 150, action: VillageAction::Build, label: "Campfire — First Warm Flame" },
    VillageMilestone { day: 10, actor_x: 190, supply_x: 224, action: VillageAction::Build, label: "Campfire — Log Bench, Kettle & Winter Fox" },
    VillageMilestone { day: 11, actor_x: 260, supply_x: 220, action: VillageAction::Stack, label: "Igloo — Packed Snow Foundation" },
    VillageMilestone { day: 12, actor_x: 260, supply_x: 220, action: VillageAction::Stack, label: "Igloo — Raising the Dome" },
    VillageMilestone { day: 13, actor_x: 260, supply_x: 296, action: VillageAction::Stack, label: "Igloo — Capstone & Entry Tunnel" },
    VillageMilestone { day: 14, actor_x: 260, supply_x: 218, action: VillageAction::Lantern, label: "Igloo — Hearth Glow Inside" },
    VillageMilestone { day: 15, actor_x: 330, supply_x: 290, action: VillageAction::Dig, label: "Ice Fishing — Clearing & Digging Hole" },
    VillageMilestone { day: 16, actor_x: 330, supply_x: 370, action: VillageAction::Fish, label: "Ice Fishing — Stool, Bucket & Rod" },
    VillageMilestone { day: 17, actor_x: 330, supply_x: 368, action: VillageAction::Fish, label: "Ice Fishing — Bobber & Winter Catch" },
    VillageMilestone { day: 18, actor_x: 386, supply_x: 348, action: VillageAction::Build, label: "Toboggan Sled & Supply Pack" },
    VillageMilestone { day: 19, actor_x: 396, supply_x: 358, action: VillageAction::Lantern, label: "Village Lantern Posts" },
    VillageMilestone { day: 20, actor_x: 372, supply_x: 336, action: VillageAction::Build, label: "Stepping Stones & Signpost" },
    VillageMilestone { day: 21, actor_x: 436, supply_x: 394, action: VillageAction::Chop, label: "Timber Shelter — A-Frame Beams" },
    VillageMilestone { day: 22, actor_x: 436, supply_x: 394, action: VillageAction::Build, label: "Timber Shelter — Snow Roof & Window" },
    VillageMilestone { day: 23, actor_x: 436, supply_x: 394, action: VillageAction::Build, label: "Timber Shelter — Chimney & Smoke" },
    VillageMilestone { day: 24, actor_x: 158, supply_x: 196, action: VillageAction::Lantern, label: "Village Spruce — Warm Starlight" },
    VillageMilestone { day: 25, actor_x: 158, supply_x: 196, action: VillageAction::Lantern, label: "Solstice Finale — Crown Star" },
];

/// Deterministic computed state shared across Rust SSR, Dioxus, React, and Showroom JS.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct VillageState {
    pub season: VillageSeason,
    pub completed_days: u8,
    pub active_day: Option<u8>,
    pub is_day_complete: bool,
    pub effective_elapsed: u32,
    pub delay_cs: u64,
    pub progress_pct: u8,
    pub is_pinned: bool,
    pub action: VillageAction,
    pub actor_x: u16,
    pub supply_x: u16,
    pub focus_x: u16,
    pub label: &'static str,
}

fn is_leap_year(year: i32) -> bool {
    (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0)
}

fn days_in_month(year: i32, month: u8) -> u8 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if is_leap_year(year) {
                29
            } else {
                28
            }
        }
        _ => 0,
    }
}

fn parse_ascii_digits(bytes: &[u8]) -> Option<u32> {
    let mut val = 0u32;
    for &b in bytes {
        if !b.is_ascii_digit() {
            return None;
        }
        val = val * 10 + (b - b'0') as u32;
    }
    Some(val)
}

/// Converts days since the Unix epoch (`1970-01-01`) into `(year, month, day)`.
pub fn civil_from_days(days: i64) -> (i32, u8, u8) {
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = (yoe as i64) + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = y + if m <= 2 { 1 } else { 0 };
    (y as i32, m as u8, d as u8)
}

/// Parses an ISO `"YYYY-MM-DD"` date string with strict calendar validation.
pub fn parse_iso_date(input: &str) -> Option<(i32, u8, u8)> {
    let trimmed = input.trim_matches(|c: char| c.is_ascii_whitespace());
    let bytes = trimmed.as_bytes();
    if bytes.len() != 10 || bytes[4] != b'-' || bytes[7] != b'-' {
        return None;
    }
    let year = parse_ascii_digits(&bytes[0..4])? as i32;
    let month = parse_ascii_digits(&bytes[5..7])? as u8;
    let day = parse_ascii_digits(&bytes[8..10])? as u8;
    if !(1..=9999).contains(&year) || !(1..=12).contains(&month) {
        return None;
    }
    let max_day = days_in_month(year, month);
    if !(1..=max_day).contains(&day) {
        return None;
    }
    Some((year, month, day))
}

/// Returns today's UTC civil date as `"YYYY-MM-DD"`.
pub fn utc_today_iso() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let (y, m, d) = civil_from_days(secs.div_euclid(86_400));
    format!("{y:04}-{m:02}-{d:02}")
}

/// Computes the deterministic [`VillageState`] for a date, build duration, elapsed time, and optional progress pin.
pub fn village_season_state(
    date: Option<&str>,
    work_duration: u32,
    elapsed: u32,
    progress: Option<f32>,
) -> VillageState {
    let parsed = match date {
        Some(raw) => parse_iso_date(raw),
        None => parse_iso_date(&utc_today_iso()),
    };

    let season = match parsed {
        Some((_, 12, day)) if (1..=25).contains(&day) => VillageSeason::Building(day),
        Some((_, 12, day)) if (26..=31).contains(&day) => VillageSeason::WinterComplete,
        Some((_, 1 | 2, _)) => VillageSeason::WinterComplete,
        _ => VillageSeason::PreSeason,
    };

    match season {
        VillageSeason::PreSeason => VillageState {
            season,
            completed_days: 0,
            active_day: None,
            is_day_complete: false,
            effective_elapsed: 0,
            delay_cs: 0,
            progress_pct: 0,
            is_pinned: false,
            action: VillageAction::None,
            actor_x: 240,
            supply_x: 200,
            focus_x: 240,
            label: "Before December",
        },
        VillageSeason::WinterComplete => VillageState {
            season,
            completed_days: 25,
            active_day: None,
            is_day_complete: true,
            effective_elapsed: 0,
            delay_cs: 0,
            progress_pct: 100,
            is_pinned: false,
            action: VillageAction::Rest,
            actor_x: 206,
            supply_x: 206,
            focus_x: 206,
            label: "Finished Winter Village",
        },
        VillageSeason::Building(day) => {
            let milestone = &VILLAGE_MILESTONES[(day - 1) as usize];
            let finite_progress = progress.filter(|p| p.is_finite());
            let is_day_complete = finite_progress.is_some_and(|p| p >= 1.0)
                || work_duration == 0
                || (finite_progress.is_none() && elapsed >= work_duration);

            let (effective_elapsed, delay_cs) = if let Some(raw_p) = finite_progress {
                let p = raw_p.clamp(0.0, 1.0);
                if is_day_complete {
                    (work_duration, (work_duration as u64) * 100)
                } else {
                    let max_cs = (work_duration as u64) * 100 - 1;
                    let cs = ((p as f64 * (work_duration as f64) * 100.0).round() as u64).min(max_cs);
                    ((cs / 100) as u32, cs)
                }
            } else {
                let eff = elapsed.min(work_duration);
                (eff, (eff as u64) * 100)
            };

            let progress_pct = if is_day_complete {
                100
            } else if let Some(raw_p) = finite_progress {
                ((raw_p.clamp(0.0, 1.0) * 100.0).round() as u8).min(99)
            } else {
                ((effective_elapsed as u64 * 100) / work_duration as u64).min(100) as u8
            };

            let completed_days = if is_day_complete { day } else { day - 1 };
            let is_pinned = finite_progress.is_some();
            let action = if is_day_complete {
                VillageAction::Rest
            } else {
                milestone.action
            };
            let actor_x = if is_day_complete {
                if day >= 9 { 206 } else { milestone.actor_x }
            } else {
                milestone.actor_x
            };
            let supply_x = if is_day_complete {
                actor_x
            } else {
                milestone.supply_x
            };

            VillageState {
                season,
                completed_days,
                active_day: Some(day),
                is_day_complete,
                effective_elapsed,
                delay_cs,
                progress_pct,
                is_pinned,
                action,
                actor_x,
                supply_x,
                focus_x: actor_x,
                label: milestone.label,
            }
        }
    }
}

/// Computes the canonical root class string for `.av-village`.
pub fn village_root_class(surface: VillageSurface, state: &VillageState, still: bool) -> String {
    let mut cls = String::from("av-village");
    match surface {
        VillageSurface::Card => cls.push_str(" av-village--card"),
        VillageSurface::Bare => cls.push_str(" av-village--bare"),
    }
    match state.season {
        VillageSeason::PreSeason => cls.push_str(" av-village--pre"),
        VillageSeason::Building(_) => cls.push_str(" av-village--building"),
        VillageSeason::WinterComplete => cls.push_str(" av-village--complete"),
    }
    if matches!(state.season, VillageSeason::Building(_)) && state.is_day_complete {
        cls.push_str(" av-village--day-done");
    }
    if state.is_pinned {
        cls.push_str(" av-village--pinned");
    }
    if still {
        cls.push_str(" av-village--still");
    }
    if let Some(act) = state.action.modifier() {
        cls.push_str(" av-village--act-");
        cls.push_str(act);
    }
    cls
}

fn push_pct_tenths(out: &mut String, x: u16) {
    let tenths = ((x as u32) * 1000 + 240) / 480;
    let _ = write!(out, "{}.{}", tenths / 10, tenths % 10);
}

fn push_delay_seconds(out: &mut String, delay_cs: u64) {
    if delay_cs % 100 == 0 {
        let _ = write!(out, "{}", delay_cs / 100);
    } else {
        let _ = write!(out, "{}.{:02}", delay_cs / 100, delay_cs % 100);
    }
}

/// Computes the canonical inline `style` attribute value with `--av-village-*` custom properties.
pub fn village_root_style(state: &VillageState, work_duration: u32) -> String {
    let is_building = matches!(state.season, VillageSeason::Building(_));
    let dur = if is_building { work_duration } else { 0 };
    let delay_cs = if is_building { state.delay_cs } else { 0 };

    let mut out = String::with_capacity(144);
    let _ = write!(out, "--av-village-duration:{dur}s;--av-village-delay:-");
    push_delay_seconds(&mut out, delay_cs);
    out.push_str("s;--av-village-focus-x:");
    push_pct_tenths(&mut out, state.focus_x);
    let _ = write!(out, "%;--av-village-progress:{}%;--av-village-actor-x:", state.progress_pct);
    push_pct_tenths(&mut out, state.actor_x);
    out.push_str("%;--av-village-supply-x:");
    push_pct_tenths(&mut out, state.supply_x);
    out.push('%');
    out
}

/// Decorative winter village living along the top edge of trusted content HTML.
#[derive(Debug, Clone)]
pub struct SnowVillage {
    /// Trusted, pre-rendered (already escaped) inner HTML.
    pub content_html: String,
    pub surface: VillageSurface,
    pub date: Option<String>,
    pub work_duration: u32,
    pub elapsed: u32,
    pub progress: Option<f32>,
    pub still: bool,
    pub persist: bool,
    pub storage_key: String,
}

impl SnowVillage {
    /// Creates a new `SnowVillage` wrapper around trusted/escaped `content_html`.
    pub fn new(content_html: impl Into<String>) -> Self {
        Self {
            content_html: content_html.into(),
            surface: VillageSurface::Card,
            date: None,
            work_duration: VILLAGE_DEFAULT_DURATION,
            elapsed: 0,
            progress: None,
            still: false,
            persist: true,
            storage_key: String::from("default"),
        }
    }

    pub fn surface(mut self, surface: VillageSurface) -> Self {
        self.surface = surface;
        self
    }

    /// Convenience calendar date builder using leap-year 2024 so `(2, 29)` is valid.
    pub fn date(mut self, month: u8, day: u8) -> Self {
        self.date = Some(format!("2024-{month:02}-{day:02}"));
        self
    }

    pub fn date_iso(mut self, iso: impl Into<String>) -> Self {
        self.date = Some(iso.into());
        self
    }

    pub fn work_duration(mut self, seconds: u32) -> Self {
        self.work_duration = seconds;
        self
    }

    pub fn elapsed(mut self, seconds: u32) -> Self {
        self.elapsed = seconds;
        self
    }

    pub fn progress(mut self, progress: f32) -> Self {
        self.progress = Some(progress);
        self
    }

    pub fn still(mut self, still: bool) -> Self {
        self.still = still;
        self
    }

    pub fn persist(mut self, persist: bool) -> Self {
        self.persist = persist;
        self
    }

    pub fn storage_key(mut self, key: impl Into<String>) -> Self {
        self.storage_key = key.into();
        self
    }

    pub fn render(&self) -> String {
        let state = village_season_state(
            self.date.as_deref(),
            self.work_duration,
            self.elapsed,
            self.progress,
        );
        let root_cls = village_root_class(self.surface, &state, self.still);
        let root_style = village_root_style(&state, self.work_duration);

        let mut scene = String::with_capacity(8192);
        scene.push_str("<path class=\"av-village__horizon\" d=\"M0 68V62.5Q40 60.5 80 62Q130 63.5 180 61.5Q240 60 300 62Q360 63.5 420 61.5Q455 60.5 480 62V68Z\" fill=\"var(--av-village-snow, #e2e8f0)\"/>");

        for day in 1..=25u8 {
            let status = day_status(day, &state);
            let (base, body, detail) = day_parts(day);
            let _ = write!(
                scene,
                "<g class=\"av-village__day av-village__day--{status}\" data-day=\"{day}\"><g class=\"av-village__part-base\">{base}</g><g class=\"av-village__part-body\">{body}</g><g class=\"av-village__part-detail\">{detail}</g></g>"
            );
        }

        if shows_fox(&state) {
            let arriving = if state.active_day == Some(10) && !state.is_day_complete {
                " av-village__fox--arriving"
            } else {
                ""
            };
            let _ = write!(
                scene,
                "<g class=\"av-village__fox{arriving}\">{FOX_SVG}</g>"
            );
        }

        if state.season != VillageSeason::PreSeason {
            let prop_svg = keeper_prop_svg(state.action, state.active_day);
            let _ = write!(
                scene,
                "<g class=\"av-village__keeper\"><g class=\"av-village__keeper-shuttle\"><g class=\"av-village__keeper-body\">{KEEPER_BODY_SVG}<g class=\"av-village__keeper-prop\">{prop_svg}</g></g></g></g>"
            );
        }

        let dir_attr = if matches!(state.season, VillageSeason::Building(_))
            && !state.is_day_complete
            && state.supply_x > state.actor_x
        {
            " data-supply-dir=\"right\""
        } else {
            ""
        };

        format!(
            "<div class=\"{root_cls}\"{dir_attr} style=\"{root_style}\"><div class=\"av-village__stage\" aria-hidden=\"true\"><svg class=\"av-village__ground\" viewBox=\"0 0 200 10\" preserveAspectRatio=\"none\" focusable=\"false\"><path d=\"{VILLAGE_CAP_PATH}\"/></svg><div class=\"av-village__viewport\"><svg class=\"av-village__scene\" viewBox=\"0 0 480 68\" preserveAspectRatio=\"xMidYMax meet\" focusable=\"false\">{scene}</svg></div></div><div class=\"av-village__surface\"><div class=\"av-village__content\">{}</div></div></div>",
            self.content_html
        )
    }
}

fn day_status(day: u8, state: &VillageState) -> &'static str {
    match state.season {
        VillageSeason::PreSeason => "future",
        VillageSeason::WinterComplete => "done",
        VillageSeason::Building(active) => {
            if day < active {
                "done"
            } else if day == active {
                if state.is_day_complete { "done" } else { "active" }
            } else {
                "future"
            }
        }
    }
}

fn shows_fox(state: &VillageState) -> bool {
    match state.season {
        VillageSeason::PreSeason => false,
        VillageSeason::WinterComplete => true,
        VillageSeason::Building(day) => day >= 10,
    }
}

const FOX_SVG: &str = concat!(
    "<ellipse cx=\"220\" cy=\"61.4\" rx=\"5.2\" ry=\"1.4\" fill=\"var(--av-village-snow-shade, #cbd5e1)\"/>",
    "<path d=\"M215 61C215 57.5 218.5 55.8 221.8 56.4C224.2 56.9 225.4 58.9 225.2 61Z\" fill=\"var(--av-village-fox, #c86432)\"/>",
    "<path d=\"M214.5 58.6L213.2 55.8L215.6 56.8L217 55.4L217.5 58.4Z\" fill=\"var(--av-village-fox, #c86432)\"/>",
    "<circle cx=\"214.2\" cy=\"58.8\" r=\"0.5\" fill=\"var(--av-village-cloak, #2d3a4b)\"/>",
    "<g class=\"av-village__fox-tail\">",
    "<path d=\"M224.2 60.6C227.5 60.2 228.8 57.6 226.8 56.4C225 55.3 223.2 57.2 224 59Z\" fill=\"var(--av-village-fox, #c86432)\"/>",
    "<path d=\"M227.6 57.8C228.5 57 227.8 55.8 226.4 56.2C225.8 56.8 226.4 57.8 227.6 57.8Z\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
    "</g>"
);

const KEEPER_BODY_SVG: &str = concat!(
    "<ellipse cx=\"0\" cy=\"61.8\" rx=\"4.2\" ry=\"1.1\" fill=\"var(--av-village-snow-shade, #cbd5e1)\"/>",
    "<rect x=\"-2.4\" y=\"58.5\" width=\"1.9\" height=\"3.4\" rx=\"0.8\" fill=\"var(--av-village-cloak, #2d3a4b)\"/>",
    "<rect x=\"0.5\" y=\"58.5\" width=\"1.9\" height=\"3.4\" rx=\"0.8\" fill=\"var(--av-village-cloak, #2d3a4b)\"/>",
    "<path d=\"M-4 59L-2.8 50.2C-2.5 48.6 2.5 48.6 2.8 50.2L4 59Z\" fill=\"var(--av-village-cloak, #2d3a4b)\"/>",
    "<circle cx=\"0\" cy=\"47.2\" r=\"2.8\" fill=\"var(--av-village-cloak, #2d3a4b)\"/>",
    "<path d=\"M-2.2 46.8C-2.2 44.8 2.2 44.8 2.2 46.8C2.2 47.7 1.4 48.6 0 48.6C-1.4 48.6 -2.2 47.7 -2.2 46.8Z\" fill=\"var(--av-village-snow, #e2e8f0)\" opacity=\"0.85\"/>",
    "<rect x=\"-2.6\" y=\"49.6\" width=\"5.2\" height=\"1.7\" rx=\"0.8\" fill=\"var(--av-village-scarf, #c2413b)\"/>",
    "<path class=\"av-village__keeper-scarf\" d=\"M-2.2 50.2C-4.8 50.4 -6.6 51.8 -7.2 53.5C-5.4 53.4 -3.6 52.4 -2 51.2Z\" fill=\"var(--av-village-scarf, #c2413b)\"/>"
);

fn keeper_prop_svg(action: VillageAction, active_day: Option<u8>) -> &'static str {
    match action {
        VillageAction::None => "",
        VillageAction::Walk => "<line x1=\"3.8\" y1=\"50\" x2=\"5.2\" y2=\"62\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.2\" stroke-linecap=\"round\"/>",
        VillageAction::Build => "<path d=\"M3.2 54.5L6.2 52.5M5.2 51.2L7.2 53.6\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.3\" stroke-linecap=\"round\"/>",
        VillageAction::Roll => "<circle cx=\"4.6\" cy=\"54.5\" r=\"2.4\" fill=\"var(--av-village-snow, #e2e8f0)\" stroke=\"var(--av-village-snow-shade, #cbd5e1)\" stroke-width=\"0.6\"/>",
        VillageAction::Chop => "<path d=\"M3.2 55.2L6.6 51.4\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.2\" stroke-linecap=\"round\"/><polygon points=\"5.6,50.8 7.6,51.8 6.4,53.2\" fill=\"var(--av-village-stone, #64748b)\"/>",
        VillageAction::Stack => "<rect x=\"2.6\" y=\"52.2\" width=\"4.2\" height=\"2.8\" rx=\"0.6\" fill=\"var(--av-village-snow, #e2e8f0)\" stroke=\"var(--av-village-snow-shade, #cbd5e1)\" stroke-width=\"0.6\"/>",
        VillageAction::Lantern => "<g class=\"av-village__glow\"><circle cx=\"5.2\" cy=\"55.5\" r=\"3.8\" fill=\"var(--av-village-glow, #fbbf24)\" opacity=\"0.38\"/><rect x=\"4.2\" y=\"54\" width=\"2\" height=\"2.8\" rx=\"0.4\" fill=\"var(--av-village-ember, #f59e0b)\" stroke=\"var(--av-village-cloak, #2d3a4b)\" stroke-width=\"0.5\"/></g>",
        VillageAction::Dig => "<line x1=\"3.2\" y1=\"51\" x2=\"6.4\" y2=\"59.5\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.1\" stroke-linecap=\"round\"/><polygon points=\"5.2,59 7.4,58.4 7.2,61.2 5.4,61\" fill=\"var(--av-village-stone, #64748b)\"/>",
        VillageAction::Fish => "<path d=\"M3 55.5L8.5 49.5\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1\" stroke-linecap=\"round\"/><line x1=\"8.5\" y1=\"49.5\" x2=\"8.5\" y2=\"57.5\" stroke=\"var(--av-village-ice, #79acd6)\" stroke-width=\"0.7\"/>",
        VillageAction::Rest => {
            if active_day.is_some_and(|d| d < 9) {
                "<g class=\"av-village__glow\"><circle cx=\"5.2\" cy=\"55.5\" r=\"3.8\" fill=\"var(--av-village-glow, #fbbf24)\" opacity=\"0.38\"/><rect x=\"4.2\" y=\"54\" width=\"2\" height=\"2.8\" rx=\"0.4\" fill=\"var(--av-village-ember, #f59e0b)\" stroke=\"var(--av-village-cloak, #2d3a4b)\" stroke-width=\"0.5\"/></g>"
            } else {
                "<rect x=\"3.2\" y=\"53.4\" width=\"2.6\" height=\"2.6\" rx=\"0.5\" fill=\"var(--av-village-scarf, #c2413b)\"/><path class=\"av-village__steam\" d=\"M4 52.2Q3.5 50.8 4.4 49.5M5.2 52.2Q5.8 50.8 5 49.5\" fill=\"none\" stroke=\"var(--av-village-snow-shade, #cbd5e1)\" stroke-width=\"0.7\" stroke-linecap=\"round\"/>"
            }
        }
    }
}

fn day_parts(day: u8) -> (&'static str, &'static str, &'static str) {
    match day {
        // Day 1: Center trail footprints & wooden stake
        1 => (
            "<ellipse cx=\"224\" cy=\"64\" rx=\"1.7\" ry=\"0.8\" fill=\"var(--av-village-snow-shade, #cbd5e1)\"/><ellipse cx=\"229\" cy=\"63.3\" rx=\"1.7\" ry=\"0.8\" fill=\"var(--av-village-snow-shade, #cbd5e1)\"/><ellipse cx=\"234\" cy=\"63.9\" rx=\"1.7\" ry=\"0.8\" fill=\"var(--av-village-snow-shade, #cbd5e1)\"/>",
            "<rect x=\"239\" y=\"50\" width=\"2.2\" height=\"12.2\" rx=\"0.6\" fill=\"var(--av-village-wood, #7c5638)\"/>",
            "<path d=\"M236.5 52H245.5L248 53.8L245.5 55.6H236.5Z\" fill=\"var(--av-village-wood, #7c5638)\"/><path d=\"M238.5 50.2Q240 48.8 241.6 50.2Z\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
        ),
        // Day 2: Pine Grove — First Sapling
        2 => (
            "<rect x=\"42.8\" y=\"56.5\" width=\"2.4\" height=\"5.5\" fill=\"var(--av-village-wood, #7c5638)\"/>",
            "<polygon points=\"44,40 36.5,50.5 51.5,50.5\" fill=\"var(--av-village-pine, #2f5d50)\"/><polygon points=\"44,46.5 34.5,57.5 53.5,57.5\" fill=\"var(--av-village-pine, #2f5d50)\"/>",
            "<polygon points=\"44,40 40.8,44.5 47.2,44.5\" fill=\"var(--av-village-snow, #e2e8f0)\"/><polygon points=\"44,46.5 40.2,50.5 47.8,50.5\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
        ),
        // Day 3: Pine Grove — Tall Spruce
        3 => (
            "<rect x=\"62.2\" y=\"55\" width=\"3.6\" height=\"7\" fill=\"var(--av-village-wood, #7c5638)\"/>",
            "<polygon points=\"64,22 55.5,35.5 72.5,35.5\" fill=\"var(--av-village-pine, #2f5d50)\"/><polygon points=\"64,30.5 52.5,46 75.5,46\" fill=\"var(--av-village-pine, #2f5d50)\"/><polygon points=\"64,40 50,56.5 78,56.5\" fill=\"var(--av-village-pine, #2f5d50)\"/>",
            "<polygon points=\"64,22 60,28.5 68,28.5\" fill=\"var(--av-village-snow, #e2e8f0)\"/><polygon points=\"64,30.5 59.5,36 68.5,36\" fill=\"var(--av-village-snow, #e2e8f0)\"/><polygon points=\"64,40 59,46 69,46\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
        ),
        // Day 4: Pine Grove — Pine #3 & Split-Rail Fence
        4 => (
            "<rect x=\"82.4\" y=\"56\" width=\"2.6\" height=\"6\" fill=\"var(--av-village-wood, #7c5638)\"/><rect x=\"29\" y=\"53.5\" width=\"2.2\" height=\"8.5\" fill=\"var(--av-village-wood, #7c5638)\"/><rect x=\"54\" y=\"53.5\" width=\"2.2\" height=\"8.5\" fill=\"var(--av-village-wood, #7c5638)\"/><rect x=\"92\" y=\"53.5\" width=\"2.2\" height=\"8.5\" fill=\"var(--av-village-wood, #7c5638)\"/>",
            "<polygon points=\"83.7,31.5 75.5,44 92,44\" fill=\"var(--av-village-pine, #2f5d50)\"/><polygon points=\"83.7,40.5 73.5,56 94,56\" fill=\"var(--av-village-pine, #2f5d50)\"/><rect x=\"28\" y=\"55\" width=\"67\" height=\"1.6\" rx=\"0.6\" fill=\"var(--av-village-wood, #7c5638)\"/><rect x=\"28\" y=\"58.2\" width=\"67\" height=\"1.6\" rx=\"0.6\" fill=\"var(--av-village-wood, #7c5638)\"/>",
            "<polygon points=\"83.7,31.5 80.2,37 87.2,37\" fill=\"var(--av-village-snow, #e2e8f0)\"/><rect x=\"29\" y=\"54.4\" width=\"65\" height=\"0.8\" rx=\"0.4\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
        ),
        // Day 5: Snowman — Rolling the Base
        5 => (
            "<ellipse cx=\"124\" cy=\"61.5\" rx=\"8.2\" ry=\"1.9\" fill=\"var(--av-village-snow-shade, #cbd5e1)\"/>",
            "<circle cx=\"124\" cy=\"55.5\" r=\"6.6\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
            "<path d=\"M127.5 50.5A6.6 6.6 0 0 1 124 62.1A5.4 6.2 0 0 0 127.5 50.5Z\" fill=\"var(--av-village-snow-shade, #cbd5e1)\" opacity=\"0.55\"/>",
        ),
        // Day 6: Snowman — Stacking Torso & Head
        6 => (
            "<ellipse cx=\"124\" cy=\"49.6\" rx=\"4.8\" ry=\"1.2\" fill=\"var(--av-village-snow-shade, #cbd5e1)\"/>",
            "<circle cx=\"124\" cy=\"45.8\" r=\"4.8\" fill=\"var(--av-village-snow, #e2e8f0)\"/><circle cx=\"124\" cy=\"38.2\" r=\"3.3\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
            "<path d=\"M126.8 42A4.8 4.8 0 0 1 124 50.6A4 4.5 0 0 0 126.8 42Z\" fill=\"var(--av-village-snow-shade, #cbd5e1)\" opacity=\"0.5\"/>",
        ),
        // Day 7: Snowman — Scarf, Twig Arms & Cap
        7 => (
            "<path d=\"M119.5 45L113.5 41.2M115.6 42.5L114.2 39.8M128.5 45L134.5 41.2M132.4 42.5L133.8 39.8\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.1\" stroke-linecap=\"round\"/>",
            "<rect x=\"120.4\" y=\"40.5\" width=\"7.2\" height=\"2.1\" rx=\"1\" fill=\"var(--av-village-scarf, #c2413b)\"/><path d=\"M125.2 42.2L129 46.2L126.8 46.8L124 42.4Z\" fill=\"var(--av-village-scarf, #c2413b)\"/><path d=\"M120.5 35.8C120.8 32.5 127.2 32.5 127.5 35.8Z\" fill=\"var(--av-village-cloak, #2d3a4b)\"/><rect x=\"119.8\" y=\"35.2\" width=\"8.4\" height=\"1.4\" rx=\"0.7\" fill=\"var(--av-village-scarf, #c2413b)\"/>",
            "<circle cx=\"122.7\" cy=\"37.8\" r=\"0.55\" fill=\"var(--av-village-stone, #64748b)\"/><circle cx=\"125.3\" cy=\"37.8\" r=\"0.55\" fill=\"var(--av-village-stone, #64748b)\"/><polygon points=\"124,38.4 126.2,39 124,39.4\" fill=\"var(--av-village-ember, #f59e0b)\"/><circle cx=\"124\" cy=\"44.5\" r=\"0.6\" fill=\"var(--av-village-stone, #64748b)\"/><circle cx=\"124\" cy=\"47.2\" r=\"0.6\" fill=\"var(--av-village-stone, #64748b)\"/>",
        ),
        // Day 8: Campfire — Stone Ring & Woodpile
        8 => (
            "<circle cx=\"184.5\" cy=\"61\" r=\"1.7\" fill=\"var(--av-village-stone, #64748b)\"/><circle cx=\"188\" cy=\"61.5\" r=\"1.8\" fill=\"var(--av-village-stone, #64748b)\"/><circle cx=\"191.8\" cy=\"61.5\" r=\"1.8\" fill=\"var(--av-village-stone, #64748b)\"/><circle cx=\"195.4\" cy=\"61\" r=\"1.7\" fill=\"var(--av-village-stone, #64748b)\"/>",
            "<circle cx=\"172\" cy=\"60.2\" r=\"1.7\" fill=\"var(--av-village-wood, #7c5638)\"/><circle cx=\"175.4\" cy=\"60.2\" r=\"1.7\" fill=\"var(--av-village-wood, #7c5638)\"/><circle cx=\"178.8\" cy=\"60.2\" r=\"1.7\" fill=\"var(--av-village-wood, #7c5638)\"/><circle cx=\"173.7\" cy=\"57.4\" r=\"1.7\" fill=\"var(--av-village-wood, #7c5638)\"/><circle cx=\"177.1\" cy=\"57.4\" r=\"1.7\" fill=\"var(--av-village-wood, #7c5638)\"/>",
            "<path d=\"M172.2 55.9Q175.4 54.4 178.6 55.9Z\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
        ),
        // Day 9: Campfire — First Warm Flame
        9 => (
            "<line x1=\"185.5\" y1=\"60.4\" x2=\"194.5\" y2=\"58.2\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><line x1=\"185.5\" y1=\"58.2\" x2=\"194.5\" y2=\"60.4\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>",
            "<g class=\"av-village__flame\"><path d=\"M190 48.5C192.8 52 194.4 54.8 193.5 57.8C192.8 59.5 187.2 59.5 186.5 57.8C185.6 54.8 187.2 52 190 48.5Z\" fill=\"var(--av-village-ember, #f59e0b)\"/><path d=\"M190 52.2C191.5 54.2 192.2 56 191.6 57.6C191 58.6 189 58.6 188.4 57.6C187.8 56 188.5 54.2 190 52.2Z\" fill=\"var(--av-village-glow, #fbbf24)\"/></g>",
            "<circle class=\"av-village__glow\" cx=\"190\" cy=\"55\" r=\"9.5\" fill=\"var(--av-village-glow, #fbbf24)\" opacity=\"0.22\"/>",
        ),
        // Day 10: Campfire — Log Bench, Kettle & Tripod (Fox arrives beside bench)
        10 => (
            "<rect x=\"200.5\" y=\"58.4\" width=\"12.5\" height=\"3.4\" rx=\"1.5\" fill=\"var(--av-village-wood, #7c5638)\"/>",
            "<path d=\"M183.5 61L190 44L196.5 61\" fill=\"none\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.2\" stroke-linecap=\"round\"/><line x1=\"190\" y1=\"44\" x2=\"190\" y2=\"48.2\" stroke=\"var(--av-village-stone, #64748b)\" stroke-width=\"0.9\"/><circle cx=\"190\" cy=\"50.6\" r=\"2.5\" fill=\"var(--av-village-cloak, #2d3a4b)\"/>",
            "<g class=\"av-village__steam\"><path d=\"M188.8 47.4Q187.8 44.5 189.4 42M191.2 47.4Q192.2 44.5 190.6 42\" fill=\"none\" stroke=\"var(--av-village-snow-shade, #cbd5e1)\" stroke-width=\"0.9\" stroke-linecap=\"round\"/></g>",
        ),
        // Day 11: Igloo — Packed Snow Foundation
        11 => (
            "<ellipse cx=\"267\" cy=\"61.4\" rx=\"16.5\" ry=\"1.8\" fill=\"var(--av-village-snow-shade, #cbd5e1)\"/>",
            "<path d=\"M252 61V55.2H282V61Z\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
            "<path d=\"M259 55.2V61M267 55.2V61M275 55.2V61M252 55.2H282\" stroke=\"var(--av-village-snow-shade, #cbd5e1)\" stroke-width=\"0.8\"/>",
        ),
        // Day 12: Igloo — Raising the Dome
        12 => (
            "<path d=\"M252.5 55.2C253.4 49.8 256 46 259.5 44H274.5C278 46 280.6 49.8 281.5 55.2Z\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
            "<path d=\"M254.5 49.5H279.5M261 44V49.5M270 44V49.5M257 49.5V55.2M266 49.5V55.2M275 49.5V55.2\" stroke=\"var(--av-village-snow-shade, #cbd5e1)\" stroke-width=\"0.8\"/>",
            "<path d=\"M274.5 44C278 46 280.6 49.8 281.5 55.2L277 55.2C276.4 50.6 274.4 47 271.5 44Z\" fill=\"var(--av-village-snow-shade, #cbd5e1)\" opacity=\"0.45\"/>",
        ),
        // Day 13: Igloo — Capstone & Entry Tunnel
        13 => (
            "<path d=\"M244 61V54.2C244 50.5 247.5 49 254.5 49.6V61Z\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
            "<path d=\"M259.5 44C261.8 40.5 264.4 39 267 39C269.6 39 272.2 40.5 274.5 44Z\" fill=\"var(--av-village-snow, #e2e8f0)\"/><path d=\"M246.2 61V55.6C246.2 53.5 249.8 53.5 249.8 55.6V61Z\" fill=\"var(--av-village-cloak, #2d3a4b)\"/>",
            "<path d=\"M244.5 54.4C244.5 51.2 248.2 50 253.5 50.4\" fill=\"none\" stroke=\"var(--av-village-snow-shade, #cbd5e1)\" stroke-width=\"0.8\"/>",
        ),
        // Day 14: Igloo — Hearth Glow Inside
        14 => (
            "<path d=\"M246.4 61V55.8C246.4 53.9 249.6 53.9 249.6 55.8V61Z\" fill=\"var(--av-village-ember, #f59e0b)\"/>",
            "<ellipse cx=\"248\" cy=\"61.4\" rx=\"4.5\" ry=\"1.2\" fill=\"var(--av-village-glow, #fbbf24)\" opacity=\"0.45\"/>",
            "<circle class=\"av-village__glow\" cx=\"248\" cy=\"57.5\" r=\"6.2\" fill=\"var(--av-village-glow, #fbbf24)\" opacity=\"0.3\"/>",
        ),
        // Day 15: Ice Pond — Clearing & Digging Hole
        15 => (
            "<ellipse cx=\"330\" cy=\"62.4\" rx=\"21\" ry=\"3.1\" fill=\"var(--av-village-ice, #79acd6)\"/>",
            "<ellipse cx=\"334.5\" cy=\"62\" rx=\"4.4\" ry=\"1.4\" fill=\"var(--av-village-cloak, #2d3a4b)\" stroke=\"var(--av-village-snow, #e2e8f0)\" stroke-width=\"0.7\"/>",
            "<path d=\"M324.5 61.5Q326.8 59.4 329 61.5Z\" fill=\"var(--av-village-snow-shade, #cbd5e1)\"/>",
        ),
        // Day 16: Ice Pond — Stool, Bucket & Rod
        16 => (
            "<path d=\"M315.5 61L316.5 55.5H320.5L321.5 61M315.2 55.5H321.8\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.3\" stroke-linecap=\"round\" fill=\"none\"/>",
            "<polygon points=\"323.5,56.5 327.5,56.5 327,61 324,61\" fill=\"var(--av-village-wood, #7c5638)\"/><line x1=\"323.2\" y1=\"56.5\" x2=\"327.8\" y2=\"56.5\" stroke=\"var(--av-village-stone, #64748b)\" stroke-width=\"0.9\"/>",
            "<path d=\"M319.5 56L334.5 45.2\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.1\" stroke-linecap=\"round\"/>",
        ),
        // Day 17: Ice Pond — Bobber & Winter Catch
        17 => (
            "<line x1=\"334.5\" y1=\"45.2\" x2=\"334.5\" y2=\"60.2\" stroke=\"var(--av-village-snow, #e2e8f0)\" stroke-width=\"0.7\"/>",
            "<g class=\"av-village__bobber\"><circle cx=\"334.5\" cy=\"60.2\" r=\"1.2\" fill=\"var(--av-village-scarf, #c2413b)\"/><path d=\"M333.3 60.2A1.2 1.2 0 0 1 335.7 60.2Z\" fill=\"var(--av-village-snow, #e2e8f0)\"/></g>",
            "<path d=\"M341.5 60.6Q344.2 59.2 346.6 60.6Q344.2 62 341.5 60.6ZM346.4 60.6L348 59.5L348 61.7Z\" fill=\"var(--av-village-cloak, #2d3a4b)\" opacity=\"0.85\"/>",
        ),
        // Day 18: Camp Path — Toboggan Sled & Supply Pack
        18 => (
            "<path d=\"M377.5 61H392.5C395 61 395.8 58.6 394.2 57.6\" fill=\"none\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.5\" stroke-linecap=\"round\"/>",
            "<rect x=\"380\" y=\"54.5\" width=\"11\" height=\"5.6\" rx=\"1.8\" fill=\"var(--av-village-cloak, #2d3a4b)\"/>",
            "<line x1=\"383\" y1=\"54.5\" x2=\"383\" y2=\"60.1\" stroke=\"var(--av-village-scarf, #c2413b)\" stroke-width=\"1\"/><line x1=\"388\" y1=\"54.5\" x2=\"388\" y2=\"60.1\" stroke=\"var(--av-village-scarf, #c2413b)\" stroke-width=\"1\"/>",
        ),
        // Day 19: Camp Path — Village Lantern Posts
        19 => (
            "<path d=\"M361 62V43.5H365M403 62V43.5H399\" fill=\"none\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.5\" stroke-linecap=\"round\"/>",
            "<rect x=\"363.6\" y=\"45.2\" width=\"2.6\" height=\"3.4\" rx=\"0.5\" fill=\"var(--av-village-ember, #f59e0b)\" stroke=\"var(--av-village-cloak, #2d3a4b)\" stroke-width=\"0.6\"/><rect x=\"397.8\" y=\"45.2\" width=\"2.6\" height=\"3.4\" rx=\"0.5\" fill=\"var(--av-village-ember, #f59e0b)\" stroke=\"var(--av-village-cloak, #2d3a4b)\" stroke-width=\"0.6\"/>",
            "<g class=\"av-village__glow\"><circle cx=\"364.9\" cy=\"46.9\" r=\"5.2\" fill=\"var(--av-village-glow, #fbbf24)\" opacity=\"0.32\"/><circle cx=\"399.1\" cy=\"46.9\" r=\"5.2\" fill=\"var(--av-village-glow, #fbbf24)\" opacity=\"0.32\"/></g>",
        ),
        // Day 20: Camp Path — Stepping Stones & Signpost
        20 => (
            "<ellipse cx=\"358\" cy=\"64\" rx=\"2.2\" ry=\"0.9\" fill=\"var(--av-village-stone, #64748b)\"/><ellipse cx=\"366\" cy=\"63.6\" rx=\"2.3\" ry=\"0.9\" fill=\"var(--av-village-stone, #64748b)\"/><ellipse cx=\"376\" cy=\"64.1\" rx=\"2.3\" ry=\"0.9\" fill=\"var(--av-village-stone, #64748b)\"/><ellipse cx=\"386\" cy=\"63.7\" rx=\"2.2\" ry=\"0.9\" fill=\"var(--av-village-stone, #64748b)\"/>",
            "<rect x=\"371\" y=\"47\" width=\"2\" height=\"15\" fill=\"var(--av-village-wood, #7c5638)\"/><polygon points=\"366,48.5 375,48.5 377,50.2 375,51.9 366,51.9\" fill=\"var(--av-village-wood, #7c5638)\"/><polygon points=\"369,53 378,53 378,56.2 369,56.2 367,54.6\" fill=\"var(--av-village-wood, #7c5638)\"/>",
            "<path d=\"M366.5 48.5H375L376.5 49.4H366.5Z\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
        ),
        // Day 21: Timber Shelter — A-Frame Beams
        21 => (
            "<rect x=\"417\" y=\"59.8\" width=\"38\" height=\"2.4\" rx=\"0.8\" fill=\"var(--av-village-wood, #7c5638)\"/>",
            "<path d=\"M418.5 60L436 31.5L453.5 60\" fill=\"none\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"2.4\" stroke-linejoin=\"round\"/><line x1=\"424.5\" y1=\"50\" x2=\"447.5\" y2=\"50\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.6\"/>",
            "<line x1=\"436\" y1=\"32\" x2=\"436\" y2=\"50\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"1.2\"/>",
        ),
        // Day 22: Timber Shelter — Snow Roof & Window
        22 => (
            "<polygon points=\"420.5,60 436,34.5 451.5,60\" fill=\"var(--av-village-wood, #7c5638)\"/><rect x=\"428\" y=\"50.5\" width=\"5.4\" height=\"9.5\" rx=\"0.6\" fill=\"var(--av-village-cloak, #2d3a4b)\"/>",
            "<polygon points=\"415.2,60 436,27.5 456.8,60 452,60 436,34 420,60\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
            "<g class=\"av-village__glow\"><rect x=\"436.8\" y=\"47\" width=\"5.8\" height=\"5.8\" rx=\"0.6\" fill=\"var(--av-village-glow, #fbbf24)\"/><line x1=\"439.7\" y1=\"47\" x2=\"439.7\" y2=\"52.8\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"0.7\"/><line x1=\"436.8\" y1=\"49.9\" x2=\"442.6\" y2=\"49.9\" stroke=\"var(--av-village-wood, #7c5638)\" stroke-width=\"0.7\"/></g>",
        ),
        // Day 23: Timber Shelter — Chimney & Smoke
        23 => (
            "<rect x=\"444\" y=\"31.5\" width=\"5.2\" height=\"9.5\" fill=\"var(--av-village-stone, #64748b)\"/>",
            "<rect x=\"443.2\" y=\"29.8\" width=\"6.8\" height=\"2\" rx=\"0.6\" fill=\"var(--av-village-stone, #64748b)\"/><rect x=\"443.6\" y=\"28.9\" width=\"6\" height=\"1.1\" rx=\"0.5\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
            "<g class=\"av-village__smoke\"><circle cx=\"446.6\" cy=\"25.5\" r=\"1.6\" fill=\"var(--av-village-snow-shade, #cbd5e1)\" opacity=\"0.75\"/><circle cx=\"448.2\" cy=\"21.5\" r=\"2.1\" fill=\"var(--av-village-snow-shade, #cbd5e1)\" opacity=\"0.55\"/><circle cx=\"446.8\" cy=\"16.8\" r=\"2.5\" fill=\"var(--av-village-snow-shade, #cbd5e1)\" opacity=\"0.38\"/></g>",
        ),
        // Day 24: Village Spruce — Warm Starlight
        24 => (
            "<rect x=\"155.8\" y=\"54.5\" width=\"4.4\" height=\"7.5\" fill=\"var(--av-village-wood, #7c5638)\"/>",
            "<polygon points=\"158,13 148.5,26.5 167.5,26.5\" fill=\"var(--av-village-pine, #2f5d50)\"/><polygon points=\"158,21 145.5,36 170.5,36\" fill=\"var(--av-village-pine, #2f5d50)\"/><polygon points=\"158,29.5 142.5,46 173.5,46\" fill=\"var(--av-village-pine, #2f5d50)\"/><polygon points=\"158,39 140,56.5 176,56.5\" fill=\"var(--av-village-pine, #2f5d50)\"/><polygon points=\"158,13 154,19 162,19\" fill=\"var(--av-village-snow, #e2e8f0)\"/>",
            "<g class=\"av-village__glow\"><circle cx=\"155\" cy=\"24\" r=\"1.1\" fill=\"var(--av-village-glow, #fbbf24)\"/><circle cx=\"161.5\" cy=\"32.5\" r=\"1.1\" fill=\"var(--av-village-glow, #fbbf24)\"/><circle cx=\"152.5\" cy=\"40.5\" r=\"1.1\" fill=\"var(--av-village-glow, #fbbf24)\"/><circle cx=\"164\" cy=\"43.5\" r=\"1.1\" fill=\"var(--av-village-glow, #fbbf24)\"/><circle cx=\"149\" cy=\"51.5\" r=\"1.1\" fill=\"var(--av-village-glow, #fbbf24)\"/><circle cx=\"166.5\" cy=\"52.5\" r=\"1.1\" fill=\"var(--av-village-glow, #fbbf24)\"/></g>",
        ),
        // Day 25: Solstice Finale — Crown Star
        25 => (
            "<path d=\"M152 27.5Q158 31 164 27.5M147.5 38Q158 42.5 168.5 38M144.5 48.5Q158 53.5 171.5 48.5\" fill=\"none\" stroke=\"var(--av-village-scarf, #c2413b)\" stroke-width=\"1\" stroke-linecap=\"round\"/>",
            "<polygon points=\"158,4.2 159.3,7.8 163,9.2 159.3,10.6 158,14.2 156.7,10.6 153,9.2 156.7,7.8\" fill=\"var(--av-village-glow, #fbbf24)\"/>",
            "<g class=\"av-village__glow\"><circle cx=\"158\" cy=\"9.2\" r=\"6.2\" fill=\"var(--av-village-glow, #fbbf24)\" opacity=\"0.3\"/><circle cx=\"96\" cy=\"11\" r=\"1\" fill=\"var(--av-village-glow, #fbbf24)\"/><circle cx=\"224\" cy=\"9\" r=\"1.1\" fill=\"var(--av-village-glow, #fbbf24)\"/><circle cx=\"340\" cy=\"12\" r=\"1\" fill=\"var(--av-village-glow, #fbbf24)\"/></g>",
        ),
        _ => ("", "", ""),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn civil_date_and_iso_parsing_validate_leap_years_and_bounds() {
        assert_eq!(civil_from_days(0), (1970, 1, 1));
        assert_eq!(civil_from_days(19_782), (2024, 2, 29));
        assert_eq!(civil_from_days(20_423), (2025, 12, 1));

        assert_eq!(parse_iso_date("2024-02-29"), Some((2024, 2, 29)));
        assert_eq!(parse_iso_date("  2026-12-07 \n"), Some((2026, 12, 7)));
        assert_eq!(parse_iso_date("2025-02-29"), None);
        assert_eq!(parse_iso_date("00/00"), None);
        assert_eq!(parse_iso_date("13/45"), None);
        assert_eq!(parse_iso_date("2026-00-00"), None);
        assert_eq!(parse_iso_date("2026-13-45"), None);
        assert_eq!(parse_iso_date("2026-12-32"), None);
        assert_eq!(parse_iso_date(""), None);

        let today = utc_today_iso();
        assert_eq!(today.len(), 10);
        assert!(parse_iso_date(&today).is_some());
    }

    #[test]
    fn milestones_have_sequential_days_and_safe_stage_bounds() {
        for (idx, m) in VILLAGE_MILESTONES.iter().enumerate() {
            assert_eq!(m.day as usize, idx + 1);
            assert!(
                (20..=460).contains(&m.actor_x),
                "day {} actor_x {} out of bounds",
                m.day,
                m.actor_x
            );
            assert!(
                (20..=460).contains(&m.supply_x),
                "day {} supply_x {} out of bounds",
                m.day,
                m.supply_x
            );
            assert!(!m.label.is_empty());
            assert_ne!(m.action, VillageAction::None);
            assert_ne!(m.action, VillageAction::Rest);
        }
    }

    #[test]
    fn golden_parity_cases_match_spec() {
        // 1. Nov 30 -> PreSeason
        let s1 = village_season_state(Some("2026-11-30"), 1200, 0, None);
        assert_eq!(s1.season, VillageSeason::PreSeason);
        assert_eq!(s1.completed_days, 0);
        assert_eq!(s1.active_day, None);
        assert!(!s1.is_day_complete);
        assert_eq!(s1.progress_pct, 0);
        assert_eq!(s1.action, VillageAction::None);
        assert_eq!(s1.actor_x, 240);
        assert_eq!(
            village_root_class(VillageSurface::Card, &s1, false),
            "av-village av-village--card av-village--pre"
        );
        assert!(village_root_style(&s1, 1200).contains("--av-village-focus-x:50.0%"));

        // 2. Dec 1, elapsed = 0 -> Building(1)
        let s2 = village_season_state(Some("2026-12-01"), 1200, 0, None);
        assert_eq!(s2.season, VillageSeason::Building(1));
        assert_eq!(s2.completed_days, 0);
        assert_eq!(s2.active_day, Some(1));
        assert!(!s2.is_day_complete);
        assert_eq!(s2.progress_pct, 0);
        assert_eq!(s2.action, VillageAction::Walk);
        assert_eq!(s2.actor_x, 240);
        assert_eq!(
            village_root_class(VillageSurface::Card, &s2, false),
            "av-village av-village--card av-village--building av-village--act-walk"
        );

        // 3. Dec 7, elapsed = 600 / 1200 -> Building(7), 50%
        let s3 = village_season_state(Some("2026-12-07"), 1200, 600, None);
        assert_eq!(s3.season, VillageSeason::Building(7));
        assert_eq!(s3.completed_days, 6);
        assert_eq!(s3.active_day, Some(7));
        assert!(!s3.is_day_complete);
        assert_eq!(s3.progress_pct, 50);
        assert_eq!(s3.action, VillageAction::Build);
        assert_eq!(s3.actor_x, 124);
        let style3 = village_root_style(&s3, 1200);
        assert!(style3.contains("--av-village-focus-x:25.8%"), "got {style3}");
        assert!(style3.contains("--av-village-delay:-600s"), "got {style3}");

        // 4. Dec 12, elapsed = 1200 / 1200 -> Building(12) complete
        let s4 = village_season_state(Some("2026-12-12"), 1200, 1200, None);
        assert_eq!(s4.season, VillageSeason::Building(12));
        assert_eq!(s4.completed_days, 12);
        assert_eq!(s4.active_day, Some(12));
        assert!(s4.is_day_complete);
        assert_eq!(s4.progress_pct, 100);
        assert_eq!(s4.action, VillageAction::Rest);
        assert_eq!(s4.actor_x, 206);
        assert_eq!(
            village_root_class(VillageSurface::Card, &s4, false),
            "av-village av-village--card av-village--building av-village--day-done av-village--act-rest"
        );

        // 5. Dec 25, elapsed = 0, Bare -> Building(25)
        let s5 = village_season_state(Some("2026-12-25"), 1200, 0, None);
        assert_eq!(s5.season, VillageSeason::Building(25));
        assert_eq!(s5.completed_days, 24);
        assert_eq!(s5.active_day, Some(25));
        assert_eq!(s5.progress_pct, 0);
        assert_eq!(s5.action, VillageAction::Lantern);
        assert_eq!(s5.actor_x, 158);
        assert_eq!(
            village_root_class(VillageSurface::Bare, &s5, false),
            "av-village av-village--bare av-village--building av-village--act-lantern"
        );

        // 6. Dec 26, Jan 15, Feb 28, Feb 29 (leap) -> WinterComplete
        for d in ["2026-12-26", "2027-01-15", "2027-02-28", "2024-02-29"] {
            let s6 = village_season_state(Some(d), 1200, 0, None);
            assert_eq!(s6.season, VillageSeason::WinterComplete, "date {d}");
            assert_eq!(s6.completed_days, 25);
            assert_eq!(s6.active_day, None);
            assert!(s6.is_day_complete);
            assert_eq!(s6.progress_pct, 100);
            assert_eq!(s6.action, VillageAction::Rest);
            assert_eq!(s6.actor_x, 206);
        }

        // 7. Mar 1 & invalid dates -> safe PreSeason fallback
        for d in ["2026-03-01", "00/00", "13/45", "2025-02-29", ""] {
            let s7 = village_season_state(Some(d), 1200, 500, Some(0.5));
            assert_eq!(s7.season, VillageSeason::PreSeason, "date {d}");
            assert_eq!(s7.completed_days, 0);
            assert_eq!(s7.active_day, None);
            assert!(!s7.is_day_complete);
            assert_eq!(s7.action, VillageAction::None);
        }
    }

    #[test]
    fn progress_pinning_zero_duration_and_early_day_rest_behave_accurately() {
        // progress = 0.98 at work_duration = 20 -> delay_cs = 1960, --av-village-delay:-19.60s, !is_day_complete
        let p98 = village_season_state(Some("2026-12-10"), 20, 0, Some(0.98));
        assert!(!p98.is_day_complete);
        assert!(p98.is_pinned);
        assert_eq!(p98.delay_cs, 1960);
        assert_eq!(p98.effective_elapsed, 19);
        assert_eq!(p98.progress_pct, 98);
        assert_eq!(
            village_root_style(&p98, 20),
            "--av-village-duration:20s;--av-village-delay:-19.60s;--av-village-focus-x:39.6%;--av-village-progress:98%;--av-village-actor-x:39.6%;--av-village-supply-x:46.7%"
        );
        assert_eq!(
            village_root_class(VillageSurface::Card, &p98, true),
            "av-village av-village--card av-village--building av-village--pinned av-village--still av-village--act-build"
        );

        // work_duration = 0 completes immediately
        let zero_dur = village_season_state(Some("2026-12-05"), 0, 0, None);
        assert!(zero_dur.is_day_complete);
        assert_eq!(zero_dur.completed_days, 5);
        assert_eq!(zero_dur.progress_pct, 100);
        assert_eq!(zero_dur.action, VillageAction::Rest);
        // Day < 9 rests at day's site (Snowman x=124), not campfire (206)
        assert_eq!(zero_dur.actor_x, 124);
        assert_eq!(
            village_root_style(&zero_dur, 0),
            "--av-village-duration:0s;--av-village-delay:-0s;--av-village-focus-x:25.8%;--av-village-progress:100%;--av-village-actor-x:25.8%;--av-village-supply-x:25.8%"
        );

        // Non-finite progress is ignored cleanly
        let nan_prog = village_season_state(Some("2026-12-03"), 1200, 300, Some(f32::NAN));
        assert!(!nan_prog.is_pinned);
        assert_eq!(nan_prog.effective_elapsed, 300);
        assert_eq!(nan_prog.progress_pct, 25);
    }

    #[test]
    fn snow_village_builder_and_html_svg_structure() {
        let pre = SnowVillage::new("<p>Pre</p>").date(11, 30).render();
        assert!(pre.starts_with("<div class=\"av-village av-village--card av-village--pre\""));
        assert!(pre.contains("<div class=\"av-village__stage\" aria-hidden=\"true\">"));
        assert!(pre.contains("<svg class=\"av-village__ground\" viewBox=\"0 0 200 10\" preserveAspectRatio=\"none\" focusable=\"false\">"));
        assert!(pre.contains("<div class=\"av-village__viewport\"><svg class=\"av-village__scene\" viewBox=\"0 0 480 68\" preserveAspectRatio=\"xMidYMax meet\" focusable=\"false\">"));
        assert!(!pre.contains("data-supply-dir"));
        assert_eq!(pre.matches("class=\"av-village__day ").count(), 25);
        assert_eq!(pre.matches("av-village__day--future").count(), 25);
        assert_eq!(pre.matches("class=\"av-village__part-base\"").count(), 25);
        assert_eq!(pre.matches("class=\"av-village__part-body\"").count(), 25);
        assert_eq!(pre.matches("class=\"av-village__part-detail\"").count(), 25);
        assert!(!pre.contains("av-village__keeper"));
        assert!(!pre.contains("av-village__fox"));
        assert!(pre.contains("<div class=\"av-village__surface\"><div class=\"av-village__content\"><p>Pre</p></div></div>"));

        let day9 = SnowVillage::new("<span>Warm</span>")
            .surface(VillageSurface::Bare)
            .date_iso("2026-12-09")
            .work_duration(1200)
            .elapsed(600)
            .still(true)
            .persist(false)
            .storage_key("hero")
            .render();
        assert!(day9.contains("av-village--bare"));
        assert!(day9.contains("av-village--still"));
        assert!(!day9.contains("data-supply-dir"));
        assert_eq!(day9.matches("av-village__day--done").count(), 8);
        assert_eq!(day9.matches("av-village__day--active").count(), 1);
        assert_eq!(day9.matches("av-village__day--future").count(), 16);
        assert!(day9.contains("data-day=\"9\""));
        assert!(day9.contains("av-village__keeper"));
        assert!(day9.contains("av-village__keeper-shuttle"));
        assert!(day9.contains("av-village__keeper-body"));
        assert!(day9.contains("av-village__keeper-scarf"));
        assert!(day9.contains("av-village__flame"));
        assert!(!day9.contains("av-village__fox"));

        // Day < 9 resting uses lantern prop at site
        let day5_done = SnowVillage::new("").date(12, 5).work_duration(0).render();
        assert!(day5_done.contains("av-village--day-done av-village--act-rest"));
        assert!(day5_done.contains("av-village__keeper-prop\"><g class=\"av-village__glow\""));

        // Supply direction attribute: emitted only when active Building day has supply_x > actor_x
        let day1_active = SnowVillage::new("").date(12, 1).elapsed(100).render();
        assert!(!day1_active.contains("data-supply-dir"));

        let day7_active = SnowVillage::new("").date(12, 7).elapsed(600).render();
        assert!(day7_active.contains("data-supply-dir=\"right\""));

        let day7_done = SnowVillage::new("").date(12, 7).work_duration(0).render();
        assert!(!day7_done.contains("data-supply-dir"));

        // Day 10 arriving shows fox--arriving
        let day10 = SnowVillage::new("<p>Fox arrives</p>")
            .date(12, 10)
            .progress(0.8)
            .render();
        assert!(day10.contains("av-village--pinned"));
        assert!(day10.contains("av-village__fox av-village__fox--arriving"));
        assert!(day10.contains("av-village__fox-tail"));
        assert!(day10.contains("av-village__steam"));
        assert!(day10.contains("av-village__keeper"));

        // Complete winter has all 25 done, ambient smoke/bobber/glow/steam, solid fox, resting keeper with mug
        let complete = SnowVillage::new("<p>Winter</p>")
            .date(2, 29)
            .render();
        assert!(complete.contains("av-village--complete"));
        assert_eq!(complete.matches("av-village__day--done").count(), 25);
        assert!(complete.contains("class=\"av-village__fox\""));
        assert!(!complete.contains("av-village__fox--arriving"));
        assert!(complete.contains("av-village__smoke"));
        assert!(complete.contains("av-village__bobber"));
        assert!(complete.contains("av-village__glow"));
        assert!(complete.contains("av-village__steam"));
    }
}
