//! AI workbench with conversation list, collapsible reasoning steps, copyable code, and prompt composer.

use super::{Badge, Button, ButtonVariant, InputField};
use dioxus::prelude::*;

#[component]
pub fn AiChatWorkbench(
    #[props(default = "dx-ai".to_string())] id_prefix: String,
    assistant_name: String,
    threads: Vec<String>,
    user_prompt: String,
    reasoning_summary: String,
    code_snippet: String,
    onsend: EventHandler<String>,
) -> Element {
    let mut active_thread = use_signal(|| 0usize);
    let mut draft = use_signal(String::new);
    rsx! {
        section { class: "av-ai-chat",
            aside { class: "av-ai-chat__threads",
                for (i, t) in threads.iter().enumerate() {
                    button {
                        r#type: "button",
                        class: "av-nav-item",
                        "aria-current": if active_thread() == i { "page" },
                        onclick: move |_| active_thread.set(i),
                        "{t}"
                    }
                }
            }
            div { class: "av-ai-chat__main",
                div { class: "av-ai-chat__header",
                    strong { "{assistant_name}" }
                    Badge { "Rust Liveview" }
                }
                div { class: "av-ai-chat__messages",
                    div { class: "av-msg av-msg--user", "{user_prompt}" }
                    div { class: "av-msg av-msg--assistant",
                        details { class: "av-reasoning",
                            summary { class: "av-reasoning__summary", "Reasoning steps" }
                            div { class: "av-reasoning__body", "{reasoning_summary}" }
                        }
                        div { class: "av-code-block",
                            pre { code { "{code_snippet}" } }
                        }
                    }
                }
                form {
                    class: "av-ai-chat__composer",
                    onsubmit: move |e: FormEvent| {
                        e.prevent_default();
                        let val = draft().trim().to_string();
                        if !val.is_empty() {
                            onsend.call(val);
                            draft.set(String::new());
                        }
                    },
                    InputField {
                        id: "{id_prefix}-prompt",
                        label: "Ask Anvil Agent".to_string(),
                        placeholder: "Ask about tokens or components...".to_string(),
                        value: draft(),
                        oninput: move |e: FormEvent| draft.set(e.value()),
                    }
                    Button {
                        button_type: "submit".to_string(),
                        variant: ButtonVariant::Primary,
                        "Send"
                    }
                }
            }
        }
    }
}
