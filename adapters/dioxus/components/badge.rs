//! Semantic status badge across neutral, primary, success, warning, and danger tones.

use dioxus::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Default)]
pub enum BadgeVariant {
    #[default]
    Neutral,
    Primary,
    Success,
    Warning,
    Danger,
}

impl BadgeVariant {
    pub fn class_name(self) -> &'static str {
        match self {
            Self::Neutral => "av-badge--neutral",
            Self::Primary => "av-badge--primary",
            Self::Success => "av-badge--success",
            Self::Warning => "av-badge--warning",
            Self::Danger => "av-badge--danger",
        }
    }
}

#[component]
pub fn Badge(#[props(default)] variant: BadgeVariant, children: Element) -> Element {
    let cls = format!("av-badge {}", variant.class_name());
    rsx! {
        span { class: "{cls}", {children} }
    }
}
