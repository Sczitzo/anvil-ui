//! Live-region toast notification with severity tones and manual dismiss.

use dioxus::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Default)]
pub enum ToastVariant {
    #[default]
    Info,
    Success,
    Warning,
    Danger,
}

impl ToastVariant {
    pub fn class_name(self) -> &'static str {
        match self {
            Self::Info => "av-toast--info",
            Self::Success => "av-toast--success",
            Self::Warning => "av-toast--warning",
            Self::Danger => "av-toast--danger",
        }
    }
}

#[component]
pub fn Toast(
    title: String,
    message: String,
    #[props(default)] variant: ToastVariant,
    ondismiss: EventHandler<()>,
) -> Element {
    let cls = format!("av-toast {}", variant.class_name());
    rsx! {
        div {
            class: "{cls}",
            role: "status",
            "aria-live": "polite",
            "aria-atomic": "true",
            onkeydown: move |evt: KeyboardEvent| {
                if evt.key() == Key::Escape {
                    ondismiss.call(());
                }
            },
            span { class: "av-toast__dot", "aria-hidden": "true" }
            div { class: "av-toast__body",
                div { class: "av-toast__title", "{title}" }
                div { class: "av-toast__message", "{message}" }
            }
            button {
                r#type: "button",
                class: "av-btn av-btn--ghost av-btn--sm",
                "aria-label": "Dismiss notification",
                onclick: move |_| ondismiss.call(()),
                "Close"
            }
        }
    }
}
