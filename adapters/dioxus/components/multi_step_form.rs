//! Guided multi-step wizard form with progress indicator, email/required validation, empty state, and confirmation state.

use super::{Button, ButtonVariant, InputField};
use dioxus::prelude::*;

#[derive(Clone, PartialEq, Eq)]
pub struct FormStepData {
    pub id: String,
    pub title: String,
    pub description: String,
    pub field_label: String,
    pub placeholder: String,
    pub required: bool,
}

pub fn default_form_steps() -> Vec<FormStepData> {
    vec![
        FormStepData {
            id: "workspace".into(),
            title: "Workspace".into(),
            description: "Pick a unique slug for your copy-and-own UI package.".into(),
            field_label: "Workspace name".into(),
            placeholder: "anvil-portal".into(),
            required: true,
        },
        FormStepData {
            id: "maintainer".into(),
            title: "Maintainer".into(),
            description: "Provide an owner email for token release notes.".into(),
            field_label: "Maintainer email".into(),
            placeholder: "builder@anvil-ui.dev".into(),
            required: true,
        },
        FormStepData {
            id: "runtime".into(),
            title: "Target".into(),
            description: "Optional notes on your Rust or React target runtime.".into(),
            field_label: "Target runtime".into(),
            placeholder: "Dioxus 0.7 + wgpu".into(),
            required: false,
        },
    ]
}

fn is_email_step(step: &FormStepData) -> bool {
    let id = step.id.to_ascii_lowercase();
    let label = step.field_label.to_ascii_lowercase();
    id == "maintainer" || id.contains("email") || label.contains("email")
}

fn is_valid_email(raw: &str) -> bool {
    let s = raw.trim();
    if s.contains(char::is_whitespace) {
        return false;
    }
    if let Some((local, domain)) = s.split_once('@') {
        !local.is_empty()
            && domain.contains('.')
            && !domain.starts_with('.')
            && !domain.ends_with('.')
            && !domain.contains('@')
    } else {
        false
    }
}

#[component]
pub fn MultiStepForm(
    #[props(default = "dx-stepper".to_string())] id_prefix: String,
    #[props(default = "Workspace Setup".to_string())] title: String,
    #[props(default = default_form_steps())] steps: Vec<FormStepData>,
    oncomplete: Option<EventHandler<Vec<String>>>,
) -> Element {
    let step_count = steps.len();
    let mut active_step = use_signal(|| 0usize);
    let mut values = use_signal(move || vec![String::new(); step_count]);
    let mut error = use_signal(|| None::<String>);
    let mut completed = use_signal(|| false);

    if step_count == 0 {
        return rsx! {
            section { id: "{id_prefix}", class: "av-card av-stepper", "aria-label": "{title}",
                div { class: "av-stepper__header",
                    div {
                        h3 { class: "av-card__title", "{title}" }
                        span { class: "av-hint av-tabular", "0 steps configured" }
                    }
                    span { class: "av-badge av-badge--neutral av-tabular", "0%" }
                }
                div {
                    class: "av-stepper__progress",
                    role: "progressbar",
                    "aria-label": "Step progress",
                    "aria-valuenow": "0",
                    "aria-valuemin": "0",
                    "aria-valuemax": "100",
                    div { class: "av-stepper__progress-fill", style: "transform: scaleX(0)" }
                }
                div { class: "av-stepper__panel",
                    div { class: "av-empty-state", "No steps configured." }
                }
            }
        };
    }

    let current_idx = active_step().min(step_count - 1);
    let is_done = completed();
    let pct = if is_done {
        100
    } else {
        ((current_idx + 1) * 100) / step_count
    };
    let progress_scale = (pct as f64) / 100.0;
    let status_text = if is_done {
        "Completed".to_string()
    } else {
        format!("Step {} of {step_count}", current_idx + 1)
    };
    let current_step = steps.get(current_idx).cloned();
    let current_val = values().get(current_idx).cloned().unwrap_or_default();

    rsx! {
        section { id: "{id_prefix}", class: "av-card av-stepper", "aria-label": "{title}",
            div { class: "av-stepper__header",
                div {
                    h3 { class: "av-card__title", "{title}" }
                    span { class: "av-hint av-tabular", "{status_text}" }
                }
                span { class: "av-badge av-badge--neutral av-tabular", "{pct}%" }
            }
            div {
                class: "av-stepper__progress",
                role: "progressbar",
                "aria-label": "Step progress",
                "aria-valuenow": "{pct}",
                "aria-valuemin": "0",
                "aria-valuemax": "100",
                div { class: "av-stepper__progress-fill", style: "transform: scaleX({progress_scale:.4})" }
            }
            ol { class: "av-stepper__steps",
                for (i, step) in steps.iter().enumerate() {
                    {
                        let step_done = is_done || i < current_idx;
                        let step_active = !is_done && i == current_idx;
                        let cls = if step_active {
                            "av-stepper__step av-stepper__step--active"
                        } else if step_done {
                            "av-stepper__step av-stepper__step--done"
                        } else {
                            "av-stepper__step"
                        };
                        let marker = if step_done { "✓".to_string() } else { (i + 1).to_string() };
                        rsx! {
                            li {
                                key: "{step.id}",
                                class: "{cls}",
                                "aria-current": if step_active { "step" },
                                span { class: "av-stepper__marker", "aria-hidden": "true", "{marker}" }
                                span { class: "av-stepper__step-title", "{step.title}" }
                            }
                        }
                    }
                }
            }
            if !is_done {
                if let Some(err) = error() {
                    div { class: "av-stepper__error", role: "alert",
                        span { class: "av-badge av-badge--danger", "Error" }
                        span { "{err}" }
                    }
                }
            }
            if is_done {
                div { class: "av-stepper__panel",
                    p { class: "av-stepper__panel-title", "All {step_count} steps verified" }
                    p { class: "av-hint", "Configuration is ready. You can reset to test another submission." }
                    div { class: "av-stepper__actions",
                        Button {
                            variant: ButtonVariant::Outline,
                            onclick: move |_| {
                                active_step.set(0);
                                values.set(vec![String::new(); step_count]);
                                error.set(None);
                                completed.set(false);
                            },
                            "Start Over"
                        }
                    }
                }
            } else if let Some(step) = current_step {
                {
                    let step_required = step.required;
                    let step_label = step.field_label.clone();
                    let step_id = step.id.clone();
                    let email_step = is_email_step(&step);
                    let input_type = if email_step { "email".to_string() } else { "text".to_string() };
                    let next_label = if current_idx + 1 >= step_count { "Complete" } else { "Next" };
                    rsx! {
                        div { class: "av-stepper__panel",
                            p { class: "av-stepper__panel-title", "{step.title}" }
                            InputField {
                                id: "{id_prefix}-{step_id}",
                                label: step.field_label.clone(),
                                input_type: input_type,
                                placeholder: step.placeholder.clone(),
                                value: current_val,
                                hint: Some(step.description.clone()),
                                error: error(),
                                oninput: move |e: FormEvent| {
                                    let mut next = values();
                                    if next.len() <= current_idx {
                                        next.resize(current_idx + 1, String::new());
                                    }
                                    next[current_idx] = e.value();
                                    values.set(next);
                                    if error().is_some() {
                                        error.set(None);
                                    }
                                },
                            }
                            div { class: "av-stepper__actions",
                                Button {
                                    variant: ButtonVariant::Outline,
                                    disabled: current_idx == 0,
                                    onclick: move |_| {
                                        if current_idx > 0 {
                                            active_step.set(current_idx - 1);
                                            error.set(None);
                                        }
                                    },
                                    "Back"
                                }
                                Button {
                                    variant: ButtonVariant::Primary,
                                    onclick: move |_| {
                                        let val = values().get(current_idx).cloned().unwrap_or_default();
                                        let trimmed = val.trim();
                                        if step_required && trimmed.is_empty() {
                                            error.set(Some(format!("{step_label} is required before continuing.")));
                                            return;
                                        }
                                        if email_step && !trimmed.is_empty() && !is_valid_email(trimmed) {
                                            error.set(Some("Enter a valid email address (for example, builder@anvil-ui.dev).".to_string()));
                                            return;
                                        }
                                        error.set(None);
                                        if current_idx + 1 >= step_count {
                                            completed.set(true);
                                            if let Some(cb) = &oncomplete {
                                                cb.call(values());
                                            }
                                        } else {
                                            active_step.set(current_idx + 1);
                                        }
                                    },
                                    "{next_label}"
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
