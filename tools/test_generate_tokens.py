#!/usr/bin/env python3
"""Unit tests for tools/generate_tokens.py (WCAG gate, drift detection, and upstream theme bridges)."""

from __future__ import annotations

import copy
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import generate_tokens as gt  # noqa: E402


class GenerateTokensTests(unittest.TestCase):
    def test_real_themes_pass_wcag_and_check(self) -> None:
        data = json.loads(gt.DEFAULT_THEMES_PATH.read_text(encoding="utf-8"))
        self.assertEqual(gt.validate_themes(data), [])
        self.assertEqual(gt.run(check=True), 0)

    def test_upstream_theme_bridges_match_schema(self) -> None:
        gpui_path = gt.REPO_ROOT / "dist" / "themes" / "gpui-kit.json"
        gpui = json.loads(gpui_path.read_text(encoding="utf-8"))
        self.assertEqual(len(gpui["themes"]), 6)
        required_keys = {
            "background",
            "foreground",
            "primary.background",
            "primary.foreground",
            "border",
            "input.border",
            "ring",
        }
        for entry in gpui["themes"]:
            self.assertTrue(required_keys.issubset(entry["colors"].keys()))

        dx_css = (gt.REPO_ROOT / "dist" / "themes" / "dx-components-forge.css").read_text(
            encoding="utf-8"
        )
        self.assertIn(":root {", dx_css)
        self.assertIn(".dark {", dx_css)
        self.assertIn("--background:", dx_css)
        self.assertIn("--primary:", dx_css)
        self.assertIn("--radius:", dx_css)

    def test_wcag_gate_catches_low_contrast_text_and_ui_border(self) -> None:
        data = json.loads(gt.DEFAULT_THEMES_PATH.read_text(encoding="utf-8"))
        broken = copy.deepcopy(data)
        broken["themes"]["forge"]["modes"]["light"]["textMuted"] = "#d4d4d8"
        broken["themes"]["forge"]["modes"]["light"]["borderStrong"] = "#e4e4e7"
        failures = gt.validate_themes(broken)
        self.assertTrue(any("forge.light: text pair textMuted" in msg for msg in failures))
        self.assertTrue(any("forge.light: UI pair borderStrong" in msg for msg in failures))

    def test_check_mode_fails_on_drift(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            themes_path = root / "themes.json"
            themes_path.write_text(
                gt.DEFAULT_THEMES_PATH.read_text(encoding="utf-8"),
                encoding="utf-8",
                newline="\n",
            )
            self.assertEqual(gt.run(themes_path=themes_path, root=root, check=False), 0)
            self.assertEqual(gt.run(themes_path=themes_path, root=root, check=True), 0)

            css_path = root / "dist" / "tokens" / "tokens.css"
            css_path.write_text("/* drifted */\n", encoding="utf-8", newline="\n")
            self.assertEqual(gt.run(themes_path=themes_path, root=root, check=True), 1)

    def test_twelve_step_state_tokens_present_in_all_outputs(self) -> None:
        required_new = [
            "surfaceHover",
            "surfacePressed",
            "surfaceSelected",
            "borderInteractive",
            "primaryHover",
            "dangerHover",
            "disabledSurface",
            "disabledText",
        ]
        for field in required_new:
            self.assertIn(field, gt.COLOR_FIELDS, f"Missing {field} in COLOR_FIELDS")

        data = json.loads(gt.DEFAULT_THEMES_PATH.read_text(encoding="utf-8"))
        outputs = gt.build_outputs(data)
        css_out = outputs[gt.REPO_ROOT / "dist" / "tokens" / "tokens.css"]
        rust_out = outputs[gt.REPO_ROOT / "crates" / "anvil-tokens" / "src" / "generated.rs"]
        ts_out = outputs[gt.REPO_ROOT / "dist" / "tokens" / "tokens.ts"]

        for needle in (
            "--av-surface-hover:",
            "--av-surface-pressed:",
            "--av-surface-selected:",
            "--av-border-interactive:",
            "--av-primary-hover:",
            "--av-danger-hover:",
            "--av-disabled-surface:",
            "--av-disabled-text:",
            "--av-space-16: 4rem;",
        ):
            self.assertIn(needle, css_out)
        self.assertIn("pub surface_hover: &'static str,", rust_out)
        self.assertIn("pub border_interactive: &'static str,", rust_out)
        self.assertIn("pub disabled_text: &'static str,", rust_out)
        self.assertIn("readonly surfaceHover: string;", ts_out)
        self.assertIn("readonly borderInteractive: string;", ts_out)
        self.assertIn("readonly disabledText: string;", ts_out)

    def test_wcag_gate_catches_interactive_state_and_disabled_contrast_regressions(self) -> None:
        data = json.loads(gt.DEFAULT_THEMES_PATH.read_text(encoding="utf-8"))

        broken_selected = copy.deepcopy(data)
        broken_selected["themes"]["obsidian"]["modes"]["dark"]["surfaceSelected"] = "#475569"
        failures = gt.validate_themes(broken_selected)
        self.assertTrue(
            any("obsidian.dark: text pair textMuted" in msg and "surfaceSelected" in msg for msg in failures),
            f"Expected textMuted/surfaceSelected failure, got: {failures}",
        )

        broken_primary_hover = copy.deepcopy(data)
        broken_primary_hover["themes"]["forge"]["modes"]["light"]["primaryHover"] = "#e4e4e7"
        failures = gt.validate_themes(broken_primary_hover)
        self.assertTrue(
            any("forge.light: text pair primaryText" in msg and "primaryHover" in msg for msg in failures),
            f"Expected primaryText/primaryHover failure, got: {failures}",
        )

        broken_border_interactive = copy.deepcopy(data)
        broken_border_interactive["themes"]["forge"]["modes"]["light"]["borderInteractive"] = "#d4d4d8"
        failures = gt.validate_themes(broken_border_interactive)
        self.assertTrue(
            any("forge.light: UI pair borderInteractive" in msg and "surfaceMuted" in msg for msg in failures),
            f"Expected borderInteractive/surfaceMuted failure, got: {failures}",
        )

        broken_border_strong = copy.deepcopy(data)
        broken_border_strong["themes"]["forge"]["modes"]["dark"]["borderStrong"] = "#3f3f46"
        failures = gt.validate_themes(broken_border_strong)
        self.assertTrue(
            any("forge.dark: UI pair borderStrong" in msg and "surfaceHover" in msg for msg in failures),
            f"Expected borderStrong/surfaceHover failure, got: {failures}",
        )

        broken_disabled = copy.deepcopy(data)
        broken_disabled["themes"]["vellum"]["modes"]["light"]["disabledText"] = "#c7bfb5"
        failures = gt.validate_themes(broken_disabled)
        self.assertTrue(
            any("vellum.light: UI pair disabledText" in msg and "disabledSurface" in msg for msg in failures),
            f"Expected disabledText/disabledSurface failure, got: {failures}",
        )


if __name__ == "__main__":
    unittest.main()
