//! Split marketing hero with announcement badge, headline, dual CTAs, and live token card.

use super::{Badge, Button, ButtonSize, ButtonVariant, Card, TabItemData, Tabs};
use dioxus::prelude::*;

#[component]
pub fn MarketingHero(
    badge: String,
    headline: String,
    lead: String,
    primary_cta: String,
    secondary_cta: String,
    snippets: Vec<TabItemData>,
    on_primary: Option<EventHandler<MouseEvent>>,
    on_secondary: Option<EventHandler<MouseEvent>>,
) -> Element {
    let mut tab_idx = use_signal(|| 0usize);
    rsx! {
        section { class: "av-hero",
            div { class: "av-hero__copy",
                Badge { "{badge}" }
                h1 { class: "av-hero__title", "{headline}" }
                p { class: "av-hero__lead", "{lead}" }
                div { class: "av-hero__actions",
                    Button {
                        variant: ButtonVariant::Primary,
                        size: ButtonSize::Lg,
                        onclick: on_primary,
                        "{primary_cta}"
                    }
                    Button {
                        variant: ButtonVariant::Outline,
                        size: ButtonSize::Lg,
                        onclick: on_secondary,
                        "{secondary_cta}"
                    }
                }
            }
            Card { title: "Install or Copy via CLI".to_string(), elevated: true,
                Tabs {
                    group_label: "Install snippets".to_string(),
                    items: snippets,
                    active_index: tab_idx(),
                    onchange: move |i| tab_idx.set(i),
                }
            }
        }
    }
}
