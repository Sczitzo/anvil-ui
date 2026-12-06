import * as React from "react";

export type FrostWeather = "snow" | "blizzard" | "flurry" | "clear";
export type FrostDecor = "icicles" | "sparkle" | "candy-cane" | "aurora";
export type FrostSurfaceKind = "card" | "bare";
/** Northern lights palette (only used with the "aurora" decoration). */
export type FrostAuroraColor = "green" | "crimson" | "violet" | "ice" | "storm";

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
  /** Northern lights palette: "green" (default), "crimson", "violet", "ice", or "storm". */
  auroraColor?: FrostAuroraColor;
  /** "card" (bordered panel, default) or "bare" (decorates whatever element is inside). */
  surface?: FrostSurfaceKind;
  /** Seconds for the snow line and icicles to build up; 0 (default) = off. */
  grow?: number;
  /** Seconds of growth already elapsed (resume after reload). Read when the layers mount; decorations switched on mid-growth start their own clock from this value. */
  elapsed?: number;
}

/** Snow-cap ridge drawn in a `0 0 200 10` viewBox (stretched to the surface width). */
export const FROST_CAP_PATH =
  "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";

export const FROST_MAX_FLAKES = 80;
/** Icicles per corner patch. */
export const FROST_ICICLES = 6;
export const FROST_CANES = 5;

/** Candy cane hook drawn in a `0 0 12 24` viewBox (stroked twice: white base, red dashes). */
export const FROST_CANE_PATH = "M4 23V8.5a3.5 3.5 0 0 1 7 0V10";

/** Canonical decoration order used for class names in every adapter. */
export const FROST_DECOR: readonly FrostDecor[] = ["icicles", "sparkle", "candy-cane", "aurora"];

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
  duration: string;
  delay: string;
}

export interface FrostCane {
  x: string;
  rotate: string;
  scale: string;
  flip: string;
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

/** Deterministic icicle layout: two corner patches (bottom-left, bottom-right) of `perCorner` icicles, longest at the corner. Matches Rust and Dioxus. */
export function frostIcicles(perCorner: number, seed: number): FrostIcicle[] {
  const n = Number.isFinite(perCorner) ? Math.max(0, Math.min(20, Math.floor(perCorner))) : 0;
  const next = lcg(((Number.isFinite(seed) ? seed : 1) ^ 0x9e3779b9) >>> 0);
  const icicles: FrostIcicle[] = [];
  for (let side = 0; side < 2; side++) {
    let off = 2 + (next() % 4);
    for (let i = 0; i < n; i++) {
      const width = 2 + (next() % 3);
      const length = 5 + Math.floor(((n - i) * 18) / n) + (next() % 6);
      const dur = 7 + (next() % 6);
      const delay = next() % (dur * 10);
      icicles.push({
        x: side === 0 ? `${off}px` : `calc(100% - ${off + width}px)`,
        width: `${width}px`,
        length: `${length}px`,
        duration: `${dur}s`,
        delay: `-${tenths(delay)}s`,
      });
      off += 3 + (next() % 6);
    }
  }
  return icicles;
}

/** Deterministic candy cane layout (spread out with seeded jitter, tilt, size, mirror). */
export function frostCanes(count: number, seed: number): FrostCane[] {
  const n = Number.isFinite(count) ? Math.max(0, Math.min(12, Math.floor(count))) : 0;
  const next = lcg(((Number.isFinite(seed) ? seed : 1) ^ 0x85ebca6b) >>> 0);
  const canes: FrostCane[] = [];
  for (let i = 0; i < n; i++) {
    const base = Math.floor((i * 1000 + 500) / n);
    const x = Math.max(20, Math.min(920, base + (next() % 121) - 60));
    const rot = (next() % 57) - 28;
    const scale = 75 + (next() % 40);
    const flip = next() % 2 === 0 ? 1 : -1;
    canes.push({
      x: `${tenths(x)}%`,
      rotate: `${rot}deg`,
      scale: `${Math.floor(scale / 100)}.${String(scale % 100).padStart(2, "0")}`,
      flip: `${flip}`,
    });
  }
  return canes;
}

/** Root class list shared by every adapter (decorations in FROST_DECOR order). */
export function frostRootClass(
  weather: FrostWeather,
  decor: readonly FrostDecor[],
  auroraColor: FrostAuroraColor,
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
  if (decor.includes("aurora") && auroraColor !== "green") cls.push(`av-frost--aurora-${auroraColor}`);
  return cls.join(" ");
}

export function FrostSurface({
  children,
  flakes,
  seed = 1,
  still = false,
  weather = "snow",
  decor = [],
  auroraColor = "green",
  surface = "card",
  grow = 0,
  elapsed = 0,
}: FrostSurfaceProps) {
  const count = weather === "clear" ? 0 : flakes ?? WEATHER_FLAKES[weather];
  const layout = React.useMemo(() => frostFlakes(count, seed), [count, seed]);
  const hasIcicles = decor.includes("icicles");
  const icicles = React.useMemo(() => (hasIcicles ? frostIcicles(FROST_ICICLES, seed) : []), [hasIcicles, seed]);
  const hasCanes = decor.includes("candy-cane");
  const canes = React.useMemo(() => (hasCanes ? frostCanes(FROST_CANES, seed) : []), [hasCanes, seed]);
  const growS = toU32(grow);
  const rootStyle =
    growS > 0
      ? ({ "--av-frost-grow": `${growS}s`, "--av-frost-elapsed": `-${toU32(elapsed)}s` } as React.CSSProperties)
      : undefined;
  return (
    <div className={frostRootClass(weather, decor, auroraColor, surface, still, growS)} style={rootStyle}>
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
        {hasCanes && (
          <span className="av-frost__canes" aria-hidden="true">
            {canes.map((cane, i) => (
              <svg
                key={i}
                className="av-frost__cane"
                style={
                  {
                    "--av-frost-cx": cane.x,
                    "--av-frost-cr": cane.rotate,
                    "--av-frost-cs": cane.scale,
                    "--av-frost-cf": cane.flip,
                  } as React.CSSProperties
                }
                viewBox="0 0 12 24"
                focusable="false"
              >
                <path className="av-frost__cane-base" d={FROST_CANE_PATH} />
                <path className="av-frost__cane-stripe" d={FROST_CANE_PATH} />
              </svg>
            ))}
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
                    "--av-frost-idur": icicle.duration,
                    "--av-frost-idelay": icicle.delay,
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
