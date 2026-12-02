//! Sortable, searchable, and paginated data table with aria-sort headers, page size selector, and empty state.

use super::{Button, ButtonSize, ButtonVariant, InputField};
use dioxus::prelude::*;

#[derive(Clone, Copy, PartialEq, Eq, Default)]
pub enum TableSortDirection {
    #[default]
    None,
    Ascending,
    Descending,
}

impl TableSortDirection {
    pub fn aria_sort(self) -> &'static str {
        match self {
            Self::None => "none",
            Self::Ascending => "ascending",
            Self::Descending => "descending",
        }
    }

    pub fn indicator(self) -> &'static str {
        match self {
            Self::None => "↕",
            Self::Ascending => "↑",
            Self::Descending => "↓",
        }
    }
}

#[derive(Clone, PartialEq, Eq)]
pub struct DataTableColumnData {
    pub key: String,
    pub label: String,
    pub sortable: bool,
    pub numeric: bool,
}

impl DataTableColumnData {
    pub fn new(key: impl Into<String>, label: impl Into<String>) -> Self {
        Self {
            key: key.into(),
            label: label.into(),
            sortable: true,
            numeric: false,
        }
    }

    pub fn sortable(mut self, sortable: bool) -> Self {
        self.sortable = sortable;
        self
    }

    pub fn numeric(mut self, numeric: bool) -> Self {
        self.numeric = numeric;
        self
    }
}

#[derive(Clone, PartialEq, Eq)]
pub struct DataTableRowData {
    pub id: String,
    pub cells: Vec<String>,
}

fn compare_table_cells(a: &str, b: &str, numeric: bool) -> std::cmp::Ordering {
    if numeric {
        let parse_num = |s: &str| -> Option<f64> {
            let cleaned: String = s
                .chars()
                .filter(|c| c.is_ascii_digit() || matches!(c, '.' | '-' | '+'))
                .collect();
            if cleaned.is_empty() {
                None
            } else {
                cleaned.parse::<f64>().ok()
            }
        };
        if let (Some(na), Some(nb)) = (parse_num(a), parse_num(b)) {
            if let Some(ord) = na.partial_cmp(&nb) {
                return ord;
            }
        }
    }
    a.to_ascii_lowercase().cmp(&b.to_ascii_lowercase())
}

#[component]
pub fn DataTable(
    #[props(default = "dx-table".to_string())] id_prefix: String,
    caption: String,
    columns: Vec<DataTableColumnData>,
    rows: Vec<DataTableRowData>,
    #[props(default = 5usize)] initial_page_size: usize,
) -> Element {
    let mut query = use_signal(String::new);
    let mut sort_col = use_signal(|| None::<String>);
    let mut sort_dir = use_signal(|| TableSortDirection::None);
    let mut page = use_signal(|| 0usize);
    let mut page_size = use_signal(move || if initial_page_size == 10 { 10usize } else { 5usize });

    let q = query().trim().to_ascii_lowercase();
    let mut filtered: Vec<&DataTableRowData> = rows
        .iter()
        .filter(|row| {
            q.is_empty()
                || row
                    .cells
                    .iter()
                    .any(|cell| cell.to_ascii_lowercase().contains(&q))
        })
        .collect();

    let active_sort_col = sort_col();
    let active_sort_dir = sort_dir();
    if active_sort_dir != TableSortDirection::None {
        if let Some(ref key) = active_sort_col {
            if let Some((col_idx, col)) = columns
                .iter()
                .enumerate()
                .find(|(_, c)| c.sortable && c.key == *key)
            {
                filtered.sort_by(|ra, rb| {
                    let ca = ra.cells.get(col_idx).map(String::as_str).unwrap_or("");
                    let cb = rb.cells.get(col_idx).map(String::as_str).unwrap_or("");
                    let ord = compare_table_cells(ca, cb, col.numeric);
                    match active_sort_dir {
                        TableSortDirection::Descending => ord.reverse(),
                        _ => ord,
                    }
                });
            }
        }
    }

    let total_matches = filtered.len();
    let ps = page_size().max(1);
    let total_pages = if total_matches == 0 {
        1
    } else {
        total_matches.div_ceil(ps)
    };
    let current_page = page().min(total_pages - 1);
    let start = current_page * ps;
    let visible: Vec<DataTableRowData> = filtered
        .into_iter()
        .skip(start)
        .take(ps)
        .cloned()
        .collect();

    let colspan = columns.len().max(1);
    let page_size_str = ps.to_string();

    rsx! {
        section { id: "{id_prefix}", class: "av-table-card",
            div { class: "av-table-toolbar",
                div { class: "av-table-search",
                    InputField {
                        id: "{id_prefix}-search",
                        label: format!("Search {caption}"),
                        input_type: "search".to_string(),
                        placeholder: "Search rows...".to_string(),
                        value: query(),
                        oninput: move |e: FormEvent| {
                            query.set(e.value());
                            page.set(0);
                        },
                    }
                }
                div { class: "av-table-controls",
                    span { class: "av-hint av-tabular av-table-meta", "{total_matches} results" }
                    div { class: "av-table-pagesize",
                        div { class: "av-field",
                            label { class: "av-label", r#for: "{id_prefix}-page-size", "Rows per page" }
                            select {
                                id: "{id_prefix}-page-size",
                                class: "av-input",
                                value: "{page_size_str}",
                                onchange: move |e: FormEvent| {
                                    let next = if e.value() == "10" { 10 } else { 5 };
                                    page_size.set(next);
                                    page.set(0);
                                },
                                option { value: "5", selected: ps == 5, "5 / page" }
                                option { value: "10", selected: ps == 10, "10 / page" }
                            }
                        }
                    }
                }
            }
            div { class: "av-table-wrap",
                table { class: "av-table",
                    caption { class: "av-sr-only", "{caption}" }
                    thead {
                        tr {
                            for col in columns.iter() {
                                {
                                    let is_sorted = active_sort_col.as_deref() == Some(col.key.as_str());
                                    let dir = if is_sorted { active_sort_dir } else { TableSortDirection::None };
                                    let key_owned = col.key.clone();
                                    let th_cls = if col.numeric { "av-table__th--numeric" } else { "" };
                                    rsx! {
                                        th {
                                            scope: "col",
                                            class: "{th_cls}",
                                            "aria-sort": "{dir.aria_sort()}",
                                            if col.sortable {
                                                button {
                                                    r#type: "button",
                                                    class: "av-table__sort",
                                                    onclick: move |_| {
                                                        let current_key = sort_col();
                                                        let next_dir = if current_key.as_deref() == Some(key_owned.as_str()) {
                                                            match sort_dir() {
                                                                TableSortDirection::None => TableSortDirection::Ascending,
                                                                TableSortDirection::Ascending => TableSortDirection::Descending,
                                                                TableSortDirection::Descending => TableSortDirection::None,
                                                            }
                                                        } else {
                                                            TableSortDirection::Ascending
                                                        };
                                                        if next_dir == TableSortDirection::None {
                                                            sort_col.set(None);
                                                        } else {
                                                            sort_col.set(Some(key_owned.clone()));
                                                        }
                                                        sort_dir.set(next_dir);
                                                        page.set(0);
                                                    },
                                                    span { "{col.label}" }
                                                    span { class: "av-table__sort-icon", "aria-hidden": "true", "{dir.indicator()}" }
                                                }
                                            } else {
                                                "{col.label}"
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    tbody {
                        if visible.is_empty() {
                            tr { class: "av-table__empty-row",
                                td { colspan: "{colspan}", class: "av-empty-state", "No matching rows." }
                            }
                        } else {
                            for row in visible {
                                tr { key: "{row.id}",
                                    for (idx, col) in columns.iter().enumerate() {
                                        {
                                            let val = row.cells.get(idx).map(String::as_str).unwrap_or("");
                                            let td_cls = if col.numeric { "av-tabular av-table__td--numeric" } else { "" };
                                            rsx! {
                                                td { class: "{td_cls}", "{val}" }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            div { class: "av-table-pagination",
                span { class: "av-hint av-tabular", "Page {current_page + 1} of {total_pages}" }
                div { class: "av-table-pagination__actions",
                    Button {
                        variant: ButtonVariant::Outline,
                        size: ButtonSize::Sm,
                        disabled: current_page == 0,
                        onclick: move |_| {
                            if current_page > 0 {
                                page.set(current_page - 1);
                            }
                        },
                        "Previous"
                    }
                    Button {
                        variant: ButtonVariant::Outline,
                        size: ButtonSize::Sm,
                        disabled: current_page + 1 >= total_pages,
                        onclick: move |_| {
                            if current_page + 1 < total_pages {
                                page.set(current_page + 1);
                            }
                        },
                        "Next"
                    }
                }
            }
        }
    }
}
