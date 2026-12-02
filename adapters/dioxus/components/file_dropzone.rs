//! Drag-and-drop file upload surface with real file ingestion, drag-depth flicker guard, validation, and removable file queue.

use super::{Badge, BadgeVariant, Button, ButtonSize, ButtonVariant};
use dioxus::html::HasFileData;
use dioxus::prelude::*;

#[derive(Clone, PartialEq, Eq)]
pub struct DropzoneFile {
    pub id: usize,
    pub name: String,
    pub size_bytes: u64,
    pub size_label: String,
    pub valid: bool,
}

pub type QueuedFileData = DropzoneFile;

fn dz_format_size(bytes: u64) -> String {
    if bytes == 0 {
        "0 KB".to_string()
    } else if bytes >= 1024 * 1024 {
        format!("{:.1} MB", bytes as f64 / (1024.0 * 1024.0))
    } else {
        format!("{} KB", (bytes / 1024).max(1))
    }
}

fn dz_validate_file(name: &str, size_bytes: u64, accepted: &[String], max_mb: u64) -> Result<(), String> {
    let lower = name.to_ascii_lowercase();
    let ext_ok = accepted.is_empty()
        || accepted
            .iter()
            .any(|ext| lower.ends_with(&ext.to_ascii_lowercase()));
    if !ext_ok {
        return Err(format!(
            "Unsupported extension for \"{name}\". Accepted: {}.",
            accepted.join(", ")
        ));
    }
    let max_bytes = max_mb.saturating_mul(1024 * 1024);
    if size_bytes > max_bytes {
        return Err(format!(
            "\"{name}\" ({}) exceeds the {max_mb} MB limit.",
            dz_format_size(size_bytes)
        ));
    }
    Ok(())
}

#[component]
pub fn FileDropzone(
    #[props(default = "dx-dropzone".to_string())] id_prefix: String,
    #[props(default = "Upload Shaders or Tokens".to_string())] label: String,
    #[props(default = vec![".rs".into(), ".wgsl".into(), ".json".into(), ".css".into()])]
    accepted_extensions: Vec<String>,
    #[props(default = 5u64)] max_size_mb: u64,
    #[props(default)] initial_files: Vec<DropzoneFile>,
    #[props(default = false)] show_demo_presets: bool,
    onchange: Option<EventHandler<Vec<DropzoneFile>>>,
) -> Element {
    let mut next_id = use_signal(|| initial_files.iter().map(|f| f.id).max().unwrap_or(0) + 1);
    let mut files = use_signal(move || initial_files);
    let mut error_msg = use_signal(|| None::<String>);
    let mut drag_depth = use_signal(|| 0i32);

    let formats_display = if accepted_extensions.is_empty() {
        "Any file".to_string()
    } else {
        accepted_extensions.join(", ")
    };
    let accept_attr = accepted_extensions.join(",");
    let accepted_for_drop = accepted_extensions.clone();
    let accepted_for_input = accepted_extensions.clone();
    let accepted_for_presets = accepted_extensions.clone();
    let target_cls = if drag_depth() > 0 {
        "av-dropzone__target av-dropzone__target--active"
    } else {
        "av-dropzone__target"
    };

    let mut ingest_files = move |incoming: Vec<(String, u64)>, accepted: &[String]| {
        if incoming.is_empty() {
            return;
        }
        let mut list = files();
        let mut added_any = false;
        let mut first_err: Option<String> = None;

        for (name, size_bytes) in incoming {
            match dz_validate_file(&name, size_bytes, accepted, max_size_mb) {
                Ok(()) => {
                    let id = next_id();
                    next_id.set(id + 1);
                    list.push(DropzoneFile {
                        id,
                        name,
                        size_bytes,
                        size_label: dz_format_size(size_bytes),
                        valid: true,
                    });
                    added_any = true;
                }
                Err(err) => {
                    if first_err.is_none() {
                        first_err = Some(err);
                    }
                }
            }
        }

        error_msg.set(first_err);
        if added_any {
            files.set(list.clone());
            if let Some(cb) = &onchange {
                cb.call(list);
            }
        }
    };

    rsx! {
        section { id: "{id_prefix}", class: "av-card av-dropzone-card", "aria-label": "{label}",
            div { class: "av-card__header",
                h3 { class: "av-card__title", "{label}" }
                p { class: "av-card__description", "Accepted: {formats_display} · Max {max_size_mb} MB per file" }
            }
            div { class: "av-card__body",
                label {
                    class: "{target_cls}",
                    r#for: "{id_prefix}-input",
                    ondragenter: move |evt| {
                        evt.prevent_default();
                        drag_depth.set(drag_depth() + 1);
                    },
                    ondragover: move |evt| {
                        evt.prevent_default();
                        if drag_depth() <= 0 {
                            drag_depth.set(1);
                        }
                    },
                    ondragleave: move |evt| {
                        evt.prevent_default();
                        drag_depth.set((drag_depth() - 1).max(0));
                    },
                    ondrop: move |evt: DragEvent| {
                        evt.prevent_default();
                        drag_depth.set(0);
                        let dropped: Vec<(String, u64)> = evt
                            .data()
                            .files()
                            .into_iter()
                            .map(|f| (f.name(), f.size()))
                            .collect();
                        ingest_files(dropped, &accepted_for_drop);
                    },
                    input {
                        id: "{id_prefix}-input",
                        class: "av-sr-only",
                        r#type: "file",
                        multiple: true,
                        accept: "{accept_attr}",
                        onchange: move |evt: FormEvent| {
                            let selected: Vec<(String, u64)> = evt
                                .files()
                                .into_iter()
                                .map(|f| (f.name(), f.size()))
                                .collect();
                            ingest_files(selected, &accepted_for_input);
                        },
                    }
                    span { class: "av-dropzone__prompt", "Drop files here or click to browse" }
                    span { class: "av-hint", "Formats: {formats_display} (up to {max_size_mb} MB)" }
                }
                if show_demo_presets {
                    div { class: "av-dropzone__presets",
                        Button {
                            variant: ButtonVariant::Outline,
                            size: ButtonSize::Sm,
                            onclick: {
                                let acc = accepted_for_presets.clone();
                                move |_| ingest_files(vec![("themes.json".to_string(), 43_008)], &acc)
                            },
                            "+ themes.json"
                        }
                        Button {
                            variant: ButtonVariant::Outline,
                            size: ButtonSize::Sm,
                            onclick: {
                                let acc = accepted_for_presets.clone();
                                move |_| ingest_files(vec![("invalid-archive.zip".to_string(), 120_000)], &acc)
                            },
                            "Test bad .zip"
                        }
                        Button {
                            variant: ButtonVariant::Outline,
                            size: ButtonSize::Sm,
                            onclick: {
                                let acc = accepted_for_presets.clone();
                                move |_| ingest_files(vec![("oversized-pack.json".to_string(), 8_400_000)], &acc)
                            },
                            "Test >5 MB"
                        }
                    }
                }
                if let Some(err) = error_msg() {
                    div { class: "av-dropzone__error", role: "alert",
                        Badge { variant: BadgeVariant::Danger, "Invalid" }
                        span { "{err}" }
                    }
                }
                if files().is_empty() {
                    div { class: "av-empty-state", "No files queued yet." }
                } else {
                    ul { class: "av-dropzone__list",
                        for file in files() {
                            {
                                let fid = file.id;
                                rsx! {
                                    li { key: "{fid}", class: "av-dropzone__item",
                                        div { class: "av-dropzone__file-meta",
                                            span { class: "av-dropzone__file-name", "{file.name}" }
                                            span { class: "av-hint av-tabular", "{file.size_label}" }
                                        }
                                        div { class: "av-dropzone__file-actions",
                                            Badge { variant: BadgeVariant::Success, "Ready" }
                                            Button {
                                                variant: ButtonVariant::Ghost,
                                                size: ButtonSize::Sm,
                                                onclick: move |_| {
                                                    let next: Vec<DropzoneFile> = files()
                                                        .into_iter()
                                                        .filter(|item| item.id != fid)
                                                        .collect();
                                                    files.set(next.clone());
                                                    if let Some(cb) = &onchange {
                                                        cb.call(next);
                                                    }
                                                },
                                                "Remove"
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
    }
}
