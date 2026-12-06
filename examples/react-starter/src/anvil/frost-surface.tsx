import * as React from "react";

export interface FrostSurfaceProps {
  children?: React.ReactNode;
  /** Number of falling snowflakes (clamped to 0-80). Defaults to 28. */
  flakes?: number;
  /** Seed for the deterministic flake layout (same markup on server and client). Defaults to 1. */
  seed?: number;
  /** Render flakes resting in place (no animation), e.g. behind a user pause toggle. */
  still?: boolean;
}

/** Snow-cap ridge drawn in a `0 0 200 10` viewBox (stretched to the surface width). */
export const FROST_CAP_PATH =
  "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";

export const FROST_MAX_FLAKES = 80;

export interface FrostFlake {
  x: string;
  y: string;
  size: string;
  duration: string;
  delay: string;
  drift: string;
  alpha: string;
}

/** Deterministic flake layout matching the Rust SSR and Dioxus generators. */
export function frostFlakes(count: number, seed: number): FrostFlake[] {
  const n = Number.isFinite(count)
    ? Math.max(0, Math.min(FROST_MAX_FLAKES, Math.floor(count)))
    : 0;
  let state = (Number.isFinite(seed) ? seed : 1) >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state >>> 8;
  };
  const tenths = (v: number) => `${Math.floor(v / 10)}.${v % 10}`;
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

export function FrostSurface({ children, flakes = 28, seed = 1, still = false }: FrostSurfaceProps) {
  const layout = React.useMemo(() => frostFlakes(flakes, seed), [flakes, seed]);
  return (
    <div className={still ? "av-frost av-frost--still" : "av-frost"}>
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
        <span className="av-frost__rime av-frost__rime--start" aria-hidden="true" />
        <span className="av-frost__rime av-frost__rime--end" aria-hidden="true" />
        <div className="av-frost__content">{children}</div>
      </div>
    </div>
  );
}
