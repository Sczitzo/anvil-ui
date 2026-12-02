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


if __name__ == "__main__":
    unittest.main()
