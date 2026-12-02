//! Three-tier pricing section with monthly/annual toggle, highlighted tier, and tabular figures.

use super::{Badge, BadgeVariant, Button, ButtonVariant};
use dioxus::prelude::*;

#[derive(Clone, PartialEq)]
pub struct PricingTierData {
    pub name: String,
    pub monthly_price: String,
    pub annual_price: String,
    pub summary: String,
    pub features: Vec<String>,
    pub cta: String,
    pub featured: bool,
}

#[component]
pub fn PricingGrid(tiers: Vec<PricingTierData>, onselect: EventHandler<String>) -> Element {
    let mut annual = use_signal(|| false);
    let period_label = if annual() {
        "/month (billed yearly)"
    } else {
        "/month"
    };
    rsx! {
        section { class: "av-pricing",
            div { class: "av-pricing-toggle",
                div { class: "av-inline-actions", role: "group", "aria-label": "Billing period",
                    button {
                        r#type: "button",
                        class: if !annual() { "av-btn av-btn--primary av-btn--sm" } else { "av-btn av-btn--outline av-btn--sm" },
                        "aria-pressed": "{!annual()}",
                        onclick: move |_| annual.set(false),
                        "Monthly"
                    }
                    button {
                        r#type: "button",
                        class: if annual() { "av-btn av-btn--primary av-btn--sm" } else { "av-btn av-btn--outline av-btn--sm" },
                        "aria-pressed": "{annual()}",
                        onclick: move |_| annual.set(true),
                        "Annual (Save 20%)"
                    }
                }
            }
            div { class: "av-pricing-grid",
                for tier in tiers {
                    {
                        let price = if annual() { tier.annual_price.clone() } else { tier.monthly_price.clone() };
                        let cls = if tier.featured { "av-card av-pricing-card av-pricing-card--featured" } else { "av-card av-pricing-card" };
                        let tier_name = tier.name.clone();
                        rsx! {
                            article { class: "{cls}",
                                div { class: "av-card__header",
                                    div { class: "av-row av-row--between",
                                        h3 { class: "av-card__title", "{tier.name}" }
                                        if tier.featured {
                                            Badge { variant: BadgeVariant::Primary, "Recommended" }
                                        }
                                    }
                                    p { class: "av-card__description", "{tier.summary}" }
                                }
                                div { class: "av-card__body",
                                    div { class: "av-pricing-price av-tabular",
                                        span { "{price}" }
                                        span { class: "av-hint", "{period_label}" }
                                    }
                                    ul { class: "av-pricing-list",
                                        for feat in tier.features {
                                            li { "{feat}" }
                                        }
                                    }
                                }
                                div { class: "av-card__footer",
                                    Button {
                                        variant: if tier.featured { ButtonVariant::Primary } else { ButtonVariant::Outline },
                                        onclick: move |_| onselect.call(tier_name.clone()),
                                        "{tier.cta}"
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
