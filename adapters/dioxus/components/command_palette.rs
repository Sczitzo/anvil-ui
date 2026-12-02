//! Searchable command modal with focus-on-open, Escape dismissal, keyboard list navigation, and shortcut badges.

use super::Badge;
use dioxus::prelude::*;

#[derive(Clone, PartialEq)]
pub struct CommandItemData {
    pub id: String,
    pub label: String,
    pub group: String,
    pub shortcut: String,
}

#[component]
pub fn CommandPalette(
    id: String,
    open: bool,
    items: Vec<CommandItemData>,
    onclose: EventHandler<()>,
    onrun: EventHandler<String>,
) -> Element {
    let mut query = use_signal(String::new);
    let mut active_idx = use_signal(|| 0usize);
    if !open {
        return rsx! {};
    }
    let q = query().to_ascii_lowercase();
    let filtered: Vec<CommandItemData> = items
        .into_iter()
        .filter(|it| {
            q.is_empty()
                || it.label.to_ascii_lowercase().contains(&q)
                || it.group.to_ascii_lowercase().contains(&q)
        })
        .collect();
    let count = filtered.len();
    let active = active_idx().min(count.saturating_sub(1));
    let active_desc = if count > 0 {
        Some(format!("{id}-opt-{active}"))
    } else {
        None
    };
    let filtered_for_keys = filtered.clone();

    rsx! {
        div {
            class: "av-dialog-backdrop",
            onclick: move |_| {
                query.set(String::new());
                active_idx.set(0);
                onclose.call(());
            },
            onkeydown: move |evt: KeyboardEvent| {
                if evt.key() == Key::Escape {
                    evt.stop_propagation();
                    query.set(String::new());
                    active_idx.set(0);
                    onclose.call(());
                }
            },
            div {
                id: "{id}",
                class: "av-dialog av-cmdk",
                role: "dialog",
                "aria-modal": "true",
                "aria-label": "Command palette",
                onclick: move |evt| evt.stop_propagation(),
                div { class: "av-field",
                    label { class: "av-sr-only", r#for: "{id}-query", "Search commands" }
                    input {
                        id: "{id}-query",
                        class: "av-input",
                        r#type: "search",
                        role: "combobox",
                        "aria-autocomplete": "list",
                        "aria-expanded": "true",
                        "aria-controls": "{id}-list",
                        "aria-activedescendant": active_desc,
                        placeholder: "Type a command or theme...",
                        value: "{query()}",
                        onmounted: move |evt| async move {
                            let _ = evt.set_focus(true).await;
                        },
                        oninput: move |e: FormEvent| {
                            query.set(e.value());
                            active_idx.set(0);
                        },
                        onkeydown: move |evt: KeyboardEvent| {
                            if evt.key() == Key::Escape {
                                evt.prevent_default();
                                evt.stop_propagation();
                                query.set(String::new());
                                active_idx.set(0);
                                onclose.call(());
                                return;
                            }
                            if count == 0 {
                                return;
                            }
                            match evt.key() {
                                Key::ArrowDown => {
                                    evt.prevent_default();
                                    active_idx.set((active + 1) % count);
                                }
                                Key::ArrowUp => {
                                    evt.prevent_default();
                                    active_idx.set((active + count - 1) % count);
                                }
                                Key::Home => {
                                    evt.prevent_default();
                                    active_idx.set(0);
                                }
                                Key::End => {
                                    evt.prevent_default();
                                    active_idx.set(count - 1);
                                }
                                Key::Enter => {
                                    evt.prevent_default();
                                    if let Some(chosen) = filtered_for_keys.get(active) {
                                        onrun.call(chosen.id.clone());
                                        query.set(String::new());
                                        active_idx.set(0);
                                        onclose.call(());
                                    }
                                }
                                _ => {}
                            }
                        },
                    }
                }
                if filtered.is_empty() {
                    div { class: "av-empty-state", "No matching commands." }
                } else {
                    ul { id: "{id}-list", class: "av-cmdk__list", role: "listbox", "aria-label": "Available commands",
                        for (i, item) in filtered.iter().enumerate() {
                            {
                                let cmd_id = item.id.clone();
                                let is_sel = i == active;
                                let cls = if is_sel { "av-cmdk__item is-active" } else { "av-cmdk__item" };
                                rsx! {
                                    li {
                                        id: "{id}-opt-{i}",
                                        class: "{cls}",
                                        role: "option",
                                        "aria-selected": "{is_sel}",
                                        onclick: move |_| {
                                            onrun.call(cmd_id.clone());
                                            query.set(String::new());
                                            active_idx.set(0);
                                            onclose.call(());
                                        },
                                        span { "{item.label} ({item.group})" }
                                        Badge { "{item.shortcut}" }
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
