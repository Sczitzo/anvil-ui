//! Copy-and-own Dioxus 0.7 primitives (all 8 core primitives) styled by `core/styles/anvil.css`.

use dioxus::prelude::*;
use std::rc::Rc;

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

#[derive(Clone, Copy, PartialEq, Eq, Default)]
pub enum BadgeVariant {
    #[default]
    Neutral,
    Primary,
    Success,
    Warning,
    Danger,
}

impl BadgeVariant {
    pub fn class_name(self) -> &'static str {
        match self {
            Self::Neutral => "av-badge--neutral",
            Self::Primary => "av-badge--primary",
            Self::Success => "av-badge--success",
            Self::Warning => "av-badge--warning",
            Self::Danger => "av-badge--danger",
        }
    }
}

#[component]
pub fn Badge(#[props(default)] variant: BadgeVariant, children: Element) -> Element {
    let cls = format!("av-badge {}", variant.class_name());
    rsx! {
        span { class: "{cls}", {children} }
    }
}

#[component]
pub fn InputField(
    id: String,
    label: String,
    #[props(default = "text".to_string())] input_type: String,
    #[props(default)] placeholder: String,
    value: String,
    hint: Option<String>,
    error: Option<String>,
    #[props(default)] disabled: bool,
    oninput: EventHandler<FormEvent>,
) -> Element {
    let is_invalid = error.is_some();
    let msg_id = format!("{id}-msg");
    let has_msg = error.is_some() || hint.is_some();
    rsx! {
        div { class: "av-field",
            label { class: "av-label", r#for: "{id}", "{label}" }
            input {
                id: "{id}",
                class: "av-input",
                r#type: "{input_type}",
                placeholder: "{placeholder}",
                value: "{value}",
                disabled: disabled,
                "aria-invalid": "{is_invalid}",
                "aria-describedby": if has_msg { "{msg_id}" },
                oninput: move |evt| oninput.call(evt),
            }
            if let Some(err) = error {
                span { id: "{msg_id}", class: "av-error-text", "{err}" }
            } else if let Some(hint_text) = hint {
                span { id: "{msg_id}", class: "av-hint", "{hint_text}" }
            }
        }
    }
}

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

/// Modal dialog with backdrop click and `Escape` dismissal plus `aria-modal` semantics.
/// Note: Dioxus cross-platform templates do not bundle browser-specific DOM `focus()` traps;
/// host web apps can attach an `onmounted` eval focus hook if full Tab-wrapping is required.
#[component]
pub fn Dialog(
    id: String,
    title: String,
    description: String,
    open: bool,
    onclose: EventHandler<()>,
    footer: Option<Element>,
    children: Element,
) -> Element {
    if !open {
        return rsx! {};
    }
    rsx! {
        div {
            class: "av-dialog-backdrop",
            onclick: move |_| onclose.call(()),
            onkeydown: move |evt: KeyboardEvent| {
                if evt.key() == Key::Escape {
                    evt.stop_propagation();
                    onclose.call(());
                }
            },
            div {
                id: "{id}",
                class: "av-dialog",
                role: "dialog",
                "aria-modal": "true",
                "aria-labelledby": "{id}-title",
                "aria-describedby": "{id}-desc",
                tabindex: "-1",
                onclick: move |evt| evt.stop_propagation(),
                div { class: "av-dialog__header",
                    div {
                        h2 { id: "{id}-title", class: "av-dialog__title", "{title}" }
                        p { id: "{id}-desc", class: "av-dialog__description", "{description}" }
                    }
                    button {
                        r#type: "button",
                        class: "av-btn av-btn--ghost av-btn--sm",
                        "aria-label": "Close dialog",
                        onclick: move |_| onclose.call(()),
                        "Close"
                    }
                }
                {children}
                if let Some(footer_el) = footer {
                    div { class: "av-dialog__footer", {footer_el} }
                }
            }
        }
    }
}

#[derive(Clone, PartialEq)]
pub struct TabItemData {
    pub id: String,
    pub label: String,
    pub content: Element,
}

/// Keyboard-navigable tabs supporting `ArrowLeft`, `ArrowRight`, `Home`, and `End` selection
/// with automatic focus movement onto the newly activated tab button.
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
