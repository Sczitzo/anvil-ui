//! Authentication flow with password and magic-link tabs, password toggle, and error validation.

use super::{Button, ButtonVariant, Card, InputField, TabItemData, Tabs};
use dioxus::prelude::*;

#[component]
pub fn AuthFlow(
    #[props(default = "dx-auth".to_string())] id_prefix: String,
    onsubmit: EventHandler<String>,
) -> Element {
    let mut tab_idx = use_signal(|| 0usize);
    let mut email = use_signal(String::new);
    let mut password = use_signal(String::new);
    let mut show_pw = use_signal(|| false);
    let mut email_error = use_signal(|| None::<String>);
    let mut pw_error = use_signal(|| None::<String>);
    let mut magic_email = use_signal(String::new);
    let mut magic_error = use_signal(|| None::<String>);

    let is_valid_email = |raw: &str| -> bool {
        let s = raw.trim();
        if s.contains(char::is_whitespace) {
            return false;
        }
        if let Some((local, domain)) = s.split_once('@') {
            !local.is_empty() && domain.contains('.') && !domain.starts_with('.') && !domain.ends_with('.')
        } else {
            false
        }
    };

    let pw_form = rsx! {
        form {
            class: "av-auth-form",
            novalidate: true,
            onsubmit: move |e: FormEvent| {
                e.prevent_default();
                let em = email().trim().to_string();
                let bad_email = !is_valid_email(&em);
                let bad_pw = password().len() < 8;
                email_error.set(if bad_email {
                    Some("Enter a valid work email address.".to_string())
                } else {
                    None
                });
                pw_error.set(if bad_pw {
                    Some("Password must be at least 8 characters.".to_string())
                } else {
                    None
                });
                if !bad_email && !bad_pw {
                    onsubmit.call(em);
                }
            },
            InputField {
                id: "{id_prefix}-email",
                label: "Work email".to_string(),
                input_type: "email".to_string(),
                placeholder: "builder@anvil-ui.dev".to_string(),
                value: email(),
                error: email_error(),
                oninput: move |e: FormEvent| email.set(e.value()),
            }
            div { class: "av-field",
                label { class: "av-label", r#for: "{id_prefix}-password", "Password" }
                div { class: "av-password-row",
                    input {
                        id: "{id_prefix}-password",
                        class: "av-input",
                        r#type: if show_pw() { "text" } else { "password" },
                        placeholder: "Minimum 8 characters",
                        value: "{password()}",
                        "aria-invalid": "{pw_error().is_some()}",
                        "aria-describedby": if pw_error().is_some() { "{id_prefix}-pw-msg" },
                        oninput: move |e: FormEvent| password.set(e.value()),
                    }
                    Button {
                        variant: ButtonVariant::Outline,
                        onclick: move |_| show_pw.set(!show_pw()),
                        if show_pw() { "Hide password" } else { "Show password" }
                    }
                }
                if let Some(err) = pw_error() {
                    span { id: "{id_prefix}-pw-msg", class: "av-error-text", "{err}" }
                }
            }
            Button {
                button_type: "submit".to_string(),
                variant: ButtonVariant::Primary,
                "Sign in"
            }
        }
    };

    let magic_form = rsx! {
        form {
            class: "av-auth-form",
            novalidate: true,
            onsubmit: move |e: FormEvent| {
                e.prevent_default();
                let em = magic_email().trim().to_string();
                if !is_valid_email(&em) {
                    magic_error.set(Some("Enter a valid email address for the magic link.".to_string()));
                } else {
                    magic_error.set(None);
                    onsubmit.call(em);
                }
            },
            InputField {
                id: "{id_prefix}-magic-email",
                label: "Work email".to_string(),
                input_type: "email".to_string(),
                placeholder: "builder@anvil-ui.dev".to_string(),
                value: magic_email(),
                error: magic_error(),
                oninput: move |e: FormEvent| magic_email.set(e.value()),
            }
            Button {
                button_type: "submit".to_string(),
                variant: ButtonVariant::Outline,
                "Send Magic Link"
            }
        }
    };

    rsx! {
        Card {
            title: "Sign in to workspace".to_string(),
            description: Some("Password and Magic Link sign-in with accessible field validation.".to_string()),
            Tabs {
                group_label: "Sign in method".to_string(),
                items: vec![
                    TabItemData { id: format!("{id_prefix}-pw"), label: "Password".into(), content: pw_form },
                    TabItemData { id: format!("{id_prefix}-magic"), label: "Magic Link".into(), content: magic_form },
                ],
                active_index: tab_idx(),
                onchange: move |i| tab_idx.set(i),
            }
        }
    }
}
