//! Multi-theme design tokens for `anvil-ui`.
//!
//! All values in [`generated`] are compiled from `core/tokens/themes.json`
//! after passing WCAG 2.1 text (>= 4.5:1) and UI boundary (>= 3.0:1) contrast checks.

pub mod generated;

pub use generated::{tokens, ColorMode, ThemePreset, ThemeTokens};

impl ThemeTokens {
    /// Formats this theme palette as a CSS custom-property block.
    pub fn to_css_vars(&self) -> String {
        format!(
            concat!(
                "[data-theme=\"{}\"][data-mode=\"{}\"] {{\n",
                "  color-scheme: {};\n",
                "  --av-font-display: {};\n",
                "  --av-font-sans: {};\n",
                "  --av-font-mono: {};\n",
                "  --av-radius-sm: {};\n",
                "  --av-radius-md: {};\n",
                "  --av-radius-lg: {};\n",
                "  --av-radius-pill: {};\n",
                "  --av-shadow-sm: {};\n",
                "  --av-shadow-md: {};\n",
                "  --av-shadow-lg: {};\n",
                "  --av-motion-fast: {};\n",
                "  --av-motion-base: {};\n",
                "  --av-motion-slow: {};\n",
                "  --av-bg: {};\n",
                "  --av-surface: {};\n",
                "  --av-surface-muted: {};\n",
                "  --av-surface-hover: {};\n",
                "  --av-surface-pressed: {};\n",
                "  --av-surface-selected: {};\n",
                "  --av-text: {};\n",
                "  --av-text-muted: {};\n",
                "  --av-border: {};\n",
                "  --av-border-interactive: {};\n",
                "  --av-border-strong: {};\n",
                "  --av-primary: {};\n",
                "  --av-primary-hover: {};\n",
                "  --av-primary-text: {};\n",
                "  --av-secondary: {};\n",
                "  --av-secondary-text: {};\n",
                "  --av-accent: {};\n",
                "  --av-accent-text: {};\n",
                "  --av-danger: {};\n",
                "  --av-danger-hover: {};\n",
                "  --av-danger-text: {};\n",
                "  --av-success: {};\n",
                "  --av-success-text: {};\n",
                "  --av-warning: {};\n",
                "  --av-warning-text: {};\n",
                "  --av-disabled-surface: {};\n",
                "  --av-disabled-text: {};\n",
                "  --av-focus-ring: {};\n",
                "}}"
            ),
            self.preset.as_str(),
            self.mode.as_str(),
            self.mode.as_str(),
            self.font_display,
            self.font_sans,
            self.font_mono,
            self.radius_sm,
            self.radius_md,
            self.radius_lg,
            self.radius_pill,
            self.shadow_sm,
            self.shadow_md,
            self.shadow_lg,
            self.motion_fast,
            self.motion_base,
            self.motion_slow,
            self.bg,
            self.surface,
            self.surface_muted,
            self.surface_hover,
            self.surface_pressed,
            self.surface_selected,
            self.text,
            self.text_muted,
            self.border,
            self.border_interactive,
            self.border_strong,
            self.primary,
            self.primary_hover,
            self.primary_text,
            self.secondary,
            self.secondary_text,
            self.accent,
            self.accent_text,
            self.danger,
            self.danger_hover,
            self.danger_text,
            self.success,
            self.success_text,
            self.warning,
            self.warning_text,
            self.disabled_surface,
            self.disabled_text,
            self.focus_ring,
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn all_theme_mode_combinations_are_populated() {
        for &preset in ThemePreset::ALL {
            for &mode in ColorMode::ALL {
                let t = tokens(preset, mode);
                assert_eq!(t.preset, preset);
                assert_eq!(t.mode, mode);
                assert!(t.bg.starts_with('#'));
                assert!(t.primary.starts_with('#'));
                let css = t.to_css_vars();
                assert!(css.contains(&format!("data-theme=\"{}\"", preset.as_str())));
                assert!(css.contains(&format!("data-mode=\"{}\"", mode.as_str())));
                assert!(css.contains("--av-radius-pill:"));
                assert!(css.contains("--av-shadow-md:"));
                assert!(css.contains("--av-motion-fast:"));
                assert!(css.contains("--av-surface-hover:"));
                assert!(css.contains("--av-surface-pressed:"));
                assert!(css.contains("--av-surface-selected:"));
                assert!(css.contains("--av-border-interactive:"));
                assert!(css.contains("--av-primary-hover:"));
                assert!(css.contains("--av-danger-hover:"));
                assert!(css.contains("--av-disabled-surface:"));
                assert!(css.contains("--av-disabled-text:"));
            }
        }
    }

    #[test]
    fn name_lookups_are_case_insensitive() {
        assert_eq!(ThemePreset::from_name("Forge"), Some(ThemePreset::Forge));
        assert_eq!(ThemePreset::from_name("vellum"), Some(ThemePreset::Vellum));
        assert_eq!(ThemePreset::from_name("OBSIDIAN"), Some(ThemePreset::Obsidian));
        assert_eq!(ThemePreset::from_name("unknown"), None);
        assert_eq!(ColorMode::from_name("DARK"), Some(ColorMode::Dark));
        assert_eq!(ColorMode::from_name("invalid"), None);
    }
}
