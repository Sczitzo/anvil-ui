//! Accessible custom select combobox with keyboard option navigation and controlled value sync.

use dioxus::prelude::*;

#[derive(Clone, PartialEq)]
pub struct SelectOptionData {
    pub value: String,
    pub label: String,
}

#[component]
pub fn Select(
    id: String,
    label: String,
    options: Vec<SelectOptionData>,
    selected_value: String,
    onchange: EventHandler<String>,
) -> Element {
    let mut open = use_signal(|| false);
    let mut active_idx = use_signal(|| {
        options
            .iter()
            .position(|o| o.value == selected_value)
            .unwrap_or(0)
    });

    use_effect(use_reactive((&selected_value, &options), move |(val, opts)| {
        if let Some(pos) = opts.iter().position(|o| o.value == val) {
            active_idx.set(pos);
        } else {
            active_idx.set(0);
        }
    }));

    let current_label = options
        .iter()
        .find(|o| o.value == selected_value)
        .map(|o| o.label.clone())
        .unwrap_or_else(|| "Select...".to_string());
    let label_id = format!("{id}-label");
    let listbox_id = format!("{id}-listbox");
    let count = options.len();
    let clamped_active = active_idx().min(count.saturating_sub(1));
    let active_desc = if open() && count > 0 {
        Some(format!("{id}-opt-{clamped_active}"))
    } else {
        None
    };

    let opts_for_keys = options.clone();

    rsx! {
        div { class: "av-field",
            span { id: "{label_id}", class: "av-label", "{label}" }
            div { class: "av-select",
                button {
                    r#type: "button",
                    class: "av-select__trigger",
                    role: "combobox",
                    "aria-labelledby": "{label_id}",
                    "aria-expanded": "{open()}",
                    "aria-controls": "{listbox_id}",
                    "aria-activedescendant": active_desc,
                    onclick: move |_| open.set(!open()),
                    onkeydown: move |evt: KeyboardEvent| {
                        if count == 0 {
                            return;
                        }
                        match evt.key() {
                            Key::ArrowDown => {
                                evt.prevent_default();
                                if !open() {
                                    open.set(true);
                                } else {
                                    active_idx.set((clamped_active + 1) % count);
                                }
                            }
                            Key::ArrowUp => {
                                evt.prevent_default();
                                if !open() {
                                    open.set(true);
                                } else {
                                    active_idx.set((clamped_active + count - 1) % count);
                                }
                            }
                            Key::Home if open() => {
                                evt.prevent_default();
                                active_idx.set(0);
                            }
                            Key::End if open() => {
                                evt.prevent_default();
                                active_idx.set(count - 1);
                            }
                            Key::Enter | Key::Character(_)
                                if matches!(evt.key(), Key::Enter)
                                    || matches!(evt.key(), Key::Character(ref ch) if ch == " ") =>
                            {
                                evt.prevent_default();
                                if !open() {
                                    open.set(true);
                                } else if let Some(chosen) = opts_for_keys.get(clamped_active) {
                                    onchange.call(chosen.value.clone());
                                    open.set(false);
                                }
                            }
                            Key::Escape | Key::Tab => {
                                open.set(false);
                            }
                            _ => {}
                        }
                    },
                    span { class: "av-select__value", "{current_label}" }
                }
                ul {
                    id: "{listbox_id}",
                    class: "av-select__listbox",
                    role: "listbox",
                    "aria-labelledby": "{label_id}",
                    hidden: !open(),
                    for (i, opt) in options.iter().enumerate() {
                        {
                            let val = opt.value.clone();
                            let opt_id = format!("{id}-opt-{i}");
                            let is_sel = opt.value == selected_value;
                            let is_active = open() && i == active_idx();
                            let cls = if is_active {
                                "av-select__option is-active"
                            } else {
                                "av-select__option"
                            };
                            rsx! {
                                li {
                                    id: "{opt_id}",
                                    class: "{cls}",
                                    role: "option",
                                    "aria-selected": "{is_sel}",
                                    onclick: move |_| {
                                        active_idx.set(i);
                                        onchange.call(val.clone());
                                        open.set(false);
                                    },
                                    "{opt.label}"
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
