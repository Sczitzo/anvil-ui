//! Keyboard-navigable tabs supporting ArrowLeft, ArrowRight, Home, and End selection.

use dioxus::prelude::*;
use std::rc::Rc;

#[derive(Clone, PartialEq)]
pub struct TabItemData {
    pub id: String,
    pub label: String,
    pub content: Element,
}

#[component]
pub fn Tabs(
    group_label: String,
    items: Vec<TabItemData>,
    active_index: usize,
    onchange: EventHandler<usize>,
) -> Element {
    let count = items.len();
    let active = active_index.min(count.saturating_sub(1));
    let mut mounted_tabs = use_signal(move || vec![None::<Rc<MountedData>>; count]);

    rsx! {
        div { class: "av-tabs",
            div { class: "av-tablist", role: "tablist", "aria-label": "{group_label}",
                for (i, item) in items.iter().enumerate() {
                    button {
                        r#type: "button",
                        class: "av-tab",
                        role: "tab",
                        id: "{item.id}-tab",
                        "aria-selected": "{i == active}",
                        "aria-controls": "{item.id}-panel",
                        tabindex: if i == active { "0" } else { "-1" },
                        onmounted: move |evt| {
                            let mut list = mounted_tabs.write();
                            if list.len() <= i {
                                list.resize(i + 1, None);
                            }
                            list[i] = Some(evt.data());
                        },
                        onclick: move |_| onchange.call(i),
                        onkeydown: move |evt: KeyboardEvent| {
                            if count == 0 {
                                return;
                            }
                            let next = match evt.key() {
                                Key::ArrowRight => Some((i + 1) % count),
                                Key::ArrowLeft => Some((i + count - 1) % count),
                                Key::Home => Some(0),
                                Key::End => Some(count - 1),
                                _ => None,
                            };
                            if let Some(target) = next {
                                evt.prevent_default();
                                onchange.call(target);
                                if let Some(Some(el)) = mounted_tabs.read().get(target).cloned() {
                                    spawn(async move {
                                        let _ = el.set_focus(true).await;
                                    });
                                }
                            }
                        },
                        "{item.label}"
                    }
                }
            }
            for (i, item) in items.iter().enumerate() {
                div {
                    class: "av-tabpanel",
                    role: "tabpanel",
                    id: "{item.id}-panel",
                    "aria-labelledby": "{item.id}-tab",
                    hidden: i != active,
                    {item.content.clone()}
                }
            }
        }
    }
}
