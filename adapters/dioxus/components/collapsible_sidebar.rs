//! Responsive navigation sidebar with aria-expanded collapse toggle, item badges, and active state.

use dioxus::prelude::*;

#[derive(Clone, PartialEq, Eq)]
pub struct SidebarItemData {
    pub id: String,
    pub label: String,
    pub route: String,
    pub icon: String,
    pub badge: Option<String>,
}

pub fn default_sidebar_items() -> Vec<SidebarItemData> {
    vec![
        SidebarItemData {
            id: "overview".into(),
            label: "Overview".into(),
            route: "/overview".into(),
            icon: "OV".into(),
            badge: Some("24".into()),
        },
        SidebarItemData {
            id: "tokens".into(),
            label: "Tokens".into(),
            route: "/tokens".into(),
            icon: "TK".into(),
            badge: Some("10".into()),
        },
        SidebarItemData {
            id: "shaders".into(),
            label: "Shaders".into(),
            route: "/shaders".into(),
            icon: "WG".into(),
            badge: None,
        },
        SidebarItemData {
            id: "releases".into(),
            label: "Releases".into(),
            route: "/releases".into(),
            icon: "RL".into(),
            badge: Some("v0.5".into()),
        },
    ]
}

#[component]
pub fn CollapsibleSidebar(
    #[props(default = "dx-sidebar".to_string())] id_prefix: String,
    #[props(default = "Anvil Studio".to_string())] brand: String,
    #[props(default = false)] initial_collapsed: bool,
    #[props(default = default_sidebar_items())] items: Vec<SidebarItemData>,
    onnavigate: Option<EventHandler<String>>,
) -> Element {
    let mut collapsed = use_signal(move || initial_collapsed);
    let initial_active = items.first().map(|i| i.id.clone()).unwrap_or_default();
    let mut active_id = use_signal(move || initial_active);

    let is_collapsed = collapsed();
    let cls = if is_collapsed {
        "av-sidebar av-sidebar--collapsed"
    } else {
        "av-sidebar"
    };
    let active_route = items
        .iter()
        .find(|i| i.id == active_id())
        .map(|i| i.route.clone())
        .unwrap_or_else(|| "/".to_string());

    rsx! {
        aside { id: "{id_prefix}", class: "{cls}", "aria-label": "{brand} navigation",
            div { class: "av-sidebar__header",
                span { class: "av-sidebar__brand", "{brand}" }
                button {
                    r#type: "button",
                    class: "av-btn av-btn--ghost av-btn--sm av-sidebar__toggle",
                    "aria-expanded": "{!is_collapsed}",
                    "aria-controls": "{id_prefix}-nav",
                    "aria-label": if is_collapsed { "Expand sidebar" } else { "Collapse sidebar" },
                    onclick: move |_| collapsed.set(!is_collapsed),
                    if is_collapsed { "»" } else { "«" }
                }
            }
            nav { id: "{id_prefix}-nav", class: "av-sidebar__nav",
                for item in items {
                    {
                        let item_id = item.id.clone();
                        let item_route = item.route.clone();
                        let is_active = active_id() == item_id;
                        let item_cls = if is_active {
                            "av-sidebar__item av-sidebar__item--active"
                        } else {
                            "av-sidebar__item"
                        };
                        rsx! {
                            button {
                                key: "{item_id}",
                                r#type: "button",
                                class: "{item_cls}",
                                title: "{item.label}",
                                "aria-current": if is_active { "page" },
                                onclick: move |_| {
                                    active_id.set(item_id.clone());
                                    if let Some(cb) = &onnavigate {
                                        cb.call(item_route.clone());
                                    }
                                },
                                span { class: "av-sidebar__icon", "aria-hidden": "true", "{item.icon}" }
                                span { class: "av-sidebar__label", "{item.label}" }
                                if let Some(b) = item.badge {
                                    span { class: "av-badge av-badge--neutral av-sidebar__badge", "{b}" }
                                }
                            }
                        }
                    }
                }
            }
            div { class: "av-sidebar__footer",
                span { class: "av-hint", "Route:" }
                strong { class: "av-sidebar__active-label av-tabular", "{active_route}" }
            }
        }
    }
}
