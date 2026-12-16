//! Labeled text input with hint, disabled state, and aria-invalid error message.

use dioxus::prelude::*;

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
                span { id: "{msg_id}", class: "av-error-text", "aria-live": "polite", "{err}" }
            } else if let Some(hint_text) = hint {
                span { id: "{msg_id}", class: "av-hint", "{hint_text}" }
            }
        }
    }
}
