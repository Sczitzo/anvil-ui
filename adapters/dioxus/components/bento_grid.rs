//! Asymmetric 12-column bento grid showcasing upstream theme bridges, contrast gates, and CLI usage.

use super::Badge;
use dioxus::prelude::*;

#[derive(Clone, PartialEq)]
pub struct BentoTileData {
    pub title: String,
    pub badge: String,
    pub summary: String,
    pub wide: bool,
}

#[component]
pub fn BentoGrid(tiles: Vec<BentoTileData>) -> Element {
    rsx! {
        section { class: "av-bento",
            for tile in tiles {
                {
                    let cls = if tile.wide { "av-card av-bento__tile av-bento__tile--wide" } else { "av-card av-bento__tile" };
                    rsx! {
                        article { class: "{cls}",
                            div { class: "av-card__header",
                                div { class: "av-row av-row--between",
                                    h3 { class: "av-card__title", "{tile.title}" }
                                    Badge { "{tile.badge}" }
                                }
                            }
                            div { class: "av-card__body",
                                p { "{tile.summary}" }
                            }
                        }
                    }
                }
            }
        }
    }
}
