//! SaaS application shell with sidebar, KPI metrics, searchable activity table, and empty state.

use super::{Badge, BadgeVariant, Button, ButtonVariant, InputField, Select, SelectOptionData};
use dioxus::prelude::*;

#[derive(Clone, PartialEq)]
pub struct PipelineRowData {
    pub artifact: String,
    pub target: String,
    pub status: String,
    pub variant: BadgeVariant,
    pub updated: String,
}

#[component]
pub fn SaasDashboardShell(
    #[props(default = "dx-dash".to_string())] id_prefix: String,
    brand: String,
    title: String,
    kpis: Vec<(String, String)>,
    rows: Vec<PipelineRowData>,
    onaction: Option<EventHandler<MouseEvent>>,
) -> Element {
    let mut active_nav = use_signal(|| 0usize);
    let mut query = use_signal(String::new);
    let mut status_filter = use_signal(|| "all".to_string());

    let q = query().to_ascii_lowercase();
    let sf = status_filter();
    let filtered: Vec<&PipelineRowData> = rows
        .iter()
        .filter(|r| {
            let matches_q = q.is_empty()
                || r.artifact.to_ascii_lowercase().contains(&q)
                || r.target.to_ascii_lowercase().contains(&q);
            let matches_s = sf == "all" || r.status.eq_ignore_ascii_case(&sf);
            matches_q && matches_s
        })
        .collect();

    rsx! {
        section { class: "av-shell",
            aside { class: "av-shell__sidebar",
                div { class: "av-shell__brand", "{brand}" }
                nav { class: "av-shell__nav",
                    for (idx, nav_label) in ["Deployments", "Token Sync", "Workspace Keys"].iter().enumerate() {
                        button {
                            r#type: "button",
                            class: "av-nav-item",
                            "aria-current": if active_nav() == idx { "page" },
                            onclick: move |_| active_nav.set(idx),
                            "{nav_label}"
                        }
                    }
                }
            }
            div { class: "av-shell__main",
                div { class: "av-shell__topbar",
                    h2 { "{title}" }
                    div { class: "av-row",
                        InputField {
                            id: "{id_prefix}-search",
                            label: "Filter builds".to_string(),
                            input_type: "search".to_string(),
                            placeholder: "Filter artifact or target...".to_string(),
                            value: query(),
                            oninput: move |e: FormEvent| query.set(e.value()),
                        }
                        Select {
                            id: "{id_prefix}-status",
                            label: "Status".to_string(),
                            options: vec![
                                SelectOptionData { value: "all".into(), label: "All".into() },
                                SelectOptionData { value: "passing".into(), label: "Passing".into() },
                                SelectOptionData { value: "beta".into(), label: "Beta".into() },
                            ],
                            selected_value: status_filter(),
                            onchange: move |v| status_filter.set(v),
                        }
                        Button { variant: ButtonVariant::Primary, onclick: onaction, "Trigger Check" }
                    }
                }
                if !kpis.is_empty() {
                    div { class: "av-kpi-strip",
                        for (k_label, k_val) in kpis {
                            div { class: "av-kpi-cell",
                                div { class: "av-kpi-cell__label", "{k_label}" }
                                div { class: "av-kpi-cell__value av-tabular", "{k_val}" }
                            }
                        }
                    }
                }
                if filtered.is_empty() {
                    div { class: "av-empty-state", "No matching artifacts." }
                } else {
                    div { class: "av-table-wrap",
                        table { class: "av-table",
                            thead {
                                tr {
                                    th { "Artifact" }
                                    th { "Target" }
                                    th { "Status" }
                                    th { "Updated" }
                                }
                            }
                            tbody {
                                for row in filtered {
                                    tr {
                                        td { "{row.artifact}" }
                                        td { "{row.target}" }
                                        td { Badge { variant: row.variant, "{row.status}" } }
                                        td { class: "av-tabular", "{row.updated}" }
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
