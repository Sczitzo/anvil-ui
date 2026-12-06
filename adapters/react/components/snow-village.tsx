import * as React from "react";

/** Surface chrome around the wrapped content. */
export type VillageSurface = "card" | "bare";

/** Seasonal phase derived from the calendar date. */
export type VillageSeason =
  | { kind: "pre" }
  | { kind: "building"; day: number }
  | { kind: "complete" };

/** Keeper character activity / prop mode. */
export type VillageAction =
  | "none"
  | "walk"
  | "build"
  | "roll"
  | "chop"
  | "stack"
  | "lantern"
  | "dig"
  | "fish"
  | "rest";

/** Single daily milestone descriptor in the `480 x 68` diorama coordinate space. */
export interface VillageMilestone {
  day: number;
  actorX: number;
  supplyX: number;
  action: VillageAction;
  label: string;
}

/** Deterministic computed state shared across Rust SSR, Dioxus, React, and Showroom JS. */
export interface VillageState {
  season: VillageSeason;
  completedDays: number;
  activeDay: number | null;
  isDayComplete: boolean;
  effectiveElapsed: number;
  delayCs: number;
  progressPct: number;
  isPinned: boolean;
  action: VillageAction;
  actorX: number;
  supplyX: number;
  focusX: number;
  label: string;
}

export interface SnowVillageProps {
  children?: React.ReactNode;
  /** `"card"` (bordered shadowed panel, default) or `"bare"` (transparent wrapper). */
  surface?: VillageSurface;
  /** Pins calendar date (`"YYYY-MM-DD"`); disables `localStorage` auto-persistence. */
  date?: string;
  /** Today's live build clock in seconds (`0` = show day complete immediately). Defaults to `1200`. */
  workDuration?: number;
  /** Manual elapsed seconds; disables `localStorage` auto-persistence. */
  elapsed?: number;
  /** Pins build progress fraction (`0.0..=1.0`); pauses build clock while keeping ambient life; disables `localStorage`. */
  progress?: number;
  /** Freezes all build + ambient motion in place. Defaults to `false`. */
  still?: boolean;
  /** Enables `localStorage` save/resume when no overrides are given. Defaults to `true`. */
  persist?: boolean;
  /** Suffix for `anvil:snow-village:v1:<storageKey>`. Defaults to `"default"`. */
  storageKey?: string;
}

/** Snow ground ridge drawn in a `0 0 200 10` viewBox (stretched to surface width). */
export const VILLAGE_CAP_PATH =
  "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";

/** Default daily live build duration in seconds (20 minutes). */
export const VILLAGE_DEFAULT_DURATION = 1200;

/** 25-day December progression table (`day = 1..=25`). */
export const VILLAGE_MILESTONES: readonly VillageMilestone[] = [
  { day: 1, actorX: 240, supplyX: 200, action: "walk", label: "First Footprints & Trail Marker" },
  { day: 2, actorX: 46, supplyX: 96, action: "build", label: "Pine Grove — First Sapling" },
  { day: 3, actorX: 64, supplyX: 104, action: "build", label: "Pine Grove — Tall Spruce" },
  { day: 4, actorX: 84, supplyX: 46, action: "build", label: "Pine Grove — Split-Rail Fence" },
  { day: 5, actorX: 124, supplyX: 88, action: "roll", label: "Snowman — Rolling the Base" },
  { day: 6, actorX: 124, supplyX: 88, action: "roll", label: "Snowman — Stacking Torso & Head" },
  { day: 7, actorX: 124, supplyX: 160, action: "build", label: "Snowman — Scarf, Twig Arms & Cap" },
  { day: 8, actorX: 190, supplyX: 150, action: "chop", label: "Campfire — Stone Ring & Woodpile" },
  { day: 9, actorX: 190, supplyX: 150, action: "build", label: "Campfire — First Warm Flame" },
  { day: 10, actorX: 190, supplyX: 224, action: "build", label: "Campfire — Log Bench, Kettle & Winter Fox" },
  { day: 11, actorX: 260, supplyX: 220, action: "stack", label: "Igloo — Packed Snow Foundation" },
  { day: 12, actorX: 260, supplyX: 220, action: "stack", label: "Igloo — Raising the Dome" },
  { day: 13, actorX: 260, supplyX: 296, action: "stack", label: "Igloo — Capstone & Entry Tunnel" },
  { day: 14, actorX: 260, supplyX: 218, action: "lantern", label: "Igloo — Hearth Glow Inside" },
  { day: 15, actorX: 330, supplyX: 290, action: "dig", label: "Ice Fishing — Clearing & Digging Hole" },
  { day: 16, actorX: 330, supplyX: 370, action: "fish", label: "Ice Fishing — Stool, Bucket & Rod" },
  { day: 17, actorX: 330, supplyX: 368, action: "fish", label: "Ice Fishing — Bobber & Winter Catch" },
  { day: 18, actorX: 386, supplyX: 348, action: "build", label: "Toboggan Sled & Supply Pack" },
  { day: 19, actorX: 396, supplyX: 358, action: "lantern", label: "Village Lantern Posts" },
  { day: 20, actorX: 372, supplyX: 336, action: "build", label: "Stepping Stones & Signpost" },
  { day: 21, actorX: 436, supplyX: 394, action: "chop", label: "Timber Shelter — A-Frame Beams" },
  { day: 22, actorX: 436, supplyX: 394, action: "build", label: "Timber Shelter — Snow Roof & Window" },
  { day: 23, actorX: 436, supplyX: 394, action: "build", label: "Timber Shelter — Chimney & Smoke" },
  { day: 24, actorX: 158, supplyX: 196, action: "lantern", label: "Village Spruce — Warm Starlight" },
  { day: 25, actorX: 158, supplyX: 196, action: "lantern", label: "Solstice Finale — Crown Star" },
];

const toU32 = (v: number): number =>
  !Number.isFinite(v)
    ? v === Infinity
      ? 0xffffffff
      : 0
    : Math.min(0xffffffff, Math.max(0, Math.floor(v))) >>> 0;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 1:
    case 3:
    case 5:
    case 7:
    case 8:
    case 10:
    case 12:
      return 31;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    case 2:
      return isLeapYear(year) ? 29 : 28;
    default:
      return 0;
  }
}

/** Parses an ISO `"YYYY-MM-DD"` date string with strict calendar validation. */
export function parseIsoDate(
  input: string
): { year: number; month: number; day: number } | null {
  const trimmed = input.replace(/^[ \t\n\f\r]+|[ \t\n\f\r]+$/g, "");
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(trimmed);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || year > 9999 || month < 1 || month > 12) {
    return null;
  }
  const maxDay = daysInMonth(year, month);
  if (day < 1 || day > maxDay) {
    return null;
  }
  return { year, month, day };
}

/** Returns today's local civil calendar date as `"YYYY-MM-DD"`. */
export function localTodayIso(): string {
  const now = new Date();
  const y = String(now.getFullYear()).padStart(4, "0");
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Computes the deterministic `VillageState` for a date, build duration, elapsed time, and optional progress pin. */
export function villageSeasonState(
  date?: string,
  workDuration = VILLAGE_DEFAULT_DURATION,
  elapsed = 0,
  progress?: number
): VillageState {
  const dur = toU32(workDuration);
  const el = toU32(elapsed);
  const parsed =
    date !== undefined ? parseIsoDate(date) : parseIsoDate(localTodayIso());

  let season: VillageSeason = { kind: "pre" };
  if (parsed) {
    if (parsed.month === 12 && parsed.day >= 1 && parsed.day <= 25) {
      season = { kind: "building", day: parsed.day };
    } else if (
      (parsed.month === 12 && parsed.day >= 26 && parsed.day <= 31) ||
      parsed.month === 1 ||
      parsed.month === 2
    ) {
      season = { kind: "complete" };
    }
  }

  if (season.kind === "pre") {
    return {
      season,
      completedDays: 0,
      activeDay: null,
      isDayComplete: false,
      effectiveElapsed: 0,
      delayCs: 0,
      progressPct: 0,
      isPinned: false,
      action: "none",
      actorX: 240,
      supplyX: 200,
      focusX: 240,
      label: "Before December",
    };
  }

  if (season.kind === "complete") {
    return {
      season,
      completedDays: 25,
      activeDay: null,
      isDayComplete: true,
      effectiveElapsed: 0,
      delayCs: 0,
      progressPct: 100,
      isPinned: false,
      action: "rest",
      actorX: 206,
      supplyX: 206,
      focusX: 206,
      label: "Finished Winter Village",
    };
  }

  const day = season.day;
  const milestone = VILLAGE_MILESTONES[day - 1];
  const finiteProgress =
    progress !== undefined && Number.isFinite(progress) ? progress : undefined;
  const isDayComplete =
    (finiteProgress !== undefined && finiteProgress >= 1) ||
    dur === 0 ||
    (finiteProgress === undefined && el >= dur);

  let effectiveElapsed: number;
  let delayCs: number;
  if (finiteProgress !== undefined) {
    const p = Math.min(1, Math.max(0, finiteProgress));
    if (isDayComplete) {
      effectiveElapsed = dur;
      delayCs = dur * 100;
    } else {
      const maxCs = dur * 100 - 1;
      delayCs = Math.min(Math.round(p * dur * 100), maxCs);
      effectiveElapsed = Math.floor(delayCs / 100);
    }
  } else {
    effectiveElapsed = Math.min(el, dur);
    delayCs = effectiveElapsed * 100;
  }

  let progressPct: number;
  if (isDayComplete) {
    progressPct = 100;
  } else if (finiteProgress !== undefined) {
    const p = Math.min(1, Math.max(0, finiteProgress));
    progressPct = Math.min(99, Math.round(p * 100));
  } else {
    progressPct = Math.min(100, Math.floor((effectiveElapsed * 100) / dur));
  }

  const completedDays = isDayComplete ? day : day - 1;
  const isPinned = finiteProgress !== undefined;
  const action: VillageAction = isDayComplete ? "rest" : milestone.action;
  const actorX = isDayComplete
    ? day >= 9
      ? 206
      : milestone.actorX
    : milestone.actorX;
  const supplyX = isDayComplete ? actorX : milestone.supplyX;

  return {
    season,
    completedDays,
    activeDay: day,
    isDayComplete,
    effectiveElapsed,
    delayCs,
    progressPct,
    isPinned,
    action,
    actorX,
    supplyX,
    focusX: actorX,
    label: milestone.label,
  };
}

/** Computes the canonical root class string for `.av-village`. */
export function villageRootClass(
  surface: VillageSurface,
  state: VillageState,
  still: boolean
): string {
  const cls = [
    "av-village",
    surface === "bare" ? "av-village--bare" : "av-village--card",
    state.season.kind === "pre"
      ? "av-village--pre"
      : state.season.kind === "building"
        ? "av-village--building"
        : "av-village--complete",
  ];
  if (state.season.kind === "building" && state.isDayComplete) {
    cls.push("av-village--day-done");
  }
  if (state.isPinned) {
    cls.push("av-village--pinned");
  }
  if (still) {
    cls.push("av-village--still");
  }
  if (state.action !== "none") {
    cls.push(`av-village--act-${state.action}`);
  }
  return cls.join(" ");
}

function formatPctTenths(x: number): string {
  const tenths = Math.floor((x * 1000 + 240) / 480);
  return `${Math.floor(tenths / 10)}.${tenths % 10}`;
}

function formatDelaySeconds(delayCs: number): string {
  const whole = Math.floor(delayCs / 100);
  const rem = delayCs % 100;
  if (rem === 0) {
    return String(whole);
  }
  return `${whole}.${String(rem).padStart(2, "0")}`;
}

/** Computes the canonical inline `style` string with `--av-village-*` custom properties. */
export function villageRootStyle(
  state: VillageState,
  workDuration = VILLAGE_DEFAULT_DURATION
): string {
  const isBuilding = state.season.kind === "building";
  const dur = isBuilding ? toU32(workDuration) : 0;
  const delayCs = isBuilding ? state.delayCs : 0;
  return (
    `--av-village-duration:${dur}s;` +
    `--av-village-delay:-${formatDelaySeconds(delayCs)}s;` +
    `--av-village-focus-x:${formatPctTenths(state.focusX)}%;` +
    `--av-village-progress:${state.progressPct}%;` +
    `--av-village-actor-x:${formatPctTenths(state.actorX)}%;` +
    `--av-village-supply-x:${formatPctTenths(state.supplyX)}%`
  );
}

function villageRootStyleObject(
  state: VillageState,
  workDuration: number,
  delayCsOverride?: number
): React.CSSProperties {
  const isBuilding = state.season.kind === "building";
  const dur = isBuilding ? toU32(workDuration) : 0;
  const delayCs = isBuilding ? (delayCsOverride ?? state.delayCs) : 0;
  return {
    "--av-village-duration": `${dur}s`,
    "--av-village-delay": `-${formatDelaySeconds(delayCs)}s`,
    "--av-village-focus-x": `${formatPctTenths(state.focusX)}%`,
    "--av-village-progress": `${state.progressPct}%`,
    "--av-village-actor-x": `${formatPctTenths(state.actorX)}%`,
    "--av-village-supply-x": `${formatPctTenths(state.supplyX)}%`,
  } as React.CSSProperties;
}

function restartBuildAnimations(root: HTMLDivElement | null): void {
  if (!root) {
    return;
  }
  const targets = root.querySelectorAll<SVGElement>(
    ".av-village__day--active > *, .av-village__fox--arriving, .av-village__keeper-shuttle, .av-village__keeper-body"
  );
  targets.forEach((el) => {
    el.style.animation = "none";
  });
  if (targets.length > 0) {
    void root.getBoundingClientRect();
  }
  targets.forEach((el) => {
    el.style.animation = "";
  });
}

function dayStatus(day: number, state: VillageState): "done" | "active" | "future" {
  if (state.season.kind === "pre") {
    return "future";
  }
  if (state.season.kind === "complete") {
    return "done";
  }
  const active = state.season.day;
  if (day < active) {
    return "done";
  }
  if (day === active) {
    return state.isDayComplete ? "done" : "active";
  }
  return "future";
}

function showsFox(state: VillageState): boolean {
  if (state.season.kind === "pre") {
    return false;
  }
  if (state.season.kind === "complete") {
    return true;
  }
  return state.season.day >= 10;
}

function readStoredElapsed(
  key: string,
  todayIso: string,
  maxDuration: number
): number {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return 0;
    }
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return 0;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return 0;
    }
    const record = parsed as Record<string, unknown>;
    if (
      record.date !== todayIso ||
      typeof record.elapsed !== "number" ||
      !Number.isFinite(record.elapsed) ||
      record.elapsed < 0
    ) {
      return 0;
    }
    return Math.min(maxDuration, Math.floor(record.elapsed));
  } catch {
    return 0;
  }
}

function writeStoredElapsed(
  key: string,
  todayIso: string,
  elapsed: number
): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(
      key,
      JSON.stringify({
        date: todayIso,
        elapsed: Math.max(0, Math.floor(elapsed)),
      })
    );
  } catch {
    // Ignore unavailable or quota-blocked localStorage.
  }
}

function renderDayLayers(day: number): React.ReactNode {
  switch (day) {
    case 1:
      return (
        <>
          <g className="av-village__part-base">
            <ellipse cx="224" cy="64" rx="1.7" ry="0.8" fill="var(--av-village-snow-shade, #cbd5e1)" />
            <ellipse cx="229" cy="63.3" rx="1.7" ry="0.8" fill="var(--av-village-snow-shade, #cbd5e1)" />
            <ellipse cx="234" cy="63.9" rx="1.7" ry="0.8" fill="var(--av-village-snow-shade, #cbd5e1)" />
          </g>
          <g className="av-village__part-body">
            <rect x="239" y="50" width="2.2" height="12.2" rx="0.6" fill="var(--av-village-wood, #7c5638)" />
          </g>
          <g className="av-village__part-detail">
            <path d="M236.5 52H245.5L248 53.8L245.5 55.6H236.5Z" fill="var(--av-village-wood, #7c5638)" />
            <path d="M238.5 50.2Q240 48.8 241.6 50.2Z" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
        </>
      );
    case 2:
      return (
        <>
          <g className="av-village__part-base">
            <rect x="42.8" y="56.5" width="2.4" height="5.5" fill="var(--av-village-wood, #7c5638)" />
          </g>
          <g className="av-village__part-body">
            <polygon points="44,40 36.5,50.5 51.5,50.5" fill="var(--av-village-pine, #2f5d50)" />
            <polygon points="44,46.5 34.5,57.5 53.5,57.5" fill="var(--av-village-pine, #2f5d50)" />
          </g>
          <g className="av-village__part-detail">
            <polygon points="44,40 40.8,44.5 47.2,44.5" fill="var(--av-village-snow, #e2e8f0)" />
            <polygon points="44,46.5 40.2,50.5 47.8,50.5" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
        </>
      );
    case 3:
      return (
        <>
          <g className="av-village__part-base">
            <rect x="62.2" y="55" width="3.6" height="7" fill="var(--av-village-wood, #7c5638)" />
          </g>
          <g className="av-village__part-body">
            <polygon points="64,22 55.5,35.5 72.5,35.5" fill="var(--av-village-pine, #2f5d50)" />
            <polygon points="64,30.5 52.5,46 75.5,46" fill="var(--av-village-pine, #2f5d50)" />
            <polygon points="64,40 50,56.5 78,56.5" fill="var(--av-village-pine, #2f5d50)" />
          </g>
          <g className="av-village__part-detail">
            <polygon points="64,22 60,28.5 68,28.5" fill="var(--av-village-snow, #e2e8f0)" />
            <polygon points="64,30.5 59.5,36 68.5,36" fill="var(--av-village-snow, #e2e8f0)" />
            <polygon points="64,40 59,46 69,46" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
        </>
      );
    case 4:
      return (
        <>
          <g className="av-village__part-base">
            <rect x="82.4" y="56" width="2.6" height="6" fill="var(--av-village-wood, #7c5638)" />
            <rect x="29" y="53.5" width="2.2" height="8.5" fill="var(--av-village-wood, #7c5638)" />
            <rect x="54" y="53.5" width="2.2" height="8.5" fill="var(--av-village-wood, #7c5638)" />
            <rect x="92" y="53.5" width="2.2" height="8.5" fill="var(--av-village-wood, #7c5638)" />
          </g>
          <g className="av-village__part-body">
            <polygon points="83.7,31.5 75.5,44 92,44" fill="var(--av-village-pine, #2f5d50)" />
            <polygon points="83.7,40.5 73.5,56 94,56" fill="var(--av-village-pine, #2f5d50)" />
            <rect x="28" y="55" width="67" height="1.6" rx="0.6" fill="var(--av-village-wood, #7c5638)" />
            <rect x="28" y="58.2" width="67" height="1.6" rx="0.6" fill="var(--av-village-wood, #7c5638)" />
          </g>
          <g className="av-village__part-detail">
            <polygon points="83.7,31.5 80.2,37 87.2,37" fill="var(--av-village-snow, #e2e8f0)" />
            <rect x="29" y="54.4" width="65" height="0.8" rx="0.4" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
        </>
      );
    case 5:
      return (
        <>
          <g className="av-village__part-base">
            <ellipse cx="124" cy="61.5" rx="8.2" ry="1.9" fill="var(--av-village-snow-shade, #cbd5e1)" />
          </g>
          <g className="av-village__part-body">
            <circle cx="124" cy="55.5" r="6.6" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
          <g className="av-village__part-detail">
            <path d="M127.5 50.5A6.6 6.6 0 0 1 124 62.1A5.4 6.2 0 0 0 127.5 50.5Z" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.55" />
          </g>
        </>
      );
    case 6:
      return (
        <>
          <g className="av-village__part-base">
            <ellipse cx="124" cy="49.6" rx="4.8" ry="1.2" fill="var(--av-village-snow-shade, #cbd5e1)" />
          </g>
          <g className="av-village__part-body">
            <circle cx="124" cy="45.8" r="4.8" fill="var(--av-village-snow, #e2e8f0)" />
            <circle cx="124" cy="38.2" r="3.3" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
          <g className="av-village__part-detail">
            <path d="M126.8 42A4.8 4.8 0 0 1 124 50.6A4 4.5 0 0 0 126.8 42Z" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.5" />
          </g>
        </>
      );
    case 7:
      return (
        <>
          <g className="av-village__part-base">
            <path
              d="M119.5 45L113.5 41.2M115.6 42.5L114.2 39.8M128.5 45L134.5 41.2M132.4 42.5L133.8 39.8"
              stroke="var(--av-village-wood, #7c5638)"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </g>
          <g className="av-village__part-body">
            <rect x="120.4" y="40.5" width="7.2" height="2.1" rx="1" fill="var(--av-village-scarf, #c2413b)" />
            <path d="M125.2 42.2L129 46.2L126.8 46.8L124 42.4Z" fill="var(--av-village-scarf, #c2413b)" />
            <path d="M120.5 35.8C120.8 32.5 127.2 32.5 127.5 35.8Z" fill="var(--av-village-cloak, #2d3a4b)" />
            <rect x="119.8" y="35.2" width="8.4" height="1.4" rx="0.7" fill="var(--av-village-scarf, #c2413b)" />
          </g>
          <g className="av-village__part-detail">
            <circle cx="122.7" cy="37.8" r="0.55" fill="var(--av-village-stone, #64748b)" />
            <circle cx="125.3" cy="37.8" r="0.55" fill="var(--av-village-stone, #64748b)" />
            <polygon points="124,38.4 126.2,39 124,39.4" fill="var(--av-village-ember, #f59e0b)" />
            <circle cx="124" cy="44.5" r="0.6" fill="var(--av-village-stone, #64748b)" />
            <circle cx="124" cy="47.2" r="0.6" fill="var(--av-village-stone, #64748b)" />
          </g>
        </>
      );
    case 8:
      return (
        <>
          <g className="av-village__part-base">
            <circle cx="184.5" cy="61" r="1.7" fill="var(--av-village-stone, #64748b)" />
            <circle cx="188" cy="61.5" r="1.8" fill="var(--av-village-stone, #64748b)" />
            <circle cx="191.8" cy="61.5" r="1.8" fill="var(--av-village-stone, #64748b)" />
            <circle cx="195.4" cy="61" r="1.7" fill="var(--av-village-stone, #64748b)" />
          </g>
          <g className="av-village__part-body">
            <circle cx="172" cy="60.2" r="1.7" fill="var(--av-village-wood, #7c5638)" />
            <circle cx="175.4" cy="60.2" r="1.7" fill="var(--av-village-wood, #7c5638)" />
            <circle cx="178.8" cy="60.2" r="1.7" fill="var(--av-village-wood, #7c5638)" />
            <circle cx="173.7" cy="57.4" r="1.7" fill="var(--av-village-wood, #7c5638)" />
            <circle cx="177.1" cy="57.4" r="1.7" fill="var(--av-village-wood, #7c5638)" />
          </g>
          <g className="av-village__part-detail">
            <path d="M172.2 55.9Q175.4 54.4 178.6 55.9Z" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
        </>
      );
    case 9:
      return (
        <>
          <g className="av-village__part-base">
            <line x1="185.5" y1="60.4" x2="194.5" y2="58.2" stroke="var(--av-village-wood, #7c5638)" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="185.5" y1="58.2" x2="194.5" y2="60.4" stroke="var(--av-village-wood, #7c5638)" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          <g className="av-village__part-body">
            <g className="av-village__flame">
              <path d="M190 48.5C192.8 52 194.4 54.8 193.5 57.8C192.8 59.5 187.2 59.5 186.5 57.8C185.6 54.8 187.2 52 190 48.5Z" fill="var(--av-village-ember, #f59e0b)" />
              <path d="M190 52.2C191.5 54.2 192.2 56 191.6 57.6C191 58.6 189 58.6 188.4 57.6C187.8 56 188.5 54.2 190 52.2Z" fill="var(--av-village-glow, #fbbf24)" />
            </g>
          </g>
          <g className="av-village__part-detail">
            <circle className="av-village__glow" cx="190" cy="55" r="9.5" fill="var(--av-village-glow, #fbbf24)" opacity="0.22" />
          </g>
        </>
      );
    case 10:
      return (
        <>
          <g className="av-village__part-base">
            <rect x="200.5" y="58.4" width="12.5" height="3.4" rx="1.5" fill="var(--av-village-wood, #7c5638)" />
          </g>
          <g className="av-village__part-body">
            <path d="M183.5 61L190 44L196.5 61" fill="none" stroke="var(--av-village-wood, #7c5638)" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="190" y1="44" x2="190" y2="48.2" stroke="var(--av-village-stone, #64748b)" strokeWidth="0.9" />
            <circle cx="190" cy="50.6" r="2.5" fill="var(--av-village-cloak, #2d3a4b)" />
          </g>
          <g className="av-village__part-detail">
            <g className="av-village__steam">
              <path
                d="M188.8 47.4Q187.8 44.5 189.4 42M191.2 47.4Q192.2 44.5 190.6 42"
                fill="none"
                stroke="var(--av-village-snow-shade, #cbd5e1)"
                strokeWidth="0.9"
                strokeLinecap="round"
              />
            </g>
          </g>
        </>
      );
    case 11:
      return (
        <>
          <g className="av-village__part-base">
            <ellipse cx="267" cy="61.4" rx="16.5" ry="1.8" fill="var(--av-village-snow-shade, #cbd5e1)" />
          </g>
          <g className="av-village__part-body">
            <path d="M252 61V55.2H282V61Z" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
          <g className="av-village__part-detail">
            <path d="M259 55.2V61M267 55.2V61M275 55.2V61M252 55.2H282" stroke="var(--av-village-snow-shade, #cbd5e1)" strokeWidth="0.8" />
          </g>
        </>
      );
    case 12:
      return (
        <>
          <g className="av-village__part-base">
            <path d="M252.5 55.2C253.4 49.8 256 46 259.5 44H274.5C278 46 280.6 49.8 281.5 55.2Z" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
          <g className="av-village__part-body">
            <path
              d="M254.5 49.5H279.5M261 44V49.5M270 44V49.5M257 49.5V55.2M266 49.5V55.2M275 49.5V55.2"
              stroke="var(--av-village-snow-shade, #cbd5e1)"
              strokeWidth="0.8"
            />
          </g>
          <g className="av-village__part-detail">
            <path d="M274.5 44C278 46 280.6 49.8 281.5 55.2L277 55.2C276.4 50.6 274.4 47 271.5 44Z" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.45" />
          </g>
        </>
      );
    case 13:
      return (
        <>
          <g className="av-village__part-base">
            <path d="M244 61V54.2C244 50.5 247.5 49 254.5 49.6V61Z" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
          <g className="av-village__part-body">
            <path d="M259.5 44C261.8 40.5 264.4 39 267 39C269.6 39 272.2 40.5 274.5 44Z" fill="var(--av-village-snow, #e2e8f0)" />
            <path d="M246.2 61V55.6C246.2 53.5 249.8 53.5 249.8 55.6V61Z" fill="var(--av-village-cloak, #2d3a4b)" />
          </g>
          <g className="av-village__part-detail">
            <path d="M244.5 54.4C244.5 51.2 248.2 50 253.5 50.4" fill="none" stroke="var(--av-village-snow-shade, #cbd5e1)" strokeWidth="0.8" />
          </g>
        </>
      );
    case 14:
      return (
        <>
          <g className="av-village__part-base">
            <path d="M246.4 61V55.8C246.4 53.9 249.6 53.9 249.6 55.8V61Z" fill="var(--av-village-ember, #f59e0b)" />
          </g>
          <g className="av-village__part-body">
            <ellipse cx="248" cy="61.4" rx="4.5" ry="1.2" fill="var(--av-village-glow, #fbbf24)" opacity="0.45" />
          </g>
          <g className="av-village__part-detail">
            <circle className="av-village__glow" cx="248" cy="57.5" r="6.2" fill="var(--av-village-glow, #fbbf24)" opacity="0.3" />
          </g>
        </>
      );
    case 15:
      return (
        <>
          <g className="av-village__part-base">
            <ellipse cx="330" cy="62.4" rx="21" ry="3.1" fill="var(--av-village-ice, #79acd6)" />
          </g>
          <g className="av-village__part-body">
            <ellipse cx="334.5" cy="62" rx="4.4" ry="1.4" fill="var(--av-village-cloak, #2d3a4b)" stroke="var(--av-village-snow, #e2e8f0)" strokeWidth="0.7" />
          </g>
          <g className="av-village__part-detail">
            <path d="M324.5 61.5Q326.8 59.4 329 61.5Z" fill="var(--av-village-snow-shade, #cbd5e1)" />
          </g>
        </>
      );
    case 16:
      return (
        <>
          <g className="av-village__part-base">
            <path
              d="M315.5 61L316.5 55.5H320.5L321.5 61M315.2 55.5H321.8"
              stroke="var(--av-village-wood, #7c5638)"
              strokeWidth="1.3"
              strokeLinecap="round"
              fill="none"
            />
          </g>
          <g className="av-village__part-body">
            <polygon points="323.5,56.5 327.5,56.5 327,61 324,61" fill="var(--av-village-wood, #7c5638)" />
            <line x1="323.2" y1="56.5" x2="327.8" y2="56.5" stroke="var(--av-village-stone, #64748b)" strokeWidth="0.9" />
          </g>
          <g className="av-village__part-detail">
            <path d="M319.5 56L334.5 45.2" stroke="var(--av-village-wood, #7c5638)" strokeWidth="1.1" strokeLinecap="round" />
          </g>
        </>
      );
    case 17:
      return (
        <>
          <g className="av-village__part-base">
            <line x1="334.5" y1="45.2" x2="334.5" y2="60.2" stroke="var(--av-village-snow, #e2e8f0)" strokeWidth="0.7" />
          </g>
          <g className="av-village__part-body">
            <g className="av-village__bobber">
              <circle cx="334.5" cy="60.2" r="1.2" fill="var(--av-village-scarf, #c2413b)" />
              <path d="M333.3 60.2A1.2 1.2 0 0 1 335.7 60.2Z" fill="var(--av-village-snow, #e2e8f0)" />
            </g>
          </g>
          <g className="av-village__part-detail">
            <path d="M341.5 60.6Q344.2 59.2 346.6 60.6Q344.2 62 341.5 60.6ZM346.4 60.6L348 59.5L348 61.7Z" fill="var(--av-village-cloak, #2d3a4b)" opacity="0.85" />
          </g>
        </>
      );
    case 18:
      return (
        <>
          <g className="av-village__part-base">
            <path
              d="M377.5 61H392.5C395 61 395.8 58.6 394.2 57.6"
              fill="none"
              stroke="var(--av-village-wood, #7c5638)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
          <g className="av-village__part-body">
            <rect x="380" y="54.5" width="11" height="5.6" rx="1.8" fill="var(--av-village-cloak, #2d3a4b)" />
          </g>
          <g className="av-village__part-detail">
            <line x1="383" y1="54.5" x2="383" y2="60.1" stroke="var(--av-village-scarf, #c2413b)" strokeWidth="1" />
            <line x1="388" y1="54.5" x2="388" y2="60.1" stroke="var(--av-village-scarf, #c2413b)" strokeWidth="1" />
          </g>
        </>
      );
    case 19:
      return (
        <>
          <g className="av-village__part-base">
            <path
              d="M361 62V43.5H365M403 62V43.5H399"
              fill="none"
              stroke="var(--av-village-wood, #7c5638)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
          <g className="av-village__part-body">
            <rect
              x="363.6"
              y="45.2"
              width="2.6"
              height="3.4"
              rx="0.5"
              fill="var(--av-village-ember, #f59e0b)"
              stroke="var(--av-village-cloak, #2d3a4b)"
              strokeWidth="0.6"
            />
            <rect
              x="397.8"
              y="45.2"
              width="2.6"
              height="3.4"
              rx="0.5"
              fill="var(--av-village-ember, #f59e0b)"
              stroke="var(--av-village-cloak, #2d3a4b)"
              strokeWidth="0.6"
            />
          </g>
          <g className="av-village__part-detail">
            <g className="av-village__glow">
              <circle cx="364.9" cy="46.9" r="5.2" fill="var(--av-village-glow, #fbbf24)" opacity="0.32" />
              <circle cx="399.1" cy="46.9" r="5.2" fill="var(--av-village-glow, #fbbf24)" opacity="0.32" />
            </g>
          </g>
        </>
      );
    case 20:
      return (
        <>
          <g className="av-village__part-base">
            <ellipse cx="358" cy="64" rx="2.2" ry="0.9" fill="var(--av-village-stone, #64748b)" />
            <ellipse cx="366" cy="63.6" rx="2.3" ry="0.9" fill="var(--av-village-stone, #64748b)" />
            <ellipse cx="376" cy="64.1" rx="2.3" ry="0.9" fill="var(--av-village-stone, #64748b)" />
            <ellipse cx="386" cy="63.7" rx="2.2" ry="0.9" fill="var(--av-village-stone, #64748b)" />
          </g>
          <g className="av-village__part-body">
            <rect x="371" y="47" width="2" height="15" fill="var(--av-village-wood, #7c5638)" />
            <polygon points="366,48.5 375,48.5 377,50.2 375,51.9 366,51.9" fill="var(--av-village-wood, #7c5638)" />
            <polygon points="369,53 378,53 378,56.2 369,56.2 367,54.6" fill="var(--av-village-wood, #7c5638)" />
          </g>
          <g className="av-village__part-detail">
            <path d="M366.5 48.5H375L376.5 49.4H366.5Z" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
        </>
      );
    case 21:
      return (
        <>
          <g className="av-village__part-base">
            <rect x="417" y="59.8" width="38" height="2.4" rx="0.8" fill="var(--av-village-wood, #7c5638)" />
          </g>
          <g className="av-village__part-body">
            <path
              d="M418.5 60L436 31.5L453.5 60"
              fill="none"
              stroke="var(--av-village-wood, #7c5638)"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <line x1="424.5" y1="50" x2="447.5" y2="50" stroke="var(--av-village-wood, #7c5638)" strokeWidth="1.6" />
          </g>
          <g className="av-village__part-detail">
            <line x1="436" y1="32" x2="436" y2="50" stroke="var(--av-village-wood, #7c5638)" strokeWidth="1.2" />
          </g>
        </>
      );
    case 22:
      return (
        <>
          <g className="av-village__part-base">
            <polygon points="420.5,60 436,34.5 451.5,60" fill="var(--av-village-wood, #7c5638)" />
            <rect x="428" y="50.5" width="5.4" height="9.5" rx="0.6" fill="var(--av-village-cloak, #2d3a4b)" />
          </g>
          <g className="av-village__part-body">
            <polygon points="415.2,60 436,27.5 456.8,60 452,60 436,34 420,60" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
          <g className="av-village__part-detail">
            <g className="av-village__glow">
              <rect x="436.8" y="47" width="5.8" height="5.8" rx="0.6" fill="var(--av-village-glow, #fbbf24)" />
              <line x1="439.7" y1="47" x2="439.7" y2="52.8" stroke="var(--av-village-wood, #7c5638)" strokeWidth="0.7" />
              <line x1="436.8" y1="49.9" x2="442.6" y2="49.9" stroke="var(--av-village-wood, #7c5638)" strokeWidth="0.7" />
            </g>
          </g>
        </>
      );
    case 23:
      return (
        <>
          <g className="av-village__part-base">
            <rect x="444" y="31.5" width="5.2" height="9.5" fill="var(--av-village-stone, #64748b)" />
          </g>
          <g className="av-village__part-body">
            <rect x="443.2" y="29.8" width="6.8" height="2" rx="0.6" fill="var(--av-village-stone, #64748b)" />
            <rect x="443.6" y="28.9" width="6" height="1.1" rx="0.5" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
          <g className="av-village__part-detail">
            <g className="av-village__smoke">
              <circle cx="446.6" cy="25.5" r="1.6" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.75" />
              <circle cx="448.2" cy="21.5" r="2.1" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.55" />
              <circle cx="446.8" cy="16.8" r="2.5" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.38" />
            </g>
          </g>
        </>
      );
    case 24:
      return (
        <>
          <g className="av-village__part-base">
            <rect x="155.8" y="54.5" width="4.4" height="7.5" fill="var(--av-village-wood, #7c5638)" />
          </g>
          <g className="av-village__part-body">
            <polygon points="158,13 148.5,26.5 167.5,26.5" fill="var(--av-village-pine, #2f5d50)" />
            <polygon points="158,21 145.5,36 170.5,36" fill="var(--av-village-pine, #2f5d50)" />
            <polygon points="158,29.5 142.5,46 173.5,46" fill="var(--av-village-pine, #2f5d50)" />
            <polygon points="158,39 140,56.5 176,56.5" fill="var(--av-village-pine, #2f5d50)" />
            <polygon points="158,13 154,19 162,19" fill="var(--av-village-snow, #e2e8f0)" />
          </g>
          <g className="av-village__part-detail">
            <g className="av-village__glow">
              <circle cx="155" cy="24" r="1.1" fill="var(--av-village-glow, #fbbf24)" />
              <circle cx="161.5" cy="32.5" r="1.1" fill="var(--av-village-glow, #fbbf24)" />
              <circle cx="152.5" cy="40.5" r="1.1" fill="var(--av-village-glow, #fbbf24)" />
              <circle cx="164" cy="43.5" r="1.1" fill="var(--av-village-glow, #fbbf24)" />
              <circle cx="149" cy="51.5" r="1.1" fill="var(--av-village-glow, #fbbf24)" />
              <circle cx="166.5" cy="52.5" r="1.1" fill="var(--av-village-glow, #fbbf24)" />
            </g>
          </g>
        </>
      );
    case 25:
      return (
        <>
          <g className="av-village__part-base">
            <path
              d="M152 27.5Q158 31 164 27.5M147.5 38Q158 42.5 168.5 38M144.5 48.5Q158 53.5 171.5 48.5"
              fill="none"
              stroke="var(--av-village-scarf, #c2413b)"
              strokeWidth="1"
              strokeLinecap="round"
            />
          </g>
          <g className="av-village__part-body">
            <polygon
              points="158,4.2 159.3,7.8 163,9.2 159.3,10.6 158,14.2 156.7,10.6 153,9.2 156.7,7.8"
              fill="var(--av-village-glow, #fbbf24)"
            />
          </g>
          <g className="av-village__part-detail">
            <g className="av-village__glow">
              <circle cx="158" cy="9.2" r="6.2" fill="var(--av-village-glow, #fbbf24)" opacity="0.3" />
              <circle cx="96" cy="11" r="1" fill="var(--av-village-glow, #fbbf24)" />
              <circle cx="224" cy="9" r="1.1" fill="var(--av-village-glow, #fbbf24)" />
              <circle cx="340" cy="12" r="1" fill="var(--av-village-glow, #fbbf24)" />
            </g>
          </g>
        </>
      );
    default:
      return (
        <>
          <g className="av-village__part-base" />
          <g className="av-village__part-body" />
          <g className="av-village__part-detail" />
        </>
      );
  }
}

function renderKeeperProp(
  action: VillageAction,
  activeDay: number | null
): React.ReactNode {
  switch (action) {
    case "none":
      return null;
    case "walk":
      return (
        <line
          x1="3.8"
          y1="50"
          x2="5.2"
          y2="62"
          stroke="var(--av-village-wood, #7c5638)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      );
    case "build":
      return (
        <path
          d="M3.2 54.5L6.2 52.5M5.2 51.2L7.2 53.6"
          stroke="var(--av-village-wood, #7c5638)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      );
    case "roll":
      return (
        <circle
          cx="4.6"
          cy="54.5"
          r="2.4"
          fill="var(--av-village-snow, #e2e8f0)"
          stroke="var(--av-village-snow-shade, #cbd5e1)"
          strokeWidth="0.6"
        />
      );
    case "chop":
      return (
        <>
          <path
            d="M3.2 55.2L6.6 51.4"
            stroke="var(--av-village-wood, #7c5638)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <polygon
            points="5.6,50.8 7.6,51.8 6.4,53.2"
            fill="var(--av-village-stone, #64748b)"
          />
        </>
      );
    case "stack":
      return (
        <rect
          x="2.6"
          y="52.2"
          width="4.2"
          height="2.8"
          rx="0.6"
          fill="var(--av-village-snow, #e2e8f0)"
          stroke="var(--av-village-snow-shade, #cbd5e1)"
          strokeWidth="0.6"
        />
      );
    case "lantern":
      return (
        <g className="av-village__glow">
          <circle
            cx="5.2"
            cy="55.5"
            r="3.8"
            fill="var(--av-village-glow, #fbbf24)"
            opacity="0.38"
          />
          <rect
            x="4.2"
            y="54"
            width="2"
            height="2.8"
            rx="0.4"
            fill="var(--av-village-ember, #f59e0b)"
            stroke="var(--av-village-cloak, #2d3a4b)"
            strokeWidth="0.5"
          />
        </g>
      );
    case "dig":
      return (
        <>
          <line
            x1="3.2"
            y1="51"
            x2="6.4"
            y2="59.5"
            stroke="var(--av-village-wood, #7c5638)"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <polygon
            points="5.2,59 7.4,58.4 7.2,61.2 5.4,61"
            fill="var(--av-village-stone, #64748b)"
          />
        </>
      );
    case "fish":
      return (
        <>
          <path
            d="M3 55.5L8.5 49.5"
            stroke="var(--av-village-wood, #7c5638)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <line
            x1="8.5"
            y1="49.5"
            x2="8.5"
            y2="57.5"
            stroke="var(--av-village-ice, #79acd6)"
            strokeWidth="0.7"
          />
        </>
      );
    case "rest":
      if (activeDay !== null && activeDay < 9) {
        return (
          <g className="av-village__glow">
            <circle
              cx="5.2"
              cy="55.5"
              r="3.8"
              fill="var(--av-village-glow, #fbbf24)"
              opacity="0.38"
            />
            <rect
              x="4.2"
              y="54"
              width="2"
              height="2.8"
              rx="0.4"
              fill="var(--av-village-ember, #f59e0b)"
              stroke="var(--av-village-cloak, #2d3a4b)"
              strokeWidth="0.5"
            />
          </g>
        );
      }
      return (
        <>
          <rect
            x="3.2"
            y="53.4"
            width="2.6"
            height="2.6"
            rx="0.5"
            fill="var(--av-village-scarf, #c2413b)"
          />
          <path
            className="av-village__steam"
            d="M4 52.2Q3.5 50.8 4.4 49.5M5.2 52.2Q5.8 50.8 5 49.5"
            fill="none"
            stroke="var(--av-village-snow-shade, #cbd5e1)"
            strokeWidth="0.7"
            strokeLinecap="round"
          />
        </>
      );
  }
}

export function SnowVillage({
  children,
  surface = "card",
  date,
  workDuration = VILLAGE_DEFAULT_DURATION,
  elapsed,
  progress,
  still = false,
  persist = true,
  storageKey = "default",
}: SnowVillageProps) {
  const dur = toU32(workDuration);
  const isControlled = elapsed !== undefined || progress !== undefined;
  const canPersist =
    persist &&
    date === undefined &&
    elapsed === undefined &&
    progress === undefined;
  const fullStorageKey = `anvil:snow-village:v1:${storageKey}`;

  // SSR-safe initial state: never read localStorage, matchMedia, or document.visibilityState during render.
  const [todayIso, setTodayIso] = React.useState<string>(() => localTodayIso());
  const [liveElapsed, setLiveElapsed] = React.useState<number>(0);
  const [animAnchorElapsed, setAnimAnchorElapsed] = React.useState<number>(0);
  const [animClockGeneration, setAnimClockGeneration] =
    React.useState<number>(0);
  const [reducedMotion, setReducedMotion] = React.useState<boolean>(false);
  const [isVisible, setIsVisible] = React.useState<boolean>(true);

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const latestElapsedRef = React.useRef<number>(0);
  const hydratedKeyRef = React.useRef<string | null>(null);
  const prevClockPropsRef = React.useRef<{
    date: string | undefined;
    dur: number;
    elapsed: number | undefined;
    progress: number | undefined;
  }>({
    date,
    dur,
    elapsed,
    progress,
  });

  // Sync reduced-motion media query and document visibility inside useEffect.
  React.useEffect(() => {
    if (typeof document !== "undefined") {
      setIsVisible(document.visibilityState === "visible");
    }
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mql.matches);
    const onChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
    };
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    }
    return undefined;
  }, []);

  // Handle explicit clock/date prop changes while mounted and restart build animations.
  React.useEffect(() => {
    const prev = prevClockPropsRef.current;
    const dateChanged = prev.date !== date;
    const durChanged = prev.dur !== dur;
    const elapsedChanged = prev.elapsed !== elapsed;
    const progressChanged = prev.progress !== progress;

    if (!dateChanged && !durChanged && !elapsedChanged && !progressChanged) {
      return;
    }

    prevClockPropsRef.current = { date, dur, elapsed, progress };

    if (!isControlled) {
      if (dateChanged && !canPersist) {
        latestElapsedRef.current = 0;
        setLiveElapsed(0);
        setAnimAnchorElapsed(0);
      } else if (durChanged && !canPersist) {
        const clamped = Math.min(latestElapsedRef.current, dur);
        latestElapsedRef.current = clamped;
        setLiveElapsed(clamped);
        setAnimAnchorElapsed(clamped);
      }
    }

    setAnimClockGeneration((g) => g + 1);
  }, [canPersist, date, dur, elapsed, isControlled, progress]);

  // Sync local calendar date and hydrate persisted elapsed progress on mount / key change.
  React.useEffect(() => {
    const currentToday = localTodayIso();
    setTodayIso(currentToday);

    if (!canPersist) {
      hydratedKeyRef.current = null;
      return;
    }

    const restored = readStoredElapsed(fullStorageKey, currentToday, dur);
    latestElapsedRef.current = restored;
    hydratedKeyRef.current = fullStorageKey;
    setLiveElapsed(restored);
    setAnimAnchorElapsed(restored);
    if (restored > 0) {
      setAnimClockGeneration((g) => g + 1);
    }
  }, [canPersist, fullStorageKey, dur]);

  const effectiveDate = date !== undefined ? date : todayIso;
  const resolvedElapsed =
    elapsed !== undefined ? toU32(elapsed) : liveElapsed;

  const state = React.useMemo(
    () => villageSeasonState(effectiveDate, dur, resolvedElapsed, progress),
    [effectiveDate, dur, resolvedElapsed, progress]
  );

  React.useEffect(() => {
    latestElapsedRef.current =
      elapsed !== undefined ? toU32(elapsed) : Math.min(liveElapsed, dur);
  }, [dur, elapsed, liveElapsed]);

  // 1s visibility-aware ticker and 5s + lifecycle persistence flush.
  React.useEffect(() => {
    const isBuilding = state.season.kind === "building";
    const isControlledClock =
      elapsed !== undefined || state.isPinned;

    const flush = () => {
      if (
        canPersist &&
        dur > 0 &&
        isBuilding &&
        hydratedKeyRef.current === fullStorageKey
      ) {
        writeStoredElapsed(fullStorageKey, todayIso, latestElapsedRef.current);
      }
    };

    const handlePageHide = () => {
      flush();
    };

    const handleVisibilityChange = () => {
      if (typeof document === "undefined") {
        return;
      }
      const visible = document.visibilityState === "visible";
      setIsVisible(visible);
      if (!visible) {
        flush();
      } else {
        let resumedElapsed = Math.min(latestElapsedRef.current, dur);
        if (date === undefined) {
          const nowIso = localTodayIso();
          if (nowIso !== todayIso) {
            setTodayIso(nowIso);
            resumedElapsed = 0;
            latestElapsedRef.current = 0;
            setLiveElapsed(0);
          }
        }
        if (!isControlled) {
          setAnimAnchorElapsed(resumedElapsed);
        }
        setAnimClockGeneration((g) => g + 1);
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", handlePageHide);
    }

    let intervalId: ReturnType<typeof setInterval> | undefined;
    const canTick =
      isBuilding &&
      !isControlledClock &&
      !still &&
      !reducedMotion &&
      isVisible &&
      !state.isDayComplete;

    if (canTick && typeof document !== "undefined") {
      intervalId = setInterval(() => {
        if (document.visibilityState !== "visible") {
          return;
        }
        setLiveElapsed((prev) => {
          const clampedPrev = Math.min(prev, dur);
          if (clampedPrev >= dur) {
            return dur;
          }
          const next = Math.min(dur, clampedPrev + 1);
          latestElapsedRef.current = next;
          if (
            canPersist &&
            hydratedKeyRef.current === fullStorageKey &&
            (next % 5 === 0 || next === dur)
          ) {
            writeStoredElapsed(fullStorageKey, todayIso, next);
          }
          return next;
        });
      }, 1000);
    }

    return () => {
      if (intervalId !== undefined) {
        clearInterval(intervalId);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("pagehide", handlePageHide);
      }
      flush();
    };
  }, [
    canPersist,
    date,
    dur,
    elapsed,
    fullStorageKey,
    isControlled,
    isVisible,
    reducedMotion,
    state.isDayComplete,
    state.isPinned,
    state.season.kind,
    still,
    todayIso,
  ]);

  // Restart CSS build animations cleanly when animation clock generation advances.
  React.useEffect(() => {
    if (animClockGeneration === 0) {
      return;
    }
    restartBuildAnimations(rootRef.current);
  }, [animClockGeneration]);

  const rootClass = villageRootClass(surface, state, still);
  const anchorDelayCs = isControlled
    ? undefined
    : Math.min(toU32(animAnchorElapsed), dur) * 100;
  const rootStyle = villageRootStyleObject(state, dur, anchorDelayCs);
  const isBuildingActive =
    state.season.kind === "building" && !state.isDayComplete;
  const foxVisible = showsFox(state);
  const foxArriving = state.activeDay === 10 && !state.isDayComplete;

  return (
    <div
      ref={rootRef}
      className={rootClass}
      data-supply-dir={
        isBuildingActive && state.supplyX > state.actorX ? "right" : undefined
      }
      style={rootStyle}
    >
      <div className="av-village__stage" aria-hidden="true">
        <svg
          className="av-village__ground"
          viewBox="0 0 200 10"
          preserveAspectRatio="none"
          focusable="false"
        >
          <path d={VILLAGE_CAP_PATH} />
        </svg>
        <div className="av-village__viewport">
          <svg
            className="av-village__scene"
            viewBox="0 0 480 68"
            preserveAspectRatio="xMidYMax meet"
            focusable="false"
          >
          <path
            className="av-village__horizon"
            d="M0 68V62.5Q40 60.5 80 62Q130 63.5 180 61.5Q240 60 300 62Q360 63.5 420 61.5Q455 60.5 480 62V68Z"
            fill="var(--av-village-snow, #e2e8f0)"
          />
          {VILLAGE_MILESTONES.map((milestone) => (
            <g
              key={milestone.day}
              className={`av-village__day av-village__day--${dayStatus(milestone.day, state)}`}
              data-day={milestone.day}
            >
              {renderDayLayers(milestone.day)}
            </g>
          ))}
          {foxVisible && (
            <g
              className={
                foxArriving
                  ? "av-village__fox av-village__fox--arriving"
                  : "av-village__fox"
              }
            >
              <ellipse
                cx="220"
                cy="61.4"
                rx="5.2"
                ry="1.4"
                fill="var(--av-village-snow-shade, #cbd5e1)"
              />
              <path
                d="M215 61C215 57.5 218.5 55.8 221.8 56.4C224.2 56.9 225.4 58.9 225.2 61Z"
                fill="var(--av-village-fox, #c86432)"
              />
              <path
                d="M214.5 58.6L213.2 55.8L215.6 56.8L217 55.4L217.5 58.4Z"
                fill="var(--av-village-fox, #c86432)"
              />
              <circle
                cx="214.2"
                cy="58.8"
                r="0.5"
                fill="var(--av-village-cloak, #2d3a4b)"
              />
              <g className="av-village__fox-tail">
                <path
                  d="M224.2 60.6C227.5 60.2 228.8 57.6 226.8 56.4C225 55.3 223.2 57.2 224 59Z"
                  fill="var(--av-village-fox, #c86432)"
                />
                <path
                  d="M227.6 57.8C228.5 57 227.8 55.8 226.4 56.2C225.8 56.8 226.4 57.8 227.6 57.8Z"
                  fill="var(--av-village-snow, #e2e8f0)"
                />
              </g>
            </g>
          )}
          {state.season.kind !== "pre" && (
            <g className="av-village__keeper">
              <g className="av-village__keeper-shuttle">
                <g className="av-village__keeper-body">
                  <ellipse
                    cx="0"
                    cy="61.8"
                    rx="4.2"
                    ry="1.1"
                    fill="var(--av-village-snow-shade, #cbd5e1)"
                  />
                  <rect
                    x="-2.4"
                    y="58.5"
                    width="1.9"
                    height="3.4"
                    rx="0.8"
                    fill="var(--av-village-cloak, #2d3a4b)"
                  />
                  <rect
                    x="0.5"
                    y="58.5"
                    width="1.9"
                    height="3.4"
                    rx="0.8"
                    fill="var(--av-village-cloak, #2d3a4b)"
                  />
                  <path
                    d="M-4 59L-2.8 50.2C-2.5 48.6 2.5 48.6 2.8 50.2L4 59Z"
                    fill="var(--av-village-cloak, #2d3a4b)"
                  />
                  <circle
                    cx="0"
                    cy="47.2"
                    r="2.8"
                    fill="var(--av-village-cloak, #2d3a4b)"
                  />
                  <path
                    d="M-2.2 46.8C-2.2 44.8 2.2 44.8 2.2 46.8C2.2 47.7 1.4 48.6 0 48.6C-1.4 48.6 -2.2 47.7 -2.2 46.8Z"
                    fill="var(--av-village-snow, #e2e8f0)"
                    opacity="0.85"
                  />
                  <rect
                    x="-2.6"
                    y="49.6"
                    width="5.2"
                    height="1.7"
                    rx="0.8"
                    fill="var(--av-village-scarf, #c2413b)"
                  />
                  <path
                    className="av-village__keeper-scarf"
                    d="M-2.2 50.2C-4.8 50.4 -6.6 51.8 -7.2 53.5C-5.4 53.4 -3.6 52.4 -2 51.2Z"
                    fill="var(--av-village-scarf, #c2413b)"
                  />
                  <g className="av-village__keeper-prop">
                    {renderKeeperProp(state.action, state.activeDay)}
                  </g>
                </g>
              </g>
            </g>
          )}
          </svg>
        </div>
      </div>
      <div className="av-village__surface">
        <div className="av-village__content">{children}</div>
      </div>
    </div>
  );
}
