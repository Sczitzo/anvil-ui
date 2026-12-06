import * as React from "react";

export type FrostWeather = "snow" | "blizzard" | "flurry" | "clear";
export type FrostDecor =
  | "lights"
  | "icicles"
  | "sparkle"
  | "candy-cane"
  | "garland"
  | "aurora"
  | "frosted-glass";
export type FrostSurfaceKind = "card" | "bare";

export interface FrostSurfaceProps {
  children?: React.ReactNode;
  /** Number of falling snowflakes (clamped to 0-80). Defaults to the weather preset (snow 28, blizzard 70, flurry 12, clear 0). */
  flakes?: number;
  /** Seed for the deterministic layout (same markup on server and client). Defaults to 1. */
  seed?: number;
  /** Freeze all motion (e.g. behind a user pause toggle); snow build-up pauses where it is. */
  still?: boolean;
  /** Weather preset. Defaults to "snow". */
  weather?: FrostWeather;
  /** Combinable decorations. */
  decor?: readonly FrostDecor[];
  /** "card" (bordered panel, default) or "bare" (decorates whatever element is inside). */
  surface?: FrostSurfaceKind;
  /** Seconds for the snow line, icicles and frosted glass to build up; 0 (default) = off. */
  grow?: number;
  /** Seconds of growth already elapsed (resume after reload). Read when the layers mount; decorations switched on mid-growth start their own clock from this value. */
  elapsed?: number;
}

/** Snow-cap ridge drawn in a `0 0 200 10` viewBox (stretched to the surface width). */
export const FROST_CAP_PATH =
  "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";

export const FROST_MAX_FLAKES = 80;
export const FROST_ICICLES = 14;

/** Canonical decoration order used for class names in every adapter. */
export const FROST_DECOR: readonly FrostDecor[] = [
  "lights",
  "icicles",
  "sparkle",
  "candy-cane",
  "garland",
  "aurora",
  "frosted-glass",
];

const WEATHER_FLAKES: Record<FrostWeather, number> = { snow: 28, blizzard: 70, flurry: 12, clear: 0 };

export interface FrostFlake {
  x: string;
  y: string;
  size: string;
  duration: string;
  delay: string;
  drift: string;
  alpha: string;
}

export interface FrostIcicle {
  x: string;
  width: string;
  length: string;
}

const toU32 = (v: number) =>
  Number.isNaN(v) ? 0 : Math.min(0xffffffff, Math.max(0, Math.floor(v === Infinity ? 0xffffffff : v))) >>> 0;
const tenths = (v: number) => `${Math.floor(v / 10)}.${v % 10}`;

function lcg(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state >>> 8;
  };
}

/** Deterministic flake layout matching the Rust SSR and Dioxus generators. */
export function frostFlakes(count: number, seed: number): FrostFlake[] {
  const n = Number.isFinite(count) ? Math.max(0, Math.min(FROST_MAX_FLAKES, Math.floor(count))) : 0;
  const next = lcg(Number.isFinite(seed) ? seed : 1);
  const flakes: FrostFlake[] = [];
  for (let i = 0; i < n; i++) {
    const x = next() % 1000;
    const y = next() % 90;
    const size = 12 + (next() % 18);
    const dur = 7 + (next() % 9);
    const delay = next() % (dur * 10);
    const drift = (next() % 25) - 12;
    const alpha = 45 + (next() % 50);
    flakes.push({
      x: `${tenths(x)}%`,
      y: `${y}%`,
      size: `${tenths(size)}px`,
      duration: `${dur}s`,
      delay: `-${tenths(delay)}s`,
      drift: `${drift}px`,
      alpha: `0.${alpha}`,
    });
  }
  return flakes;
}

/** Deterministic icicle layout (evenly spaced with seeded jitter), matching Rust and Dioxus. */
export function frostIcicles(count: number, seed: number): FrostIcicle[] {
  const n = Number.isFinite(count) ? Math.max(0, Math.min(40, Math.floor(count))) : 0;
  const next = lcg(((Number.isFinite(seed) ? seed : 1) ^ 0x9e3779b9) >>> 0);
  const icicles: FrostIcicle[] = [];
  for (let i = 0; i < n; i++) {
    const base = Math.floor((i * 1000 + 500) / n);
    const x = Math.max(0, Math.min(980, base + (next() % 31) - 15));
    const width = 4 + (next() % 5);
    const length = 6 + (next() % 16);
    icicles.push({ x: `${tenths(x)}%`, width: `${width}px`, length: `${length}px` });
  }
  return icicles;
}

/** Root class list shared by every adapter (decorations in FROST_DECOR order). */
export function frostRootClass(
  weather: FrostWeather,
  decor: readonly FrostDecor[],
  surface: FrostSurfaceKind,
  still: boolean,
  grow: number
): string {
  const cls = ["av-frost"];
  if (still) cls.push("av-frost--still");
  if (weather !== "snow") cls.push(`av-frost--${weather}`);
  if (surface === "bare") cls.push("av-frost--bare");
  if (toU32(grow) > 0) cls.push("av-frost--grow");
  for (const d of FROST_DECOR) if (decor.includes(d)) cls.push(`av-frost--${d}`);
  return cls.join(" ");
}

export function FrostSurface({
  children,
  flakes,
  seed = 1,
  still = false,
  weather = "snow",
  decor = [],
  surface = "card",
  grow = 0,
  elapsed = 0,
}: FrostSurfaceProps) {
  const count = weather === "clear" ? 0 : flakes ?? WEATHER_FLAKES[weather];
  const layout = React.useMemo(() => frostFlakes(count, seed), [count, seed]);
  const hasIcicles = decor.includes("icicles");
  const icicles = React.useMemo(() => (hasIcicles ? frostIcicles(FROST_ICICLES, seed) : []), [hasIcicles, seed]);
  const growS = toU32(grow);
  const rootStyle =
    growS > 0
      ? ({ "--av-frost-grow": `${growS}s`, "--av-frost-elapsed": `-${toU32(elapsed)}s` } as React.CSSProperties)
      : undefined;
  return (
    <div className={frostRootClass(weather, decor, surface, still, growS)} style={rootStyle}>
      <div className="av-frost__sky" aria-hidden="true">
        {layout.map((flake, i) => (
          <span
            key={i}
            className="av-frost__flake"
            style={
              {
                "--av-frost-x": flake.x,
                "--av-frost-y": flake.y,
                "--av-frost-size": flake.size,
                "--av-frost-dur": flake.duration,
                "--av-frost-delay": flake.delay,
                "--av-frost-drift": flake.drift,
                "--av-frost-alpha": flake.alpha,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="av-frost__surface">
        <svg
          className="av-frost__cap"
          viewBox="0 0 200 10"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d={FROST_CAP_PATH} />
        </svg>
        {decor.includes("garland") && <span className="av-frost__garland" aria-hidden="true" />}
        {decor.includes("lights") && (
          <span className="av-frost__lights" aria-hidden="true">
            <span className="av-frost__bulb av-frost__bulb--1" />
            <span className="av-frost__bulb av-frost__bulb--2" />
            <span className="av-frost__bulb av-frost__bulb--3" />
          </span>
        )}
        <span className="av-frost__rime av-frost__rime--start" aria-hidden="true" />
        <span className="av-frost__rime av-frost__rime--end" aria-hidden="true" />
        {hasIcicles && (
          <span className="av-frost__icicles" aria-hidden="true">
            {icicles.map((icicle, i) => (
              <span
                key={i}
                className="av-frost__icicle"
                style={
                  {
                    "--av-frost-ix": icicle.x,
                    "--av-frost-iw": icicle.width,
                    "--av-frost-ilen": icicle.length,
                  } as React.CSSProperties
                }
              />
            ))}
          </span>
        )}
        <div className="av-frost__content">{children}</div>
      </div>
    </div>
  );
}
