//! `SnowVillage` effect block: a Nordic paper-cut winter village diorama living along
//! the top edge of any wrapped element, advancing across the 25 days of December
//! (`Dec 1`–`Dec 25`) with a pure-CSS live daily build clock and client `localStorage`
//! persistence.

use dioxus::prelude::*;
use std::cell::RefCell;
use std::fmt::Write as _;
use std::rc::Rc;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

static NEXT_VILLAGE_ID: AtomicU64 = AtomicU64::new(1);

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
                    let cs =
                        ((p as f64 * (work_duration as f64) * 100.0).round() as u64).min(max_cs);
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
    let _ = write!(
        out,
        "%;--av-village-progress:{}%;--av-village-actor-x:",
        state.progress_pct
    );
    push_pct_tenths(&mut out, state.actor_x);
    out.push_str("%;--av-village-supply-x:");
    push_pct_tenths(&mut out, state.supply_x);
    out.push('%');
    out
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

fn json_escape_string(input: &str) -> String {
    let mut out = String::with_capacity(input.len() + 2);
    out.push('"');
    for ch in input.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\u{0008}' => out.push_str("\\b"),
            '\u{000C}' => out.push_str("\\f"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            '<' => out.push_str("\\u003c"),
            '>' => out.push_str("\\u003e"),
            '\u{2028}' => out.push_str("\\u2028"),
            '\u{2029}' => out.push_str("\\u2029"),
            c if (c as u32) < 0x20 => {
                let _ = write!(out, "\\u{:04x}", c as u32);
            }
            c => out.push(c),
        }
    }
    out.push('"');
    out
}

fn build_client_eval_script(
    instance_id: &str,
    full_storage_key: &str,
    pinned_date: Option<&str>,
    work_duration: u32,
    seed_elapsed: u32,
    hydrate_storage: bool,
    can_persist: bool,
    is_controlled: bool,
    still: bool,
    seek_changed: bool,
) -> String {
    let instance_id_js = json_escape_string(instance_id);
    let key_js = json_escape_string(full_storage_key);
    let date_js = match pinned_date {
        Some(d) => json_escape_string(d),
        None => String::from("null"),
    };
    let hydrate_js = if hydrate_storage { "true" } else { "false" };
    let persist_js = if can_persist { "true" } else { "false" };
    let controlled_js = if is_controlled { "true" } else { "false" };
    let still_js = if still { "true" } else { "false" };
    let seek_changed_js = if seek_changed { "true" } else { "false" };

    format!(
        r#"(async function() {{
  const instanceId = {instance_id_js};
  const storageKey = {key_js};
  const pinnedDate = {date_js};
  const workDuration = {work_duration};
  const hydrateStorage = {hydrate_js};
  const canPersist = {persist_js};
  const isControlled = {controlled_js};
  const still = {still_js};
  const seekChanged = {seek_changed_js};
  let currentElapsed = Math.min(workDuration, {seed_elapsed});

  const restartAnimations = () => {{
    if (typeof document === "undefined") return;
    const roots = document.querySelectorAll("[data-av-village-id]");
    let root = null;
    for (const cand of roots) {{
      if (cand.getAttribute("data-av-village-id") === instanceId) {{
        root = cand;
        break;
      }}
    }}
    if (!root) return;
    const targets = root.querySelectorAll(
      ".av-village__day--active > *, .av-village__fox--arriving, .av-village__keeper-shuttle, .av-village__keeper-body"
    );
    if (!targets.length) return;
    for (const el of targets) {{
      el.style.animation = "none";
    }}
    void root.getBoundingClientRect();
    for (const el of targets) {{
      el.style.animation = "";
    }}
  }};

  const localTodayIso = () => {{
    const now = new Date();
    const y = String(now.getFullYear()).padStart(4, "0");
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${{y}}-${{m}}-${{d}}`;
  }};

  const isBuildingDate = (iso) => {{
    if (typeof iso !== "string") return false;
    const trimmed = iso.replace(/^[ \t\n\f\r]+|[ \t\n\f\r]+$/g, "");
    const m = /^([0-9]{{4}})-([0-9]{{2}})-([0-9]{{2}})$/.exec(trimmed);
    if (!m) return false;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (y < 1 || y > 9999 || mo < 1 || mo > 12) return false;
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const maxDay = mo === 2 ? (leap ? 29 : 28) : [4, 6, 9, 11].includes(mo) ? 30 : 31;
    if (d < 1 || d > maxDay) return false;
    return mo === 12 && d >= 1 && d <= 25;
  }};

  const readStored = (todayIso) => {{
    try {{
      if (typeof window === "undefined" || !window.localStorage) return 0;
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return 0;
      if (parsed.date !== todayIso || typeof parsed.elapsed !== "number" || !Number.isFinite(parsed.elapsed) || parsed.elapsed < 0) {{
        return 0;
      }}
      return Math.min(workDuration, Math.floor(parsed.elapsed));
    }} catch (_err) {{
      return 0;
    }}
  }};

  const writeStored = (todayIso, val) => {{
    if (workDuration <= 0) return;
    try {{
      if (typeof window === "undefined" || !window.localStorage) return;
      window.localStorage.setItem(storageKey, JSON.stringify({{
        date: todayIso,
        elapsed: Math.max(0, Math.floor(val)),
      }}));
    }} catch (_err) {{}}
  }};

  let todayIso = localTodayIso();
  let reducedMotion = typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? Boolean(window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    : false;
  let visible = typeof document !== "undefined" ? document.visibilityState === "visible" : true;
  let isBuilding = isBuildingDate(pinnedDate !== null ? pinnedDate : todayIso);

  if (canPersist && hydrateStorage) {{
    currentElapsed = readStored(todayIso);
  }}

  const emitState = (syncAnim) => {{
    dioxus.send([todayIso, reducedMotion, currentElapsed, Boolean(syncAnim)]);
  }};

  const initialSyncAnim = seekChanged || (canPersist && hydrateStorage && currentElapsed > 0);
  emitState(initialSyncAnim);

  const flush = () => {{
    if (canPersist && isBuilding && workDuration > 0) {{
      writeStored(todayIso, currentElapsed);
    }}
  }};

  let intervalId = null;
  const syncTicker = () => {{
    const shouldTick = isBuilding && !isControlled && !still && !reducedMotion && visible && currentElapsed < workDuration;
    if (shouldTick && intervalId === null) {{
      intervalId = setInterval(() => {{
        if (typeof document !== "undefined" && document.visibilityState !== "visible") {{
          return;
        }}
        if (currentElapsed >= workDuration) {{
          clearInterval(intervalId);
          intervalId = null;
          return;
        }}
        currentElapsed = Math.min(workDuration, currentElapsed + 1);
        emitState(false);
        if (canPersist && isBuilding && workDuration > 0 && (currentElapsed % 5 === 0 || currentElapsed === workDuration)) {{
          writeStored(todayIso, currentElapsed);
        }}
        if (currentElapsed >= workDuration) {{
          clearInterval(intervalId);
          intervalId = null;
        }}
      }}, 1000);
    }} else if (!shouldTick && intervalId !== null) {{
      clearInterval(intervalId);
      intervalId = null;
    }}
  }};

  const onVisibilityChange = () => {{
    if (typeof document === "undefined") return;
    visible = document.visibilityState === "visible";
    if (!visible) {{
      flush();
    }} else {{
      if (pinnedDate === null) {{
        const nowIso = localTodayIso();
        if (nowIso !== todayIso) {{
          todayIso = nowIso;
          currentElapsed = 0;
          isBuilding = isBuildingDate(todayIso);
        }}
      }}
      emitState(true);
    }}
    syncTicker();
  }};

  const onPageHide = () => {{
    flush();
  }};

  const mql = typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  const onMotionChange = (ev) => {{
    reducedMotion = Boolean(ev.matches);
    emitState(false);
    syncTicker();
  }};

  if (typeof document !== "undefined") {{
    document.addEventListener("visibilitychange", onVisibilityChange);
  }}
  if (typeof window !== "undefined") {{
    window.addEventListener("pagehide", onPageHide);
  }}
  if (mql && typeof mql.addEventListener === "function") {{
    mql.addEventListener("change", onMotionChange);
  }}

  syncTicker();

  try {{
    while (true) {{
      const cmd = await dioxus.recv();
      if (cmd === "stop" || cmd === undefined || cmd === null) {{
        break;
      }}
      if (cmd === "restart") {{
        restartAnimations();
      }}
    }}
  }} catch (_err) {{}}

  flush();
  if (intervalId !== null) {{
    clearInterval(intervalId);
    intervalId = null;
  }}
  if (typeof document !== "undefined") {{
    document.removeEventListener("visibilitychange", onVisibilityChange);
  }}
  if (typeof window !== "undefined") {{
    window.removeEventListener("pagehide", onPageHide);
  }}
  if (mql && typeof mql.removeEventListener === "function") {{
    mql.removeEventListener("change", onMotionChange);
  }}
}})()"#
    )
}

fn render_day_layers(day: u8) -> Element {
    match day {
        1 => rsx! {
            g { class: "av-village__part-base",
                ellipse { cx: "224", cy: "64", rx: "1.7", ry: "0.8", fill: "var(--av-village-snow-shade, #cbd5e1)" }
                ellipse { cx: "229", cy: "63.3", rx: "1.7", ry: "0.8", fill: "var(--av-village-snow-shade, #cbd5e1)" }
                ellipse { cx: "234", cy: "63.9", rx: "1.7", ry: "0.8", fill: "var(--av-village-snow-shade, #cbd5e1)" }
            }
            g { class: "av-village__part-body",
                rect { x: "239", y: "50", width: "2.2", height: "12.2", rx: "0.6", fill: "var(--av-village-wood, #7c5638)" }
            }
            g { class: "av-village__part-detail",
                path { d: "M236.5 52H245.5L248 53.8L245.5 55.6H236.5Z", fill: "var(--av-village-wood, #7c5638)" }
                path { d: "M238.5 50.2Q240 48.8 241.6 50.2Z", fill: "var(--av-village-snow, #e2e8f0)" }
            }
        },
        2 => rsx! {
            g { class: "av-village__part-base",
                rect { x: "42.8", y: "56.5", width: "2.4", height: "5.5", fill: "var(--av-village-wood, #7c5638)" }
            }
            g { class: "av-village__part-body",
                polygon { points: "44,40 36.5,50.5 51.5,50.5", fill: "var(--av-village-pine, #2f5d50)" }
                polygon { points: "44,46.5 34.5,57.5 53.5,57.5", fill: "var(--av-village-pine, #2f5d50)" }
            }
            g { class: "av-village__part-detail",
                polygon { points: "44,40 40.8,44.5 47.2,44.5", fill: "var(--av-village-snow, #e2e8f0)" }
                polygon { points: "44,46.5 40.2,50.5 47.8,50.5", fill: "var(--av-village-snow, #e2e8f0)" }
            }
        },
        3 => rsx! {
            g { class: "av-village__part-base",
                rect { x: "62.2", y: "55", width: "3.6", height: "7", fill: "var(--av-village-wood, #7c5638)" }
            }
            g { class: "av-village__part-body",
                polygon { points: "64,22 55.5,35.5 72.5,35.5", fill: "var(--av-village-pine, #2f5d50)" }
                polygon { points: "64,30.5 52.5,46 75.5,46", fill: "var(--av-village-pine, #2f5d50)" }
                polygon { points: "64,40 50,56.5 78,56.5", fill: "var(--av-village-pine, #2f5d50)" }
            }
            g { class: "av-village__part-detail",
                polygon { points: "64,22 60,28.5 68,28.5", fill: "var(--av-village-snow, #e2e8f0)" }
                polygon { points: "64,30.5 59.5,36 68.5,36", fill: "var(--av-village-snow, #e2e8f0)" }
                polygon { points: "64,40 59,46 69,46", fill: "var(--av-village-snow, #e2e8f0)" }
            }
        },
        4 => rsx! {
            g { class: "av-village__part-base",
                rect { x: "82.4", y: "56", width: "2.6", height: "6", fill: "var(--av-village-wood, #7c5638)" }
                rect { x: "29", y: "53.5", width: "2.2", height: "8.5", fill: "var(--av-village-wood, #7c5638)" }
                rect { x: "54", y: "53.5", width: "2.2", height: "8.5", fill: "var(--av-village-wood, #7c5638)" }
                rect { x: "92", y: "53.5", width: "2.2", height: "8.5", fill: "var(--av-village-wood, #7c5638)" }
            }
            g { class: "av-village__part-body",
                polygon { points: "83.7,31.5 75.5,44 92,44", fill: "var(--av-village-pine, #2f5d50)" }
                polygon { points: "83.7,40.5 73.5,56 94,56", fill: "var(--av-village-pine, #2f5d50)" }
                rect { x: "28", y: "55", width: "67", height: "1.6", rx: "0.6", fill: "var(--av-village-wood, #7c5638)" }
                rect { x: "28", y: "58.2", width: "67", height: "1.6", rx: "0.6", fill: "var(--av-village-wood, #7c5638)" }
            }
            g { class: "av-village__part-detail",
                polygon { points: "83.7,31.5 80.2,37 87.2,37", fill: "var(--av-village-snow, #e2e8f0)" }
                rect { x: "29", y: "54.4", width: "65", height: "0.8", rx: "0.4", fill: "var(--av-village-snow, #e2e8f0)" }
            }
        },
        5 => rsx! {
            g { class: "av-village__part-base",
                ellipse { cx: "124", cy: "61.5", rx: "8.2", ry: "1.9", fill: "var(--av-village-snow-shade, #cbd5e1)" }
            }
            g { class: "av-village__part-body",
                circle { cx: "124", cy: "55.5", r: "6.6", fill: "var(--av-village-snow, #e2e8f0)" }
            }
            g { class: "av-village__part-detail",
                path { d: "M127.5 50.5A6.6 6.6 0 0 1 124 62.1A5.4 6.2 0 0 0 127.5 50.5Z", fill: "var(--av-village-snow-shade, #cbd5e1)", opacity: "0.55" }
            }
        },
        6 => rsx! {
            g { class: "av-village__part-base",
                ellipse { cx: "124", cy: "49.6", rx: "4.8", ry: "1.2", fill: "var(--av-village-snow-shade, #cbd5e1)" }
            }
            g { class: "av-village__part-body",
                circle { cx: "124", cy: "45.8", r: "4.8", fill: "var(--av-village-snow, #e2e8f0)" }
                circle { cx: "124", cy: "38.2", r: "3.3", fill: "var(--av-village-snow, #e2e8f0)" }
            }
            g { class: "av-village__part-detail",
                path { d: "M126.8 42A4.8 4.8 0 0 1 124 50.6A4 4.5 0 0 0 126.8 42Z", fill: "var(--av-village-snow-shade, #cbd5e1)", opacity: "0.5" }
            }
        },
        7 => rsx! {
            g { class: "av-village__part-base",
                path {
                    d: "M119.5 45L113.5 41.2M115.6 42.5L114.2 39.8M128.5 45L134.5 41.2M132.4 42.5L133.8 39.8",
                    stroke: "var(--av-village-wood, #7c5638)",
                    stroke_width: "1.1",
                    stroke_linecap: "round",
                }
            }
            g { class: "av-village__part-body",
                rect { x: "120.4", y: "40.5", width: "7.2", height: "2.1", rx: "1", fill: "var(--av-village-scarf, #c2413b)" }
                path { d: "M125.2 42.2L129 46.2L126.8 46.8L124 42.4Z", fill: "var(--av-village-scarf, #c2413b)" }
                path { d: "M120.5 35.8C120.8 32.5 127.2 32.5 127.5 35.8Z", fill: "var(--av-village-cloak, #2d3a4b)" }
                rect { x: "119.8", y: "35.2", width: "8.4", height: "1.4", rx: "0.7", fill: "var(--av-village-scarf, #c2413b)" }
            }
            g { class: "av-village__part-detail",
                circle { cx: "122.7", cy: "37.8", r: "0.55", fill: "var(--av-village-stone, #64748b)" }
                circle { cx: "125.3", cy: "37.8", r: "0.55", fill: "var(--av-village-stone, #64748b)" }
                polygon { points: "124,38.4 126.2,39 124,39.4", fill: "var(--av-village-ember, #f59e0b)" }
                circle { cx: "124", cy: "44.5", r: "0.6", fill: "var(--av-village-stone, #64748b)" }
                circle { cx: "124", cy: "47.2", r: "0.6", fill: "var(--av-village-stone, #64748b)" }
            }
        },
        8 => rsx! {
            g { class: "av-village__part-base",
                circle { cx: "184.5", cy: "61", r: "1.7", fill: "var(--av-village-stone, #64748b)" }
                circle { cx: "188", cy: "61.5", r: "1.8", fill: "var(--av-village-stone, #64748b)" }
                circle { cx: "191.8", cy: "61.5", r: "1.8", fill: "var(--av-village-stone, #64748b)" }
                circle { cx: "195.4", cy: "61", r: "1.7", fill: "var(--av-village-stone, #64748b)" }
            }
            g { class: "av-village__part-body",
                circle { cx: "172", cy: "60.2", r: "1.7", fill: "var(--av-village-wood, #7c5638)" }
                circle { cx: "175.4", cy: "60.2", r: "1.7", fill: "var(--av-village-wood, #7c5638)" }
                circle { cx: "178.8", cy: "60.2", r: "1.7", fill: "var(--av-village-wood, #7c5638)" }
                circle { cx: "173.7", cy: "57.4", r: "1.7", fill: "var(--av-village-wood, #7c5638)" }
                circle { cx: "177.1", cy: "57.4", r: "1.7", fill: "var(--av-village-wood, #7c5638)" }
            }
            g { class: "av-village__part-detail",
                path { d: "M172.2 55.9Q175.4 54.4 178.6 55.9Z", fill: "var(--av-village-snow, #e2e8f0)" }
            }
        },
        9 => rsx! {
            g { class: "av-village__part-base",
                line { x1: "185.5", y1: "60.4", x2: "194.5", y2: "58.2", stroke: "var(--av-village-wood, #7c5638)", stroke_width: "1.6", stroke_linecap: "round" }
                line { x1: "185.5", y1: "58.2", x2: "194.5", y2: "60.4", stroke: "var(--av-village-wood, #7c5638)", stroke_width: "1.6", stroke_linecap: "round" }
            }
            g { class: "av-village__part-body",
                g { class: "av-village__flame",
                    path { d: "M190 48.5C192.8 52 194.4 54.8 193.5 57.8C192.8 59.5 187.2 59.5 186.5 57.8C185.6 54.8 187.2 52 190 48.5Z", fill: "var(--av-village-ember, #f59e0b)" }
                    path { d: "M190 52.2C191.5 54.2 192.2 56 191.6 57.6C191 58.6 189 58.6 188.4 57.6C187.8 56 188.5 54.2 190 52.2Z", fill: "var(--av-village-glow, #fbbf24)" }
                }
            }
            g { class: "av-village__part-detail",
                circle { class: "av-village__glow", cx: "190", cy: "55", r: "9.5", fill: "var(--av-village-glow, #fbbf24)", opacity: "0.22" }
            }
        },
        10 => rsx! {
            g { class: "av-village__part-base",
                rect { x: "200.5", y: "58.4", width: "12.5", height: "3.4", rx: "1.5", fill: "var(--av-village-wood, #7c5638)" }
            }
            g { class: "av-village__part-body",
                path { d: "M183.5 61L190 44L196.5 61", fill: "none", stroke: "var(--av-village-wood, #7c5638)", stroke_width: "1.2", stroke_linecap: "round" }
                line { x1: "190", y1: "44", x2: "190", y2: "48.2", stroke: "var(--av-village-stone, #64748b)", stroke_width: "0.9" }
                circle { cx: "190", cy: "50.6", r: "2.5", fill: "var(--av-village-cloak, #2d3a4b)" }
            }
            g { class: "av-village__part-detail",
                g { class: "av-village__steam",
                    path {
                        d: "M188.8 47.4Q187.8 44.5 189.4 42M191.2 47.4Q192.2 44.5 190.6 42",
                        fill: "none",
                        stroke: "var(--av-village-snow-shade, #cbd5e1)",
                        stroke_width: "0.9",
                        stroke_linecap: "round",
                    }
                }
            }
        },
        11 => rsx! {
            g { class: "av-village__part-base",
                ellipse { cx: "267", cy: "61.4", rx: "16.5", ry: "1.8", fill: "var(--av-village-snow-shade, #cbd5e1)" }
            }
            g { class: "av-village__part-body",
                path { d: "M252 61V55.2H282V61Z", fill: "var(--av-village-snow, #e2e8f0)" }
            }
            g { class: "av-village__part-detail",
                path { d: "M259 55.2V61M267 55.2V61M275 55.2V61M252 55.2H282", stroke: "var(--av-village-snow-shade, #cbd5e1)", stroke_width: "0.8" }
            }
        },
        12 => rsx! {
            g { class: "av-village__part-base",
                path { d: "M252.5 55.2C253.4 49.8 256 46 259.5 44H274.5C278 46 280.6 49.8 281.5 55.2Z", fill: "var(--av-village-snow, #e2e8f0)" }
            }
            g { class: "av-village__part-body",
                path {
                    d: "M254.5 49.5H279.5M261 44V49.5M270 44V49.5M257 49.5V55.2M266 49.5V55.2M275 49.5V55.2",
                    stroke: "var(--av-village-snow-shade, #cbd5e1)",
                    stroke_width: "0.8",
                }
            }
            g { class: "av-village__part-detail",
                path { d: "M274.5 44C278 46 280.6 49.8 281.5 55.2L277 55.2C276.4 50.6 274.4 47 271.5 44Z", fill: "var(--av-village-snow-shade, #cbd5e1)", opacity: "0.45" }
            }
        },
        13 => rsx! {
            g { class: "av-village__part-base",
                path { d: "M244 61V54.2C244 50.5 247.5 49 254.5 49.6V61Z", fill: "var(--av-village-snow, #e2e8f0)" }
            }
            g { class: "av-village__part-body",
                path { d: "M259.5 44C261.8 40.5 264.4 39 267 39C269.6 39 272.2 40.5 274.5 44Z", fill: "var(--av-village-snow, #e2e8f0)" }
                path { d: "M246.2 61V55.6C246.2 53.5 249.8 53.5 249.8 55.6V61Z", fill: "var(--av-village-cloak, #2d3a4b)" }
            }
            g { class: "av-village__part-detail",
                path { d: "M244.5 54.4C244.5 51.2 248.2 50 253.5 50.4", fill: "none", stroke: "var(--av-village-snow-shade, #cbd5e1)", stroke_width: "0.8" }
            }
        },
        14 => rsx! {
            g { class: "av-village__part-base",
                path { d: "M246.4 61V55.8C246.4 53.9 249.6 53.9 249.6 55.8V61Z", fill: "var(--av-village-ember, #f59e0b)" }
            }
            g { class: "av-village__part-body",
                ellipse { cx: "248", cy: "61.4", rx: "4.5", ry: "1.2", fill: "var(--av-village-glow, #fbbf24)", opacity: "0.45" }
            }
            g { class: "av-village__part-detail",
                circle { class: "av-village__glow", cx: "248", cy: "57.5", r: "6.2", fill: "var(--av-village-glow, #fbbf24)", opacity: "0.3" }
            }
        },
        15 => rsx! {
            g { class: "av-village__part-base",
                ellipse { cx: "330", cy: "62.4", rx: "21", ry: "3.1", fill: "var(--av-village-ice, #79acd6)" }
            }
            g { class: "av-village__part-body",
                ellipse { cx: "334.5", cy: "62", rx: "4.4", ry: "1.4", fill: "var(--av-village-cloak, #2d3a4b)", stroke: "var(--av-village-snow, #e2e8f0)", stroke_width: "0.7" }
            }
            g { class: "av-village__part-detail",
                path { d: "M324.5 61.5Q326.8 59.4 329 61.5Z", fill: "var(--av-village-snow-shade, #cbd5e1)" }
            }
        },
        16 => rsx! {
            g { class: "av-village__part-base",
                path {
                    d: "M315.5 61L316.5 55.5H320.5L321.5 61M315.2 55.5H321.8",
                    stroke: "var(--av-village-wood, #7c5638)",
                    stroke_width: "1.3",
                    stroke_linecap: "round",
                    fill: "none",
                }
            }
            g { class: "av-village__part-body",
                polygon { points: "323.5,56.5 327.5,56.5 327,61 324,61", fill: "var(--av-village-wood, #7c5638)" }
                line { x1: "323.2", y1: "56.5", x2: "327.8", y2: "56.5", stroke: "var(--av-village-stone, #64748b)", stroke_width: "0.9" }
            }
            g { class: "av-village__part-detail",
                path { d: "M319.5 56L334.5 45.2", stroke: "var(--av-village-wood, #7c5638)", stroke_width: "1.1", stroke_linecap: "round" }
            }
        },
        17 => rsx! {
            g { class: "av-village__part-base",
                line { x1: "334.5", y1: "45.2", x2: "334.5", y2: "60.2", stroke: "var(--av-village-snow, #e2e8f0)", stroke_width: "0.7" }
            }
            g { class: "av-village__part-body",
                g { class: "av-village__bobber",
                    circle { cx: "334.5", cy: "60.2", r: "1.2", fill: "var(--av-village-scarf, #c2413b)" }
                    path { d: "M333.3 60.2A1.2 1.2 0 0 1 335.7 60.2Z", fill: "var(--av-village-snow, #e2e8f0)" }
                }
            }
            g { class: "av-village__part-detail",
                path { d: "M341.5 60.6Q344.2 59.2 346.6 60.6Q344.2 62 341.5 60.6ZM346.4 60.6L348 59.5L348 61.7Z", fill: "var(--av-village-cloak, #2d3a4b)", opacity: "0.85" }
            }
        },
        18 => rsx! {
            g { class: "av-village__part-base",
                path {
                    d: "M377.5 61H392.5C395 61 395.8 58.6 394.2 57.6",
                    fill: "none",
                    stroke: "var(--av-village-wood, #7c5638)",
                    stroke_width: "1.5",
                    stroke_linecap: "round",
                }
            }
            g { class: "av-village__part-body",
                rect { x: "380", y: "54.5", width: "11", height: "5.6", rx: "1.8", fill: "var(--av-village-cloak, #2d3a4b)" }
            }
            g { class: "av-village__part-detail",
                line { x1: "383", y1: "54.5", x2: "383", y2: "60.1", stroke: "var(--av-village-scarf, #c2413b)", stroke_width: "1" }
                line { x1: "388", y1: "54.5", x2: "388", y2: "60.1", stroke: "var(--av-village-scarf, #c2413b)", stroke_width: "1" }
            }
        },
        19 => rsx! {
            g { class: "av-village__part-base",
                path {
                    d: "M361 62V43.5H365M403 62V43.5H399",
                    fill: "none",
                    stroke: "var(--av-village-wood, #7c5638)",
                    stroke_width: "1.5",
                    stroke_linecap: "round",
                }
            }
            g { class: "av-village__part-body",
                rect {
                    x: "363.6",
                    y: "45.2",
                    width: "2.6",
                    height: "3.4",
                    rx: "0.5",
                    fill: "var(--av-village-ember, #f59e0b)",
                    stroke: "var(--av-village-cloak, #2d3a4b)",
                    stroke_width: "0.6",
                }
                rect {
                    x: "397.8",
                    y: "45.2",
                    width: "2.6",
                    height: "3.4",
                    rx: "0.5",
                    fill: "var(--av-village-ember, #f59e0b)",
                    stroke: "var(--av-village-cloak, #2d3a4b)",
                    stroke_width: "0.6",
                }
            }
            g { class: "av-village__part-detail",
                g { class: "av-village__glow",
                    circle { cx: "364.9", cy: "46.9", r: "5.2", fill: "var(--av-village-glow, #fbbf24)", opacity: "0.32" }
                    circle { cx: "399.1", cy: "46.9", r: "5.2", fill: "var(--av-village-glow, #fbbf24)", opacity: "0.32" }
                }
            }
        },
        20 => rsx! {
            g { class: "av-village__part-base",
                ellipse { cx: "358", cy: "64", rx: "2.2", ry: "0.9", fill: "var(--av-village-stone, #64748b)" }
                ellipse { cx: "366", cy: "63.6", rx: "2.3", ry: "0.9", fill: "var(--av-village-stone, #64748b)" }
                ellipse { cx: "376", cy: "64.1", rx: "2.3", ry: "0.9", fill: "var(--av-village-stone, #64748b)" }
                ellipse { cx: "386", cy: "63.7", rx: "2.2", ry: "0.9", fill: "var(--av-village-stone, #64748b)" }
            }
            g { class: "av-village__part-body",
                rect { x: "371", y: "47", width: "2", height: "15", fill: "var(--av-village-wood, #7c5638)" }
                polygon { points: "366,48.5 375,48.5 377,50.2 375,51.9 366,51.9", fill: "var(--av-village-wood, #7c5638)" }
                polygon { points: "369,53 378,53 378,56.2 369,56.2 367,54.6", fill: "var(--av-village-wood, #7c5638)" }
            }
            g { class: "av-village__part-detail",
                path { d: "M366.5 48.5H375L376.5 49.4H366.5Z", fill: "var(--av-village-snow, #e2e8f0)" }
            }
        },
        21 => rsx! {
            g { class: "av-village__part-base",
                rect { x: "417", y: "59.8", width: "38", height: "2.4", rx: "0.8", fill: "var(--av-village-wood, #7c5638)" }
            }
            g { class: "av-village__part-body",
                path {
                    d: "M418.5 60L436 31.5L453.5 60",
                    fill: "none",
                    stroke: "var(--av-village-wood, #7c5638)",
                    stroke_width: "2.4",
                    stroke_linejoin: "round",
                }
                line { x1: "424.5", y1: "50", x2: "447.5", y2: "50", stroke: "var(--av-village-wood, #7c5638)", stroke_width: "1.6" }
            }
            g { class: "av-village__part-detail",
                line { x1: "436", y1: "32", x2: "436", y2: "50", stroke: "var(--av-village-wood, #7c5638)", stroke_width: "1.2" }
            }
        },
        22 => rsx! {
            g { class: "av-village__part-base",
                polygon { points: "420.5,60 436,34.5 451.5,60", fill: "var(--av-village-wood, #7c5638)" }
                rect { x: "428", y: "50.5", width: "5.4", height: "9.5", rx: "0.6", fill: "var(--av-village-cloak, #2d3a4b)" }
            }
            g { class: "av-village__part-body",
                polygon { points: "415.2,60 436,27.5 456.8,60 452,60 436,34 420,60", fill: "var(--av-village-snow, #e2e8f0)" }
            }
            g { class: "av-village__part-detail",
                g { class: "av-village__glow",
                    rect { x: "436.8", y: "47", width: "5.8", height: "5.8", rx: "0.6", fill: "var(--av-village-glow, #fbbf24)" }
                    line { x1: "439.7", y1: "47", x2: "439.7", y2: "52.8", stroke: "var(--av-village-wood, #7c5638)", stroke_width: "0.7" }
                    line { x1: "436.8", y1: "49.9", x2: "442.6", y2: "49.9", stroke: "var(--av-village-wood, #7c5638)", stroke_width: "0.7" }
                }
            }
        },
        23 => rsx! {
            g { class: "av-village__part-base",
                rect { x: "444", y: "31.5", width: "5.2", height: "9.5", fill: "var(--av-village-stone, #64748b)" }
            }
            g { class: "av-village__part-body",
                rect { x: "443.2", y: "29.8", width: "6.8", height: "2", rx: "0.6", fill: "var(--av-village-stone, #64748b)" }
                rect { x: "443.6", y: "28.9", width: "6", height: "1.1", rx: "0.5", fill: "var(--av-village-snow, #e2e8f0)" }
            }
            g { class: "av-village__part-detail",
                g { class: "av-village__smoke",
                    circle { cx: "446.6", cy: "25.5", r: "1.6", fill: "var(--av-village-snow-shade, #cbd5e1)", opacity: "0.75" }
                    circle { cx: "448.2", cy: "21.5", r: "2.1", fill: "var(--av-village-snow-shade, #cbd5e1)", opacity: "0.55" }
                    circle { cx: "446.8", cy: "16.8", r: "2.5", fill: "var(--av-village-snow-shade, #cbd5e1)", opacity: "0.38" }
                }
            }
        },
        24 => rsx! {
            g { class: "av-village__part-base",
                rect { x: "155.8", y: "54.5", width: "4.4", height: "7.5", fill: "var(--av-village-wood, #7c5638)" }
            }
            g { class: "av-village__part-body",
                polygon { points: "158,13 148.5,26.5 167.5,26.5", fill: "var(--av-village-pine, #2f5d50)" }
                polygon { points: "158,21 145.5,36 170.5,36", fill: "var(--av-village-pine, #2f5d50)" }
                polygon { points: "158,29.5 142.5,46 173.5,46", fill: "var(--av-village-pine, #2f5d50)" }
                polygon { points: "158,39 140,56.5 176,56.5", fill: "var(--av-village-pine, #2f5d50)" }
                polygon { points: "158,13 154,19 162,19", fill: "var(--av-village-snow, #e2e8f0)" }
            }
            g { class: "av-village__part-detail",
                g { class: "av-village__glow",
                    circle { cx: "155", cy: "24", r: "1.1", fill: "var(--av-village-glow, #fbbf24)" }
                    circle { cx: "161.5", cy: "32.5", r: "1.1", fill: "var(--av-village-glow, #fbbf24)" }
                    circle { cx: "152.5", cy: "40.5", r: "1.1", fill: "var(--av-village-glow, #fbbf24)" }
                    circle { cx: "164", cy: "43.5", r: "1.1", fill: "var(--av-village-glow, #fbbf24)" }
                    circle { cx: "149", cy: "51.5", r: "1.1", fill: "var(--av-village-glow, #fbbf24)" }
                    circle { cx: "166.5", cy: "52.5", r: "1.1", fill: "var(--av-village-glow, #fbbf24)" }
                }
            }
        },
        25 => rsx! {
            g { class: "av-village__part-base",
                path {
                    d: "M152 27.5Q158 31 164 27.5M147.5 38Q158 42.5 168.5 38M144.5 48.5Q158 53.5 171.5 48.5",
                    fill: "none",
                    stroke: "var(--av-village-scarf, #c2413b)",
                    stroke_width: "1",
                    stroke_linecap: "round",
                }
            }
            g { class: "av-village__part-body",
                polygon {
                    points: "158,4.2 159.3,7.8 163,9.2 159.3,10.6 158,14.2 156.7,10.6 153,9.2 156.7,7.8",
                    fill: "var(--av-village-glow, #fbbf24)",
                }
            }
            g { class: "av-village__part-detail",
                g { class: "av-village__glow",
                    circle { cx: "158", cy: "9.2", r: "6.2", fill: "var(--av-village-glow, #fbbf24)", opacity: "0.3" }
                    circle { cx: "96", cy: "11", r: "1", fill: "var(--av-village-glow, #fbbf24)" }
                    circle { cx: "224", cy: "9", r: "1.1", fill: "var(--av-village-glow, #fbbf24)" }
                    circle { cx: "340", cy: "12", r: "1", fill: "var(--av-village-glow, #fbbf24)" }
                }
            }
        },
        _ => rsx! {
            g { class: "av-village__part-base" }
            g { class: "av-village__part-body" }
            g { class: "av-village__part-detail" }
        },
    }
}

fn render_keeper_prop(action: VillageAction, active_day: Option<u8>) -> Element {
    match action {
        VillageAction::None => rsx! {},
        VillageAction::Walk => rsx! {
            line {
                x1: "3.8",
                y1: "50",
                x2: "5.2",
                y2: "62",
                stroke: "var(--av-village-wood, #7c5638)",
                stroke_width: "1.2",
                stroke_linecap: "round",
            }
        },
        VillageAction::Build => rsx! {
            path {
                d: "M3.2 54.5L6.2 52.5M5.2 51.2L7.2 53.6",
                stroke: "var(--av-village-wood, #7c5638)",
                stroke_width: "1.3",
                stroke_linecap: "round",
            }
        },
        VillageAction::Roll => rsx! {
            circle {
                cx: "4.6",
                cy: "54.5",
                r: "2.4",
                fill: "var(--av-village-snow, #e2e8f0)",
                stroke: "var(--av-village-snow-shade, #cbd5e1)",
                stroke_width: "0.6",
            }
        },
        VillageAction::Chop => rsx! {
            path {
                d: "M3.2 55.2L6.6 51.4",
                stroke: "var(--av-village-wood, #7c5638)",
                stroke_width: "1.2",
                stroke_linecap: "round",
            }
            polygon {
                points: "5.6,50.8 7.6,51.8 6.4,53.2",
                fill: "var(--av-village-stone, #64748b)",
            }
        },
        VillageAction::Stack => rsx! {
            rect {
                x: "2.6",
                y: "52.2",
                width: "4.2",
                height: "2.8",
                rx: "0.6",
                fill: "var(--av-village-snow, #e2e8f0)",
                stroke: "var(--av-village-snow-shade, #cbd5e1)",
                stroke_width: "0.6",
            }
        },
        VillageAction::Lantern => rsx! {
            g { class: "av-village__glow",
                circle {
                    cx: "5.2",
                    cy: "55.5",
                    r: "3.8",
                    fill: "var(--av-village-glow, #fbbf24)",
                    opacity: "0.38",
                }
                rect {
                    x: "4.2",
                    y: "54",
                    width: "2",
                    height: "2.8",
                    rx: "0.4",
                    fill: "var(--av-village-ember, #f59e0b)",
                    stroke: "var(--av-village-cloak, #2d3a4b)",
                    stroke_width: "0.5",
                }
            }
        },
        VillageAction::Dig => rsx! {
            line {
                x1: "3.2",
                y1: "51",
                x2: "6.4",
                y2: "59.5",
                stroke: "var(--av-village-wood, #7c5638)",
                stroke_width: "1.1",
                stroke_linecap: "round",
            }
            polygon {
                points: "5.2,59 7.4,58.4 7.2,61.2 5.4,61",
                fill: "var(--av-village-stone, #64748b)",
            }
        },
        VillageAction::Fish => rsx! {
            path {
                d: "M3 55.5L8.5 49.5",
                stroke: "var(--av-village-wood, #7c5638)",
                stroke_width: "1",
                stroke_linecap: "round",
            }
            line {
                x1: "8.5",
                y1: "49.5",
                x2: "8.5",
                y2: "57.5",
                stroke: "var(--av-village-ice, #79acd6)",
                stroke_width: "0.7",
            }
        },
        VillageAction::Rest => {
            if active_day.is_some_and(|d| d < 9) {
                rsx! {
                    g { class: "av-village__glow",
                        circle {
                            cx: "5.2",
                            cy: "55.5",
                            r: "3.8",
                            fill: "var(--av-village-glow, #fbbf24)",
                            opacity: "0.38",
                        }
                        rect {
                            x: "4.2",
                            y: "54",
                            width: "2",
                            height: "2.8",
                            rx: "0.4",
                            fill: "var(--av-village-ember, #f59e0b)",
                            stroke: "var(--av-village-cloak, #2d3a4b)",
                            stroke_width: "0.5",
                        }
                    }
                }
            } else {
                rsx! {
                    rect {
                        x: "3.2",
                        y: "53.4",
                        width: "2.6",
                        height: "2.6",
                        rx: "0.5",
                        fill: "var(--av-village-scarf, #c2413b)",
                    }
                    path {
                        class: "av-village__steam",
                        d: "M4 52.2Q3.5 50.8 4.4 49.5M5.2 52.2Q5.8 50.8 5 49.5",
                        fill: "none",
                        stroke: "var(--av-village-snow-shade, #cbd5e1)",
                        stroke_width: "0.7",
                        stroke_linecap: "round",
                    }
                }
            }
        }
    }
}

struct ActiveSession {
    cancel_task: Box<dyn FnOnce()>,
    eval: document::Eval,
}

#[component]
pub fn SnowVillage(
    /// `"card"` (bordered shadowed panel, default) or `"bare"` (transparent wrapper).
    #[props(default)]
    surface: VillageSurface,
    /// Pins calendar date (`"YYYY-MM-DD"`); disables `localStorage` auto-persistence.
    #[props(default)]
    date: Option<String>,
    /// Today's live build clock in seconds (`0` = show day complete immediately).
    #[props(default = VILLAGE_DEFAULT_DURATION)]
    work_duration: u32,
    /// Manual elapsed seconds; disables `localStorage` auto-persistence.
    #[props(default)]
    elapsed: Option<u32>,
    /// Pins build progress fraction (`0.0..=1.0`); pauses build clock while keeping ambient life; disables `localStorage`.
    #[props(default)]
    progress: Option<f32>,
    /// Freezes all build + ambient motion in place.
    #[props(default = false)]
    still: bool,
    /// Enables `localStorage` save/resume when no overrides are given.
    #[props(default = true)]
    persist: bool,
    /// Suffix for `anvil:snow-village:v1:<storage_key>`.
    #[props(default = "default".to_string())]
    storage_key: String,
    children: Element,
) -> Element {
    let mut client_today = use_signal(|| None::<String>);
    let mut live_elapsed = use_signal(|| 0u32);
    let mut anim_elapsed = use_signal(|| 0u32);
    let mut anim_restart_nonce = use_signal(|| 0u64);
    let mut _reduced_motion = use_signal(|| false);

    let instance_id = use_hook(|| NEXT_VILLAGE_ID.fetch_add(1, Ordering::Relaxed).to_string());
    let hydrated_key = use_hook(|| Rc::new(RefCell::new(None::<String>)));
    let active_session = use_hook(|| Rc::new(RefCell::new(None::<ActiveSession>)));
    let prev_seek_props = use_hook(|| {
        Rc::new(RefCell::new(None::<(Option<String>, u32, Option<u32>, Option<u32>)>))
    });

    let instance_id_for_effect = instance_id.clone();
    let hydrated_for_effect = hydrated_key.clone();
    let session_for_effect = active_session.clone();
    let session_for_restart = active_session.clone();
    let session_for_drop = active_session.clone();
    let prev_seek_props_for_effect = prev_seek_props.clone();

    use_drop(move || {
        if let Some(prev) = session_for_drop.borrow_mut().take() {
            let _ = prev.eval.send("stop");
            (prev.cancel_task)();
        }
    });

    use_effect(use_reactive(
        (&date, &work_duration, &elapsed, &progress, &still, &persist, &storage_key),
        move |(date_val, dur_val, elapsed_val, progress_val, still_val, persist_val, key_val)| {
            if let Some(prev) = session_for_effect.borrow_mut().take() {
                let _ = prev.eval.send("stop");
                (prev.cancel_task)();
            }

            let progress_key = progress_val.filter(|p| p.is_finite()).map(f32::to_bits);
            let current_seek_props = (date_val.clone(), dur_val, elapsed_val, progress_key);
            let (date_changed, seek_changed) = {
                let mut prev = prev_seek_props_for_effect.borrow_mut();
                let res = match prev.as_ref() {
                    Some(old) => (old.0 != current_seek_props.0, *old != current_seek_props),
                    None => (false, false),
                };
                *prev = Some(current_seek_props);
                res
            };

            let can_persist = persist_val
                && date_val.is_none()
                && elapsed_val.is_none()
                && progress_val.is_none();
            let is_controlled =
                elapsed_val.is_some() || progress_val.is_some_and(|p| p.is_finite());

            if date_changed && !is_controlled {
                if *live_elapsed.peek() != 0 {
                    live_elapsed.set(0);
                }
                if *anim_elapsed.peek() != 0 {
                    anim_elapsed.set(0);
                }
            }

            let full_key = format!("anvil:snow-village:v1:{key_val}");

            let hydrate_storage = if can_persist && dur_val > 0 {
                hydrated_for_effect.borrow().as_deref() != Some(full_key.as_str())
            } else {
                if !can_persist {
                    *hydrated_for_effect.borrow_mut() = None;
                }
                false
            };

            let seed_elapsed = if hydrate_storage || (date_changed && !is_controlled) {
                0
            } else {
                (*live_elapsed.peek()).min(dur_val)
            };

            let script = build_client_eval_script(
                &instance_id_for_effect,
                &full_key,
                date_val.as_deref(),
                dur_val,
                seed_elapsed,
                hydrate_storage,
                can_persist,
                is_controlled,
                still_val,
                seek_changed,
            );

            let mut eval = document::eval(&script);
            let hydrated_inner = hydrated_for_effect.clone();
            let full_key_inner = full_key.clone();

            let task = spawn(async move {
                while let Ok((today, rm, el, sync_anim)) = eval.recv::<(String, bool, u32, bool)>().await {
                    if can_persist && dur_val > 0 {
                        *hydrated_inner.borrow_mut() = Some(full_key_inner.clone());
                    }
                    if client_today.peek().as_deref() != Some(today.as_str()) {
                        client_today.set(Some(today));
                    }
                    if *_reduced_motion.peek() != rm {
                        _reduced_motion.set(rm);
                    }
                    let clamped_el = el.min(dur_val);
                    if *live_elapsed.peek() != clamped_el {
                        live_elapsed.set(clamped_el);
                    }
                    if sync_anim {
                        if *anim_elapsed.peek() != clamped_el {
                            anim_elapsed.set(clamped_el);
                        }
                        let next_nonce = (*anim_restart_nonce.peek()).wrapping_add(1);
                        anim_restart_nonce.set(next_nonce);
                    }
                }
            });

            *session_for_effect.borrow_mut() = Some(ActiveSession {
                cancel_task: Box::new(move || task.cancel()),
                eval,
            });
        },
    ));

    use_effect(move || {
        let nonce = anim_restart_nonce();
        if nonce > 0 {
            if let Some(session) = session_for_restart.borrow().as_ref() {
                let _ = session.eval.send("restart");
            }
        }
    });

    let client_today_snapshot = client_today.read().clone();
    let effective_date = date.as_deref().or(client_today_snapshot.as_deref());
    let resolved_elapsed = elapsed.unwrap_or_else(|| *live_elapsed.read());
    let state = village_season_state(effective_date, work_duration, resolved_elapsed, progress);
    let root_cls = village_root_class(surface, &state, still);
    let is_controlled = elapsed.is_some() || progress.is_some_and(|p| p.is_finite());
    let style_state = if is_controlled {
        state.clone()
    } else {
        let anim_el = (*anim_elapsed.read()).min(work_duration);
        VillageState {
            delay_cs: (anim_el as u64) * 100,
            ..state.clone()
        }
    };
    let root_style = village_root_style(&style_state, work_duration);
    let is_building_active =
        matches!(state.season, VillageSeason::Building(_)) && !state.is_day_complete;
    let supply_dir = if is_building_active && state.supply_x > state.actor_x {
        Some("right")
    } else {
        None
    };
    let fox_visible = shows_fox(&state);
    let fox_class = if state.active_day == Some(10) && !state.is_day_complete {
        "av-village__fox av-village__fox--arriving"
    } else {
        "av-village__fox"
    };

    rsx! {
        div {
            class: "{root_cls}",
            "data-supply-dir": supply_dir,
            "data-av-village-id": "{instance_id}",
            style: "{root_style}",
            div { class: "av-village__stage", "aria-hidden": "true",
                svg {
                    class: "av-village__ground",
                    view_box: "0 0 200 10",
                    preserve_aspect_ratio: "none",
                    "focusable": "false",
                    path { d: VILLAGE_CAP_PATH }
                }
                div { class: "av-village__viewport",
                    svg {
                        class: "av-village__scene",
                        view_box: "0 0 480 68",
                        preserve_aspect_ratio: "xMidYMax meet",
                        "focusable": "false",
                    path {
                        class: "av-village__horizon",
                        d: "M0 68V62.5Q40 60.5 80 62Q130 63.5 180 61.5Q240 60 300 62Q360 63.5 420 61.5Q455 60.5 480 62V68Z",
                        fill: "var(--av-village-snow, #e2e8f0)",
                    }
                    for milestone in VILLAGE_MILESTONES.iter() {
                        {
                            let status = day_status(milestone.day, &state);
                            rsx! {
                                g {
                                    key: "{milestone.day}",
                                    class: "av-village__day av-village__day--{status}",
                                    "data-day": "{milestone.day}",
                                    {render_day_layers(milestone.day)}
                                }
                            }
                        }
                    }
                    if fox_visible {
                        g { class: "{fox_class}",
                            ellipse { cx: "220", cy: "61.4", rx: "5.2", ry: "1.4", fill: "var(--av-village-snow-shade, #cbd5e1)" }
                            path { d: "M215 61C215 57.5 218.5 55.8 221.8 56.4C224.2 56.9 225.4 58.9 225.2 61Z", fill: "var(--av-village-fox, #c86432)" }
                            path { d: "M214.5 58.6L213.2 55.8L215.6 56.8L217 55.4L217.5 58.4Z", fill: "var(--av-village-fox, #c86432)" }
                            circle { cx: "214.2", cy: "58.8", r: "0.5", fill: "var(--av-village-cloak, #2d3a4b)" }
                            g { class: "av-village__fox-tail",
                                path { d: "M224.2 60.6C227.5 60.2 228.8 57.6 226.8 56.4C225 55.3 223.2 57.2 224 59Z", fill: "var(--av-village-fox, #c86432)" }
                                path { d: "M227.6 57.8C228.5 57 227.8 55.8 226.4 56.2C225.8 56.8 226.4 57.8 227.6 57.8Z", fill: "var(--av-village-snow, #e2e8f0)" }
                            }
                        }
                    }
                    if state.season != VillageSeason::PreSeason {
                        g { class: "av-village__keeper",
                            g { class: "av-village__keeper-shuttle",
                                g { class: "av-village__keeper-body",
                                    ellipse { cx: "0", cy: "61.8", rx: "4.2", ry: "1.1", fill: "var(--av-village-snow-shade, #cbd5e1)" }
                                    rect { x: "-2.4", y: "58.5", width: "1.9", height: "3.4", rx: "0.8", fill: "var(--av-village-cloak, #2d3a4b)" }
                                    rect { x: "0.5", y: "58.5", width: "1.9", height: "3.4", rx: "0.8", fill: "var(--av-village-cloak, #2d3a4b)" }
                                    path { d: "M-4 59L-2.8 50.2C-2.5 48.6 2.5 48.6 2.8 50.2L4 59Z", fill: "var(--av-village-cloak, #2d3a4b)" }
                                    circle { cx: "0", cy: "47.2", r: "2.8", fill: "var(--av-village-cloak, #2d3a4b)" }
                                    path { d: "M-2.2 46.8C-2.2 44.8 2.2 44.8 2.2 46.8C2.2 47.7 1.4 48.6 0 48.6C-1.4 48.6 -2.2 47.7 -2.2 46.8Z", fill: "var(--av-village-snow, #e2e8f0)", opacity: "0.85" }
                                    rect { x: "-2.6", y: "49.6", width: "5.2", height: "1.7", rx: "0.8", fill: "var(--av-village-scarf, #c2413b)" }
                                    path { class: "av-village__keeper-scarf", d: "M-2.2 50.2C-4.8 50.4 -6.6 51.8 -7.2 53.5C-5.4 53.4 -3.6 52.4 -2 51.2Z", fill: "var(--av-village-scarf, #c2413b)" }
                                    g { class: "av-village__keeper-prop",
                                        {render_keeper_prop(state.action, state.active_day)}
                                    }
                                }
                            }
                        }
                    }
                }
                }
            }
            div { class: "av-village__surface",
                div { class: "av-village__content", {children} }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn golden_parity_and_iso_validation_match_spec() {
        assert_eq!(parse_iso_date("2024-02-29"), Some((2024, 2, 29)));
        assert_eq!(parse_iso_date("2025-02-29"), None);
        assert_eq!(parse_iso_date("00/00"), None);
        assert_eq!(parse_iso_date("13/45"), None);
        assert!(parse_iso_date(&utc_today_iso()).is_some());

        let s1 = village_season_state(Some("2026-11-30"), 1200, 0, None);
        assert_eq!(
            village_root_class(VillageSurface::Card, &s1, false),
            "av-village av-village--card av-village--pre"
        );
        assert!(village_root_style(&s1, 1200).contains("--av-village-focus-x:50.0%"));

        let s3 = village_season_state(Some("2026-12-07"), 1200, 600, None);
        assert_eq!(s3.season, VillageSeason::Building(7));
        assert_eq!(s3.progress_pct, 50);
        assert!(village_root_style(&s3, 1200).contains("--av-village-delay:-600s"));

        let s4 = village_season_state(Some("2026-12-12"), 1200, 1200, None);
        assert_eq!(
            village_root_class(VillageSurface::Card, &s4, false),
            "av-village av-village--card av-village--building av-village--day-done av-village--act-rest"
        );

        let p98 = village_season_state(Some("2026-12-10"), 20, 0, Some(0.98));
        assert!(!p98.is_day_complete);
        assert!(village_root_style(&p98, 20).contains("--av-village-delay:-19.60s"));
    }

    #[test]
    fn client_eval_script_json_escapes_storage_key() {
        let script = build_client_eval_script(
            "42",
            "anvil:snow-village:v1:bad\"; alert(1); //\n</script>",
            None,
            1200,
            0,
            true,
            true,
            false,
            false,
            false,
        );
        assert!(script.contains(r#"const instanceId = "42";"#));
        assert!(script.contains(
            r#"const storageKey = "anvil:snow-village:v1:bad\"; alert(1); //\n\u003c/script\u003e";"#
        ));
        assert!(script.contains("if (workDuration <= 0) return;"));
        assert!(script.contains("if (canPersist && isBuilding && workDuration > 0)"));
        assert!(script.contains("emitState(false);"));
        assert!(script.contains("emitState(true);"));
        assert!(script.contains(".av-village__day--active > *, .av-village__fox--arriving, .av-village__keeper-shuttle, .av-village__keeper-body"));
    }

    #[test]
    fn snow_village_renders_and_updates_props_in_dioxus_virtual_dom() {
        use dioxus::core::{AttributeValue, ScopeId, TemplateNode};

        let _: fn(SnowVillageProps) -> Element = SnowVillage;

        fn harness() -> Element {
            let mut date = use_signal(|| Some("2026-12-10".to_string()));
            let mut still = use_signal(|| false);
            let mut persist = use_signal(|| true);
            rsx! {
                SnowVillage {
                    surface: VillageSurface::Card,
                    date: date(),
                    work_duration: 1200,
                    elapsed: Some(300),
                    progress: None,
                    still: still(),
                    persist: persist(),
                    storage_key: "test-key".to_string(),
                    p { "Winter Test" }
                }
                button {
                    onclick: move |_| {
                        date.set(Some("2026-12-12".to_string()));
                        still.set(true);
                        persist.set(false);
                    },
                    "Toggle"
                }
            }
        }

        let mut dom = VirtualDom::new(harness);
        dom.rebuild_in_place();
        assert!(!dom.base_scope().root_node().template.roots.is_empty());

        fn find_village_scope(dom: &VirtualDom) -> &dioxus::core::ScopeState {
            (1..32)
                .filter_map(|id| dom.get_scope(ScopeId(id)))
                .find(|scope| {
                    scope
                        .root_node()
                        .dynamic_attrs
                        .iter()
                        .flatten()
                        .any(|attr| attr.name == "data-av-village-id")
                })
                .expect("mounted SnowVillage scope")
        }

        let village_scope = find_village_scope(&dom);
        let village_root = village_scope.root_node();

        // Assert .av-village__stage contains .av-village__ground and .av-village__viewport wrapping .av-village__scene
        let stage = match &village_root.template.roots[0] {
            TemplateNode::Element { children, .. } => &children[0],
            other => panic!("expected root element, got {other:?}"),
        };
        let (ground_cls, viewport_cls, scene_cls) = match stage {
            TemplateNode::Element { children, .. } => {
                assert_eq!(children.len(), 2, "stage must contain ground and viewport");
                let g_cls = match &children[0] {
                    TemplateNode::Element { tag, attrs, .. } => {
                        assert_eq!(*tag, "svg");
                        attrs.iter().find_map(|a| match a {
                            dioxus::core::TemplateAttribute::Static { name: "class", value, .. } => Some(*value),
                            _ => None,
                        })
                    }
                    _ => None,
                };
                let (v_cls, s_cls) = match &children[1] {
                    TemplateNode::Element { tag, attrs, children: vp_children, .. } => {
                        assert_eq!(*tag, "div");
                        let v_cls = attrs.iter().find_map(|a| match a {
                            dioxus::core::TemplateAttribute::Static { name: "class", value, .. } => Some(*value),
                            _ => None,
                        });
                        assert_eq!(vp_children.len(), 1, "viewport must wrap scene");
                        let s_cls = match &vp_children[0] {
                            TemplateNode::Element { tag, attrs, .. } => {
                                assert_eq!(*tag, "svg");
                                attrs.iter().find_map(|a| match a {
                                    dioxus::core::TemplateAttribute::Static { name: "class", value, .. } => Some(*value),
                                    _ => None,
                                })
                            }
                            _ => None,
                        };
                        (v_cls, s_cls)
                    }
                    _ => (None, None),
                };
                (g_cls, v_cls, s_cls)
            }
            other => panic!("expected stage element, got {other:?}"),
        };
        assert_eq!(ground_cls, Some("av-village__ground"));
        assert_eq!(viewport_cls, Some("av-village__viewport"));
        assert_eq!(scene_cls, Some("av-village__scene"));

        // Assert Dec 10 active (actor_x=190, supply_x=224 -> supply_x > actor_x) emits data-supply-dir="right"
        let has_supply_right = village_root.dynamic_attrs.iter().flatten().any(|attr| {
            attr.name == "data-supply-dir"
                && matches!(&attr.value, AttributeValue::Text(v) if v == "right")
        });
        assert!(has_supply_right, "expected data-supply-dir=\"right\" on Dec 10 active");

        let has_instance_id = village_root.dynamic_attrs.iter().flatten().any(|attr| {
            attr.name == "data-av-village-id"
                && matches!(&attr.value, AttributeValue::Text(v) if !v.is_empty())
        });
        assert!(has_instance_id, "expected non-empty data-av-village-id");

        // Assert Dec 11 active (actor_x=260, supply_x=220 -> supply_x < actor_x) omits data-supply-dir
        fn bare_winter_harness() -> Element {
            rsx! {
                SnowVillage {
                    surface: VillageSurface::Bare,
                    date: Some("2026-12-11".to_string()),
                    work_duration: 1200,
                    progress: Some(0.5),
                    still: true,
                    persist: false,
                    p { "Complete" }
                }
            }
        }

        let mut dom2 = VirtualDom::new(bare_winter_harness);
        dom2.rebuild_in_place();
        assert!(!dom2.base_scope().root_node().template.roots.is_empty());
        let root2 = find_village_scope(&dom2).root_node();
        let has_supply_attr2 = root2.dynamic_attrs.iter().flatten().any(|attr| {
            attr.name == "data-supply-dir" && !matches!(attr.value, AttributeValue::None)
        });
        assert!(!has_supply_attr2, "expected no data-supply-dir when supply_x <= actor_x");

        fn zero_duration_winter_harness() -> Element {
            rsx! {
                SnowVillage {
                    surface: VillageSurface::Bare,
                    date: Some("2024-02-29".to_string()),
                    work_duration: 0,
                    progress: Some(0.5),
                    still: true,
                    persist: false,
                    p { "Complete" }
                }
            }
        }

        let mut dom3 = VirtualDom::new(zero_duration_winter_harness);
        dom3.rebuild_in_place();
        assert!(!dom3.base_scope().root_node().template.roots.is_empty());
    }
}
