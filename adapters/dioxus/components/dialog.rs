//! Modal dialog with focus-on-open, Tab focus wrapping, Escape dismissal, and backdrop dismissal.

use dioxus::prelude::*;
use std::rc::Rc;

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
    let mut dialog_el = use_signal(|| None::<Rc<MountedData>>);
    let mut close_btn_el = use_signal(|| None::<Rc<MountedData>>);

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
                onmounted: move |evt| {
                    let data = evt.data();
                    dialog_el.set(Some(data.clone()));
                    async move {
                        let _ = data.set_focus(true).await;
                    }
                },
                onclick: move |evt| evt.stop_propagation(),
                onkeydown: move |evt: KeyboardEvent| {
                    if evt.key() == Key::Escape {
                        evt.stop_propagation();
                        onclose.call(());
                    }
                },
                div { class: "av-dialog__header",
                    div {
                        h2 { id: "{id}-title", class: "av-dialog__title", "{title}" }
                        p { id: "{id}-desc", class: "av-dialog__description", "{description}" }
                    }
                    button {
                        r#type: "button",
                        class: "av-btn av-btn--ghost av-btn--sm",
                        "aria-label": "Close dialog",
                        onmounted: move |evt| close_btn_el.set(Some(evt.data())),
                        onkeydown: move |evt: KeyboardEvent| {
                            if evt.key() == Key::Tab && evt.modifiers().shift() {
                                evt.prevent_default();
                                if let Some(el) = dialog_el.read().clone() {
                                    spawn(async move {
                                        let _ = el.set_focus(true).await;
                                    });
                                }
                            }
                        },
                        onclick: move |_| onclose.call(()),
                        "Close"
                    }
                }
                {children}
                if let Some(footer_el) = footer {
                    div { class: "av-dialog__footer", {footer_el} }
                }
                span {
                    class: "av-sr-only",
                    tabindex: "0",
                    "aria-hidden": "true",
                    onfocus: move |_| {
                        if let Some(el) = close_btn_el.read().clone().or_else(|| dialog_el.read().clone()) {
                            spawn(async move {
                                let _ = el.set_focus(true).await;
                            });
                        }
                    },
                }
            }
        }
    }
}
