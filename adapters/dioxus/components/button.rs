//! Accessible button with 5 variants, 3 sizes, disabled and loading states.

use dioxus::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Default)]
pub enum ButtonVariant {
    #[default]
    Primary,
    Secondary,
    Outline,
    Ghost,
    Destructive,
}

impl ButtonVariant {
    pub fn class_name(self) -> &'static str {
        match self {
            Self::Primary => "av-btn--primary",
            Self::Secondary => "av-btn--secondary",
            Self::Outline => "av-btn--outline",
            Self::Ghost => "av-btn--ghost",
            Self::Destructive => "av-btn--destructive",
        }
    }
}

#[derive(Clone, Copy, PartialEq, Eq, Default)]
pub enum ButtonSize {
    Sm,
    #[default]
    Md,
    Lg,
}

impl ButtonSize {
    pub fn class_name(self) -> &'static str {
        match self {
            Self::Sm => "av-btn--sm",
            Self::Md => "av-btn--md",
            Self::Lg => "av-btn--lg",
        }
    }
}

#[component]
pub fn Button(
    #[props(default)] variant: ButtonVariant,
    #[props(default)] size: ButtonSize,
    #[props(default = "button".to_string())] button_type: String,
    #[props(default)] disabled: bool,
    #[props(default)] loading: bool,
    onclick: Option<EventHandler<MouseEvent>>,
    children: Element,
) -> Element {
    let classes = format!("av-btn {} {}", variant.class_name(), size.class_name());
    rsx! {
        button {
            r#type: "{button_type}",
            class: "{classes}",
            disabled: disabled || loading,
            "aria-busy": "{loading}",
            onclick: move |evt| {
                if let Some(handler) = &onclick {
                    handler.call(evt);
                }
            },
            if loading {
                span { class: "av-spinner", "aria-hidden": "true" }
            }
            {children}
        }
    }
}
