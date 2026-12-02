//! Structured card surface with header, body, and footer slots.

use dioxus::prelude::*;

#[component]
pub fn Card(
    title: String,
    description: Option<String>,
    #[props(default)] elevated: bool,
    footer: Option<Element>,
    children: Element,
) -> Element {
    let cls = if elevated {
        "av-card av-card--elevated"
    } else {
        "av-card"
    };
    rsx! {
        article { class: "{cls}",
            div { class: "av-card__header",
                h3 { class: "av-card__title", "{title}" }
                if let Some(desc) = description {
                    p { class: "av-card__description", "{desc}" }
                }
            }
            div { class: "av-card__body", {children} }
            if let Some(footer_el) = footer {
                div { class: "av-card__footer", {footer_el} }
            }
        }
    }
}
