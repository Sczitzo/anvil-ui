#!/usr/bin/env python3
"""Multi-language design token compiler and WCAG 2.1 contrast validator for anvil-ui."""

from __future__ import annotations

import argparse
import colorsys
import json
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_THEMES_PATH = REPO_ROOT / "core" / "tokens" / "themes.json"

COLOR_FIELDS = [
    "bg",
    "surface",
    "surfaceMuted",
    "text",
    "textMuted",
    "border",
    "borderStrong",
    "primary",
    "primaryText",
    "secondary",
    "secondaryText",
    "accent",
    "accentText",
    "danger",
    "dangerText",
    "success",
    "successText",
    "warning",
    "warningText",
    "focusRing",
    "surfaceHover",
    "surfacePressed",
    "surfaceSelected",
    "borderInteractive",
    "primaryHover",
    "dangerHover",
    "disabledSurface",
    "disabledText",
]

TEXT_CONTRAST_PAIRS = [
    ("text", "bg"),
    ("text", "surface"),
    ("text", "surfaceMuted"),
    ("text", "surfaceHover"),
    ("text", "surfacePressed"),
    ("text", "surfaceSelected"),
    ("textMuted", "bg"),
    ("textMuted", "surface"),
    ("textMuted", "surfaceMuted"),
    ("textMuted", "surfaceHover"),
    ("textMuted", "surfacePressed"),
    ("textMuted", "surfaceSelected"),
    ("primaryText", "primary"),
    ("primaryText", "primaryHover"),
    ("secondaryText", "secondary"),
    ("accentText", "accent"),
    ("dangerText", "danger"),
    ("dangerText", "dangerHover"),
    ("danger", "bg"),
    ("danger", "surface"),
    ("danger", "surfaceMuted"),
    ("successText", "success"),
    ("warningText", "warning"),
]

UI_CONTRAST_PAIRS = [
    ("borderInteractive", "bg"),
    ("borderInteractive", "surface"),
    ("borderInteractive", "surfaceMuted"),
    ("borderStrong", "bg"),
    ("borderStrong", "surface"),
    ("borderStrong", "surfaceMuted"),
    ("borderStrong", "surfaceHover"),
    ("borderStrong", "surfacePressed"),
    ("borderStrong", "surfaceSelected"),
    ("borderStrong", "secondary"),
    ("focusRing", "bg"),
    ("focusRing", "surface"),
    ("focusRing", "surfaceMuted"),
    ("focusRing", "surfaceSelected"),
    ("disabledText", "disabledSurface"),
]


def hex_to_rgb(hex_color: str) -> tuple[int, int, int]:
    value = hex_color.strip().lstrip("#")
    if len(value) != 6:
        raise ValueError(f"Expected #RRGGBB hex color, got: {hex_color!r}")
    return int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16)


def relative_luminance(hex_color: str) -> float:
    def channel(c: int) -> float:
        s = c / 255.0
        return s / 12.92 if s <= 0.04045 else ((s + 0.055) / 1.055) ** 2.4

    r, g, b = hex_to_rgb(hex_color)
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)


def contrast_ratio(fg_hex: str, bg_hex: str) -> float:
    l1 = relative_luminance(fg_hex)
    l2 = relative_luminance(bg_hex)
    lighter, darker = max(l1, l2), min(l1, l2)
    return (lighter + 0.05) / (darker + 0.05)


def validate_themes(
    data: dict[str, Any],
    min_text_ratio: float = 4.5,
    min_ui_ratio: float = 3.0,
) -> list[str]:
    failures: list[str] = []
    for root_key in ("defaultTheme", "defaultMode", "spacing", "motion"):
        if root_key not in data:
            failures.append(f"Root schema missing '{root_key}'")

    themes = data.get("themes", {})
    if not themes:
        return ["No themes defined in themes.json"]

    for theme_name, theme in themes.items():
        for req_group, req_keys in (
            ("fonts", ("display", "sans", "mono")),
            ("radii", ("sm", "md", "lg", "pill")),
            ("shadows", ("sm", "md", "lg")),
        ):
            grp = theme.get(req_group)
            if not isinstance(grp, dict):
                failures.append(f"{theme_name}: missing '{req_group}'")
            else:
                for k in req_keys:
                    if k not in grp:
                        failures.append(f"{theme_name}.{req_group}: missing '{k}'")

        for mode_name in ("light", "dark"):
            palette = theme.get("modes", {}).get(mode_name)
            if not palette:
                failures.append(f"{theme_name}.{mode_name}: missing mode palette")
                continue
            for field in COLOR_FIELDS:
                if field not in palette:
                    failures.append(f"{theme_name}.{mode_name}: missing color '{field}'")
            for fg_key, bg_key in TEXT_CONTRAST_PAIRS:
                if fg_key in palette and bg_key in palette:
                    ratio = contrast_ratio(palette[fg_key], palette[bg_key])
                    if ratio < min_text_ratio:
                        failures.append(
                            f"{theme_name}.{mode_name}: text pair {fg_key} ({palette[fg_key]}) on "
                            f"{bg_key} ({palette[bg_key]}) contrast {ratio:.2f}:1 < {min_text_ratio:.1f}:1"
                        )
            for fg_key, bg_key in UI_CONTRAST_PAIRS:
                if fg_key in palette and bg_key in palette:
                    ratio = contrast_ratio(palette[fg_key], palette[bg_key])
                    if ratio < min_ui_ratio:
                        failures.append(
                            f"{theme_name}.{mode_name}: UI pair {fg_key} ({palette[fg_key]}) on "
                            f"{bg_key} ({palette[bg_key]}) contrast {ratio:.2f}:1 < {min_ui_ratio:.1f}:1"
                        )
    return failures


def split_camel(name: str, sep: str) -> str:
    return "".join(f"{sep}{ch.lower()}" if ch.isupper() else ch for ch in name)


def camel_to_kebab(name: str) -> str:
    return split_camel(name, "-")


def camel_to_snake(name: str) -> str:
    return split_camel(name, "_")


def pascal(name: str) -> str:
    return name[:1].upper() + name[1:]


def esc(value: str) -> str:
    return value.replace("\\", "\\\\").replace('"', '\\"')


def render_css(data: dict[str, Any]) -> str:
    lines = [
        "/* Generated by tools/generate_tokens.py from core/tokens/themes.json. Do not edit manually. */",
        "",
    ]

    default_theme = data["defaultTheme"]
    default_mode = data["defaultMode"]

    def emit_palette(theme: dict[str, Any], mode_name: str) -> None:
        lines.append(f"  color-scheme: {mode_name};")
        for fk, fv in theme["fonts"].items():
            lines.append(f"  --av-font-{fk}: {fv};")
        for rk, rv in theme["radii"].items():
            lines.append(f"  --av-radius-{rk}: {rv};")
        for sk, sv in theme["shadows"].items():
            lines.append(f"  --av-shadow-{sk}: {sv};")
        palette = theme["modes"][mode_name]
        for ck in COLOR_FIELDS:
            lines.append(f"  --av-{camel_to_kebab(ck)}: {palette[ck]};")

    lines.append(":root {")
    for k, v in data["spacing"].items():
        lines.append(f"  --av-space-{k}: {v};")
    for k, v in data["motion"].items():
        lines.append(f"  --av-motion-{k}: {v};")
    emit_palette(data["themes"][default_theme], default_mode)
    lines.append("}")
    lines.append("")

    for theme_name, theme in data["themes"].items():
        for mode_name in ("light", "dark"):
            lines.append(f'[data-theme="{theme_name}"][data-mode="{mode_name}"] {{')
            emit_palette(theme, mode_name)
            lines.append("}")
            lines.append("")

    return "\n".join(lines)


SHARED_TOKEN_FIELDS = [
    "label",
    "fontDisplay",
    "fontSans",
    "fontMono",
    "radiusSm",
    "radiusMd",
    "radiusLg",
    "radiusPill",
    "shadowSm",
    "shadowMd",
    "shadowLg",
    "motionFast",
    "motionBase",
    "motionSlow",
    "space1",
    "space2",
    "space3",
    "space4",
    "space6",
    "space8",
] + COLOR_FIELDS + ["space16"]


def build_flat_theme_dict(data: dict[str, Any]) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for theme_name, theme in data["themes"].items():
        result[theme_name] = {}
        for mode_name in ("light", "dark"):
            entry: dict[str, str] = {
                "label": theme["label"],
                "fontDisplay": theme["fonts"]["display"],
                "fontSans": theme["fonts"]["sans"],
                "fontMono": theme["fonts"]["mono"],
                "radiusSm": theme["radii"]["sm"],
                "radiusMd": theme["radii"]["md"],
                "radiusLg": theme["radii"]["lg"],
                "radiusPill": theme["radii"]["pill"],
                "shadowSm": theme["shadows"]["sm"],
                "shadowMd": theme["shadows"]["md"],
                "shadowLg": theme["shadows"]["lg"],
                "motionFast": data["motion"]["fast"],
                "motionBase": data["motion"]["base"],
                "motionSlow": data["motion"]["slow"],
                "space1": data["spacing"]["1"],
                "space2": data["spacing"]["2"],
                "space3": data["spacing"]["3"],
                "space4": data["spacing"]["4"],
                "space6": data["spacing"]["6"],
                "space8": data["spacing"]["8"],
                "space16": data["spacing"]["16"],
            }
            for ck in COLOR_FIELDS:
                entry[ck] = theme["modes"][mode_name][ck]
            result[theme_name][mode_name] = entry
    return result


def render_rust(data: dict[str, Any]) -> str:
    flat = build_flat_theme_dict(data)
    lines = [
        "// Generated by tools/generate_tokens.py from core/tokens/themes.json. Do not edit manually.",
        "",
        "#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]",
        "pub enum ThemePreset {",
    ]
    for theme_name in data["themes"]:
        lines.append(f"    {pascal(theme_name)},")
    lines.extend(
        [
            "}",
            "",
            "impl ThemePreset {",
            "    pub const ALL: &'static [ThemePreset] = &[",
        ]
    )
    for theme_name in data["themes"]:
        lines.append(f"        ThemePreset::{pascal(theme_name)},")
    lines.extend(
        [
            "    ];",
            "",
            "    pub const fn as_str(self) -> &'static str {",
            "        match self {",
        ]
    )
    for theme_name in data["themes"]:
        lines.append(f'            ThemePreset::{pascal(theme_name)} => "{theme_name}",')
    lines.extend(
        [
            "        }",
            "    }",
            "",
            "    pub fn from_name(name: &str) -> Option<Self> {",
            "        match name.trim().to_ascii_lowercase().as_str() {",
        ]
    )
    for theme_name in data["themes"]:
        lines.append(f'            "{theme_name}" => Some(ThemePreset::{pascal(theme_name)}),')
    lines.extend(
        [
            "            _ => None,",
            "        }",
            "    }",
            "}",
            "",
            "#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]",
            "pub enum ColorMode {",
            "    Light,",
            "    Dark,",
            "}",
            "",
            "impl ColorMode {",
            "    pub const ALL: &'static [ColorMode] = &[ColorMode::Light, ColorMode::Dark];",
            "",
            "    pub const fn as_str(self) -> &'static str {",
            "        match self {",
            '            ColorMode::Light => "light",',
            '            ColorMode::Dark => "dark",',
            "        }",
            "    }",
            "",
            "    pub fn from_name(name: &str) -> Option<Self> {",
            "        match name.trim().to_ascii_lowercase().as_str() {",
            '            "light" => Some(ColorMode::Light),',
            '            "dark" => Some(ColorMode::Dark),',
            "            _ => None,",
            "        }",
            "    }",
            "}",
            "",
            "#[derive(Debug, Clone, Copy, PartialEq, Eq)]",
            "pub struct ThemeTokens {",
            "    pub preset: ThemePreset,",
            "    pub mode: ColorMode,",
        ]
    )
    for f in SHARED_TOKEN_FIELDS:
        lines.append(f"    pub {camel_to_snake(f)}: &'static str,")
    lines.extend(
        [
            "}",
            "",
            "pub const fn tokens(preset: ThemePreset, mode: ColorMode) -> ThemeTokens {",
            "    match (preset, mode) {",
        ]
    )
    for theme_name, modes in flat.items():
        for mode_name, vals in modes.items():
            lines.append(
                f"        (ThemePreset::{pascal(theme_name)}, ColorMode::{pascal(mode_name)}) => ThemeTokens {{"
            )
            lines.append(f"            preset: ThemePreset::{pascal(theme_name)},")
            lines.append(f"            mode: ColorMode::{pascal(mode_name)},")
            for f in SHARED_TOKEN_FIELDS:
                lines.append(f'            {camel_to_snake(f)}: "{esc(vals[f])}",')
            lines.append("        },")
    lines.extend(["    }", "}", ""])
    return "\n".join(lines)


def render_typescript(data: dict[str, Any]) -> str:
    flat = build_flat_theme_dict(data)
    preset_union = " | ".join(f'"{k}"' for k in data["themes"])
    lines = [
        "// Generated by tools/generate_tokens.py from core/tokens/themes.json. Do not edit manually.",
        "",
        f"export type ThemePreset = {preset_union};",
        'export type ColorMode = "light" | "dark";',
        "",
        "export interface ThemeTokens {",
    ]
    for f in SHARED_TOKEN_FIELDS:
        lines.append(f"  readonly {f}: string;")
    lines.extend(
        [
            "}",
            "",
            f"export const THEMES: Record<ThemePreset, Record<ColorMode, ThemeTokens>> = {json.dumps(flat, indent=2)} as const;",
            "",
            "export function getTokens(preset: ThemePreset, mode: ColorMode): ThemeTokens {",
            "  return THEMES[preset][mode];",
            "}",
            "",
        ]
    )
    return "\n".join(lines)


def render_python(data: dict[str, Any]) -> str:
    flat = build_flat_theme_dict(data)
    lines = [
        '"""Generated by tools/generate_tokens.py from core/tokens/themes.json. Do not edit manually."""',
        "",
        "from dataclasses import dataclass",
        "",
        "",
        "@dataclass(frozen=True)",
        "class ThemeTokens:",
    ]
    for f in SHARED_TOKEN_FIELDS:
        lines.append(f"    {camel_to_snake(f)}: str")
    lines.extend(["", "", "THEMES: dict[tuple[str, str], ThemeTokens] = {"])
    for theme_name, modes in flat.items():
        for mode_name, vals in modes.items():
            lines.append(f'    ("{theme_name}", "{mode_name}"): ThemeTokens(')
            for f in SHARED_TOKEN_FIELDS:
                lines.append(f'        {camel_to_snake(f)}="{esc(vals[f])}",')
            lines.append("    ),")
    lines.extend(
        [
            "}",
            "",
            "",
            "def get_tokens(preset: str, mode: str) -> ThemeTokens:",
            "    return THEMES[(preset, mode)]",
            "",
        ]
    )
    return "\n".join(lines)


def render_go(data: dict[str, Any]) -> str:
    flat = build_flat_theme_dict(data)
    lines = [
        "// Generated by tools/generate_tokens.py from core/tokens/themes.json. Do not edit manually.",
        "",
        "package tokens",
        "",
        "type ThemeTokens struct {",
    ]
    for f in SHARED_TOKEN_FIELDS:
        lines.append(f"\t{pascal(f)} string")
    lines.extend(["}", "", "var Themes = map[string]ThemeTokens{"])
    for theme_name, modes in flat.items():
        for mode_name, vals in modes.items():
            lines.append(f'\t"{theme_name}:{mode_name}": {{')
            for f in SHARED_TOKEN_FIELDS:
                lines.append(f'\t\t{pascal(f)}: "{esc(vals[f])}",')
            lines.append("\t},")
    lines.extend(
        [
            "}",
            "",
            "func GetTokens(preset string, mode string) (ThemeTokens, bool) {",
            '\tt, ok := Themes[preset+":"+mode]',
            "\treturn t, ok",
            "}",
            "",
        ]
    )
    return "\n".join(lines)


def render_swift(data: dict[str, Any]) -> str:
    flat = build_flat_theme_dict(data)
    lines = [
        "// Generated by tools/generate_tokens.py from core/tokens/themes.json. Do not edit manually.",
        "",
        "public struct AnvilThemeTokens: Sendable {",
    ]
    for f in SHARED_TOKEN_FIELDS:
        lines.append(f"    public let {f}: String")
    lines.append("")
    lines.append("    public static let all: [String: AnvilThemeTokens] = [")
    for theme_name, modes in flat.items():
        for mode_name, vals in modes.items():
            lines.append(f'        "{theme_name}:{mode_name}": AnvilThemeTokens(')
            lines.append(",\n".join(f'            {f}: "{esc(vals[f])}"' for f in SHARED_TOKEN_FIELDS))
            lines.append("        ),")
    lines.extend(["    ]", "}", ""])
    return "\n".join(lines)


def render_kotlin(data: dict[str, Any]) -> str:
    flat = build_flat_theme_dict(data)
    lines = [
        "// Generated by tools/generate_tokens.py from core/tokens/themes.json. Do not edit manually.",
        "",
        "package dev.anvilui.tokens",
        "",
        "data class AnvilThemeTokens(",
    ]
    lines.append(",\n".join(f"    val {f}: String" for f in SHARED_TOKEN_FIELDS))
    lines.extend(
        [
            ")",
            "",
            "object AnvilThemes {",
            "    val all: Map<String, AnvilThemeTokens> = mapOf(",
        ]
    )
    entries = [(t, m, flat[t][m]) for t in flat for m in ("light", "dark")]
    lines.append(
        ",\n".join(
            f'        "{theme_name}:{mode_name}" to AnvilThemeTokens(\n'
            + ",\n".join(f'            {f} = "{esc(vals[f])}"' for f in SHARED_TOKEN_FIELDS)
            + "\n        )"
            for theme_name, mode_name, vals in entries
        )
    )
    lines.extend(["    )", "}", ""])
    return "\n".join(lines)


def render_csharp(data: dict[str, Any]) -> str:
    flat = build_flat_theme_dict(data)
    lines = [
        "// Generated by tools/generate_tokens.py from core/tokens/themes.json. Do not edit manually.",
        "",
        "using System.Collections.Generic;",
        "",
        "namespace AnvilUI.Tokens;",
        "",
        "public sealed record AnvilThemeTokens(",
    ]
    lines.append(",\n".join(f"    string {pascal(f)}" for f in SHARED_TOKEN_FIELDS))
    lines.extend(
        [
            ");",
            "",
            "public static class AnvilThemes",
            "{",
            "    public static readonly IReadOnlyDictionary<string, AnvilThemeTokens> All = new Dictionary<string, AnvilThemeTokens>",
            "    {",
        ]
    )
    entries = [(t, m, flat[t][m]) for t in flat for m in ("light", "dark")]
    lines.append(
        ",\n".join(
            f'        ["{theme_name}:{mode_name}"] = new AnvilThemeTokens(\n'
            + ",\n".join(f'            "{esc(vals[f])}"' for f in SHARED_TOKEN_FIELDS)
            + "\n        )"
            for theme_name, mode_name, vals in entries
        )
    )
    lines.extend(["    };", "}", ""])
    return "\n".join(lines)


def hex_to_hsl_triplet(hex_color: str) -> str:
    """Converts #RRGGBB into standard shadcn/dioxus HSL triplet ('H S% L%')."""
    r, g, b = hex_to_rgb(hex_color)
    h, l, s = colorsys.rgb_to_hls(r / 255.0, g / 255.0, b / 255.0)
    return f"{round(h * 360.0, 1):g} {round(s * 100.0, 1):g}% {round(l * 100.0, 1):g}%"


def render_gpui_kit_json(data: dict[str, Any]) -> str:
    themes_out: list[dict[str, Any]] = []
    for theme_name, theme in data["themes"].items():
        for mode_name in ("light", "dark"):
            p = theme["modes"][mode_name]
            themes_out.append(
                {
                    "name": f"{theme['label']} {pascal(mode_name)}",
                    "mode": mode_name,
                    "colors": {
                        "background": p["bg"],
                        "foreground": p["text"],
                        "secondary.background": p["secondary"],
                        "secondary.foreground": p["secondaryText"],
                        "muted.background": p["surfaceMuted"],
                        "muted.foreground": p["textMuted"],
                        "primary.background": p["primary"],
                        "primary.foreground": p["primaryText"],
                        "accent.background": p["accent"],
                        "accent.foreground": p["accentText"],
                        "danger.background": p["danger"],
                        "danger.foreground": p["dangerText"],
                        "border": p["border"],
                        "input.border": p["borderInteractive"],
                        "ring": p["focusRing"],
                    },
                }
            )
    payload = {
        "$schema": "https://raw.githubusercontent.com/longbridge/gpui-kit/main/.theme-schema.json",
        "name": "Anvil UI Themes",
        "author": "Anvil UI Contributors",
        "themes": themes_out,
    }
    return json.dumps(payload, indent=2) + "\n"


def render_dx_components_css(data: dict[str, Any]) -> str:
    default_theme_key = data["defaultTheme"]
    theme = data["themes"][default_theme_key]
    radius = theme["radii"]["md"]

    def emit_vars(p: dict[str, str]) -> list[str]:
        return [
            f"  --background: {hex_to_hsl_triplet(p['bg'])};",
            f"  --foreground: {hex_to_hsl_triplet(p['text'])};",
            f"  --card: {hex_to_hsl_triplet(p['surface'])};",
            f"  --card-foreground: {hex_to_hsl_triplet(p['text'])};",
            f"  --popover: {hex_to_hsl_triplet(p['surface'])};",
            f"  --popover-foreground: {hex_to_hsl_triplet(p['text'])};",
            f"  --primary: {hex_to_hsl_triplet(p['primary'])};",
            f"  --primary-foreground: {hex_to_hsl_triplet(p['primaryText'])};",
            f"  --secondary: {hex_to_hsl_triplet(p['secondary'])};",
            f"  --secondary-foreground: {hex_to_hsl_triplet(p['secondaryText'])};",
            f"  --muted: {hex_to_hsl_triplet(p['surfaceMuted'])};",
            f"  --muted-foreground: {hex_to_hsl_triplet(p['textMuted'])};",
            f"  --accent: {hex_to_hsl_triplet(p['accent'])};",
            f"  --accent-foreground: {hex_to_hsl_triplet(p['accentText'])};",
            f"  --destructive: {hex_to_hsl_triplet(p['danger'])};",
            f"  --destructive-foreground: {hex_to_hsl_triplet(p['dangerText'])};",
            f"  --border: {hex_to_hsl_triplet(p['border'])};",
            f"  --input: {hex_to_hsl_triplet(p['borderInteractive'])};",
            f"  --ring: {hex_to_hsl_triplet(p['focusRing'])};",
        ]

    lines = [
        f"/* Generated by tools/generate_tokens.py — {theme['label']} HSL CSS variables (shadcn/Tailwind v3 bridge for Dioxus web). */",
        "",
        ":root {",
        *emit_vars(theme["modes"]["light"]),
        f"  --radius: {radius};",
        "}",
        "",
        ".dark {",
        *emit_vars(theme["modes"]["dark"]),
        "}",
        "",
    ]
    return "\n".join(lines)


def build_outputs(data: dict[str, Any], root: Path = REPO_ROOT) -> dict[Path, str]:
    return {
        root / "dist" / "tokens" / "tokens.css": render_css(data),
        root / "crates" / "anvil-tokens" / "src" / "generated.rs": render_rust(data),
        root / "dist" / "tokens" / "tokens.ts": render_typescript(data),
        root / "dist" / "tokens" / "tokens.py": render_python(data),
        root / "dist" / "tokens" / "tokens.go": render_go(data),
        root / "dist" / "tokens" / "Tokens.swift": render_swift(data),
        root / "dist" / "tokens" / "Tokens.kt": render_kotlin(data),
        root / "dist" / "tokens" / "Tokens.cs": render_csharp(data),
        root / "dist" / "themes" / "gpui-kit.json": render_gpui_kit_json(data),
        root / "dist" / "themes" / "dx-components-forge.css": render_dx_components_css(data),
    }


def run(themes_path: Path = DEFAULT_THEMES_PATH, root: Path = REPO_ROOT, check: bool = False) -> int:
    data = json.loads(themes_path.read_text(encoding="utf-8"))
    failures = validate_themes(data)
    if failures:
        print("WCAG contrast / schema validation FAILED:", file=sys.stderr)
        for msg in failures:
            print(f"  - {msg}", file=sys.stderr)
        return 1

    outputs = build_outputs(data, root=root)
    if check:
        drifted: list[Path] = []
        for path, expected in outputs.items():
            if not path.exists():
                drifted.append(path)
                continue
            actual = path.read_text(encoding="utf-8")
            if actual != expected:
                drifted.append(path)
        if drifted:
            print("Token drift detected! Run `python tools/generate_tokens.py`:", file=sys.stderr)
            for p in drifted:
                print(f"  - {p}", file=sys.stderr)
            return 1
        print(f"OK: {len(outputs)} token outputs verified with WCAG >= 4.5:1 text & >= 3.0:1 UI contrast.")
        return 0

    for path, content in outputs.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("w", encoding="utf-8", newline="\n") as fh:
            fh.write(content)
    print(f"Generated {len(outputs)} token files cleanly.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Compile anvil-ui design tokens.")
    parser.add_argument("--check", action="store_true", help="Verify outputs match themes.json without writing.")
    args = parser.parse_args()
    return run(check=args.check)


if __name__ == "__main__":
    raise SystemExit(main())
