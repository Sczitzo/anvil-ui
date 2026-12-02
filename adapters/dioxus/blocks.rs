//! Copy-and-own Dioxus 0.7 blocks matching `core/styles/anvil.css`.

use super::primitives::{
    Badge, BadgeVariant, Button, ButtonSize, ButtonVariant, Card, InputField, Select,
    SelectOptionData, TabItemData, Tabs,
};
use dioxus::prelude::*;
use std::rc::Rc;

#[component]
pub fn MarketingHero(
    badge: String,
    headline: String,
    lead: String,
    primary_cta: String,
    secondary_cta: String,
    snippets: Vec<TabItemData>,
    on_primary: Option<EventHandler<MouseEvent>>,
    on_secondary: Option<EventHandler<MouseEvent>>,
) -> Element {
    let mut tab_idx = use_signal(|| 0usize);
    rsx! {
        section { class: "av-hero",
            div { class: "av-hero__copy",
                Badge { "{badge}" }
                h1 { class: "av-hero__title", "{headline}" }
                p { class: "av-hero__lead", "{lead}" }
                div { class: "av-hero__actions",
                    Button {
                        variant: ButtonVariant::Primary,
                        size: ButtonSize::Lg,
                        onclick: on_primary,
                        "{primary_cta}"
                    }
                    Button {
                        variant: ButtonVariant::Outline,
                        size: ButtonSize::Lg,
                        onclick: on_secondary,
                        "{secondary_cta}"
                    }
                }
            }
            Card { title: "Install or Copy via CLI".to_string(), elevated: true,
                Tabs {
                    group_label: "Install snippets".to_string(),
                    items: snippets,
                    active_index: tab_idx(),
                    onchange: move |i| tab_idx.set(i),
                }
            }
        }
    }
}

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
                    div { class: "sr-row",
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

#[component]
pub fn AiChatWorkspace(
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

#[derive(Clone, PartialEq)]
pub struct PricingTierData {
    pub name: String,
    pub monthly_price: String,
    pub annual_price: String,
    pub summary: String,
    pub features: Vec<String>,
    pub cta: String,
    pub featured: bool,
}

#[component]
pub fn PricingGrid(tiers: Vec<PricingTierData>, onselect: EventHandler<String>) -> Element {
    let mut annual = use_signal(|| false);
    let period_label = if annual() {
        "/month (billed yearly)"
    } else {
        "/month"
    };
    rsx! {
        section { class: "av-pricing",
            div { class: "av-pricing-toggle",
                div { class: "sr-segmented", role: "group", "aria-label": "Billing period",
                    button {
                        r#type: "button",
                        "aria-pressed": "{!annual()}",
                        onclick: move |_| annual.set(false),
                        "Monthly"
                    }
                    button {
                        r#type: "button",
                        "aria-pressed": "{annual()}",
                        onclick: move |_| annual.set(true),
                        "Annual (Save 20%)"
                    }
                }
            }
            div { class: "av-pricing-grid",
                for tier in tiers {
                    {
                        let price = if annual() { tier.annual_price.clone() } else { tier.monthly_price.clone() };
                        let cls = if tier.featured { "av-card av-pricing-card av-pricing-card--featured" } else { "av-card av-pricing-card" };
                        let tier_name = tier.name.clone();
                        rsx! {
                            article { class: "{cls}",
                                div { class: "av-card__header",
                                    div { class: "sr-row",
                                        h3 { class: "av-card__title", "{tier.name}" }
                                        if tier.featured {
                                            Badge { variant: BadgeVariant::Primary, "Recommended" }
                                        }
                                    }
                                    p { class: "av-card__description", "{tier.summary}" }
                                }
                                div { class: "av-card__body",
                                    div { class: "av-pricing-price av-tabular",
                                        span { "{price}" }
                                        span { class: "av-hint", "{period_label}" }
                                    }
                                    ul { class: "av-pricing-list",
                                        for feat in tier.features {
                                            li { "{feat}" }
                                        }
                                    }
                                }
                                div { class: "av-card__footer",
                                    Button {
                                        variant: if tier.featured { ButtonVariant::Primary } else { ButtonVariant::Outline },
                                        onclick: move |_| onselect.call(tier_name.clone()),
                                        "{tier.cta}"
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

#[derive(Clone, PartialEq)]
pub struct CommandItemData {
    pub id: String,
    pub label: String,
    pub group: String,
    pub shortcut: String,
}

#[component]
pub fn CommandPalette(
    id: String,
    open: bool,
    items: Vec<CommandItemData>,
    onclose: EventHandler<()>,
    onrun: EventHandler<String>,
) -> Element {
    let mut query = use_signal(String::new);
    let mut active_idx = use_signal(|| 0usize);
    if !open {
        return rsx! {};
    }
    let q = query().to_ascii_lowercase();
    let filtered: Vec<CommandItemData> = items
        .into_iter()
        .filter(|it| {
            q.is_empty()
                || it.label.to_ascii_lowercase().contains(&q)
                || it.group.to_ascii_lowercase().contains(&q)
        })
        .collect();
    let count = filtered.len();
    let active = active_idx().min(count.saturating_sub(1));
    let active_desc = if count > 0 {
        Some(format!("{id}-opt-{active}"))
    } else {
        None
    };
    let filtered_for_keys = filtered.clone();

    rsx! {
        div {
            class: "av-dialog-backdrop",
            onclick: move |_| {
                query.set(String::new());
                active_idx.set(0);
                onclose.call(());
            },
            onkeydown: move |evt: KeyboardEvent| {
                if evt.key() == Key::Escape {
                    query.set(String::new());
                    active_idx.set(0);
                    onclose.call(());
                }
            },
            div {
                id: "{id}",
                class: "av-dialog av-cmdk",
                role: "dialog",
                "aria-modal": "true",
                "aria-label": "Command palette",
                onclick: move |evt| evt.stop_propagation(),
                div { class: "av-field",
                    label { class: "av-sr-only", r#for: "{id}-query", "Search commands" }
                    input {
                        id: "{id}-query",
                        class: "av-input",
                        r#type: "search",
                        role: "combobox",
                        "aria-autocomplete": "list",
                        "aria-expanded": "true",
                        "aria-controls": "{id}-list",
                        "aria-activedescendant": active_desc,
                        placeholder: "Type a command or theme...",
                        value: "{query()}",
                        onmounted: move |evt| async move {
                            let _ = evt.set_focus(true).await;
                        },
                        oninput: move |e: FormEvent| {
                            query.set(e.value());
                            active_idx.set(0);
                        },
                        onkeydown: move |evt: KeyboardEvent| {
                            if count == 0 {
                                return;
                            }
                            match evt.key() {
                                Key::ArrowDown => {
                                    evt.prevent_default();
                                    active_idx.set((active + 1) % count);
                                }
                                Key::ArrowUp => {
                                    evt.prevent_default();
                                    active_idx.set((active + count - 1) % count);
                                }
                                Key::Home => {
                                    evt.prevent_default();
                                    active_idx.set(0);
                                }
                                Key::End => {
                                    evt.prevent_default();
                                    active_idx.set(count - 1);
                                }
                                Key::Enter => {
                                    evt.prevent_default();
                                    if let Some(chosen) = filtered_for_keys.get(active) {
                                        onrun.call(chosen.id.clone());
                                        query.set(String::new());
                                        active_idx.set(0);
                                        onclose.call(());
                                    }
                                }
                                _ => {}
                            }
                        },
                    }
                }
                if filtered.is_empty() {
                    div { class: "av-empty-state", "No matching commands." }
                } else {
                    ul { id: "{id}-list", class: "av-cmdk__list", role: "listbox", "aria-label": "Available commands",
                        for (i, item) in filtered.iter().enumerate() {
                            {
                                let cmd_id = item.id.clone();
                                let is_sel = i == active;
                                let cls = if is_sel { "av-cmdk__item is-active" } else { "av-cmdk__item" };
                                rsx! {
                                    li {
                                        id: "{id}-opt-{i}",
                                        class: "{cls}",
                                        role: "option",
                                        "aria-selected": "{is_sel}",
                                        onclick: move |_| {
                                            onrun.call(cmd_id.clone());
                                            query.set(String::new());
                                            active_idx.set(0);
                                            onclose.call(());
                                        },
                                        span { "{item.label} ({item.group})" }
                                        Badge { "{item.shortcut}" }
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

#[derive(Clone, PartialEq)]
pub struct BentoTileData {
    pub title: String,
    pub badge: String,
    pub summary: String,
    pub wide: bool,
}

#[component]
pub fn BentoFeatureGrid(tiles: Vec<BentoTileData>) -> Element {
    rsx! {
        section { class: "av-bento",
            for tile in tiles {
                {
                    let cls = if tile.wide { "av-card av-bento__tile av-bento__tile--wide" } else { "av-card av-bento__tile" };
                    rsx! {
                        article { class: "{cls}",
                            div { class: "av-card__header",
                                div { class: "sr-row",
                                    h3 { class: "av-card__title", "{tile.title}" }
                                    Badge { "{tile.badge}" }
                                }
                            }
                            div { class: "av-card__body",
                                p { "{tile.summary}" }
                            }
                        }
                    }
                }
            }
        }
    }
}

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
                    span { class: "av-hint av-tabular", "{total_matches} results" }
                    div { class: "av-table-pagesize",
                        Select {
                            id: "{id_prefix}-page-size",
                            label: "Rows per page".to_string(),
                            options: vec![
                                SelectOptionData { value: "5".into(), label: "5 / page".into() },
                                SelectOptionData { value: "10".into(), label: "10 / page".into() },
                            ],
                            selected_value: page_size_str,
                            onchange: move |v: String| {
                                let next = if v == "10" { 10 } else { 5 };
                                page_size.set(next);
                                page.set(0);
                            },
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

#[component]
pub fn MultiStepForm(
    #[props(default = "dx-stepper".to_string())] id_prefix: String,
    #[props(default = "Workspace Setup".to_string())] title: String,
    #[props(default = default_form_steps())] steps: Vec<FormStepData>,
    oncomplete: Option<EventHandler<Vec<String>>>,
) -> Element {
    let total = steps.len().max(1);
    let mut active_step = use_signal(|| 0usize);
    let mut values = use_signal(move || vec![String::new(); total]);
    let mut error = use_signal(|| None::<String>);
    let mut completed = use_signal(|| false);

    let current_idx = active_step().min(total - 1);
    let is_done = completed();
    let pct = if is_done {
        100
    } else {
        ((current_idx + 1) * 100) / total
    };
    let status_text = if is_done {
        "Completed".to_string()
    } else {
        format!("Step {} of {total}", current_idx + 1)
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
                Badge { "{pct}%" }
            }
            div {
                class: "av-stepper__progress",
                role: "progressbar",
                "aria-label": "Step progress",
                "aria-valuenow": "{pct}",
                "aria-valuemin": "0",
                "aria-valuemax": "100",
                div { class: "av-stepper__progress-fill", style: "width: {pct}%" }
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
                        Badge { variant: BadgeVariant::Danger, "Error" }
                        span { "{err}" }
                    }
                }
            }
            if is_done {
                div { class: "av-stepper__panel",
                    p { class: "av-stepper__panel-title", "All {total} steps verified" }
                    p { class: "av-hint", "Configuration is ready. You can reset to test another submission." }
                    div { class: "av-stepper__actions",
                        Button {
                            variant: ButtonVariant::Outline,
                            onclick: move |_| {
                                active_step.set(0);
                                values.set(vec![String::new(); total]);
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
                    let next_label = if current_idx + 1 >= total { "Complete" } else { "Next" };
                    rsx! {
                        div { class: "av-stepper__panel",
                            p { class: "av-stepper__panel-title", "{step.title}" }
                            InputField {
                                id: "{id_prefix}-{step_id}",
                                label: step.field_label.clone(),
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
                                        if step_required && val.trim().is_empty() {
                                            error.set(Some(format!("{step_label} is required before continuing.")));
                                            return;
                                        }
                                        error.set(None);
                                        if current_idx + 1 >= total {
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

fn dp_is_leap_year(year: i32) -> bool {
    (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0)
}

fn dp_days_in_month(year: i32, month: u8) -> u8 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if dp_is_leap_year(year) {
                29
            } else {
                28
            }
        }
        _ => 30,
    }
}

fn dp_weekday_sunday0(year: i32, month: u8, day: u8) -> u8 {
    const T: [i32; 12] = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
    let mut y = year;
    if month < 3 {
        y -= 1;
    }
    let m = (month.clamp(1, 12) - 1) as usize;
    (y + y / 4 - y / 100 + y / 400 + T[m] + day as i32).rem_euclid(7) as u8
}

fn dp_month_name(month: u8) -> &'static str {
    match month {
        1 => "January",
        2 => "February",
        3 => "March",
        4 => "April",
        5 => "May",
        6 => "June",
        7 => "July",
        8 => "August",
        9 => "September",
        10 => "October",
        11 => "November",
        12 => "December",
        _ => "Month",
    }
}

#[component]
pub fn DatePicker(
    #[props(default = "dx-datepicker".to_string())] id_prefix: String,
    #[props(default = "Target release date".to_string())] label: String,
    #[props(default = 2026i32)] initial_year: i32,
    #[props(default = 12u8)] initial_month: u8,
    #[props(default = Some("2026-12-15".to_string()))] initial_selected: Option<String>,
    #[props(default)] disabled_dates: Vec<String>,
    onselect: Option<EventHandler<String>>,
) -> Element {
    let mut year = use_signal(move || initial_year);
    let mut month = use_signal(move || initial_month.clamp(1, 12));
    let mut selected = use_signal(move || initial_selected);
    let mut focused_day = use_signal(|| 1u8);
    let mut mounted_days = use_signal(|| vec![None::<Rc<MountedData>>; 31]);

    let cur_year = year();
    let cur_month = month();
    let m_name = dp_month_name(cur_month);
    let total_days = dp_days_in_month(cur_year, cur_month);
    let leading_blanks = dp_weekday_sunday0(cur_year, cur_month, 1);
    let active_focus = focused_day().clamp(1, total_days);
    let selected_readout = selected().unwrap_or_else(|| "None".to_string());

    rsx! {
        section { id: "{id_prefix}", class: "av-card av-datepicker", "aria-label": "{label}",
            div { class: "av-datepicker__header",
                div {
                    span { class: "av-label", "{label}" }
                    div { class: "av-datepicker__title", "{m_name} {cur_year}" }
                }
                div { class: "av-datepicker__nav",
                    Button {
                        variant: ButtonVariant::Outline,
                        size: ButtonSize::Sm,
                        onclick: move |_| {
                            let (ny, nm) = if cur_month == 1 {
                                (cur_year - 1, 12)
                            } else {
                                (cur_year, cur_month - 1)
                            };
                            year.set(ny);
                            month.set(nm);
                            focused_day.set(focused_day().min(dp_days_in_month(ny, nm)).max(1));
                        },
                        "Prev"
                    }
                    Button {
                        variant: ButtonVariant::Outline,
                        size: ButtonSize::Sm,
                        onclick: move |_| {
                            let (ny, nm) = if cur_month == 12 {
                                (cur_year + 1, 1)
                            } else {
                                (cur_year, cur_month + 1)
                            };
                            year.set(ny);
                            month.set(nm);
                            focused_day.set(focused_day().min(dp_days_in_month(ny, nm)).max(1));
                        },
                        "Next"
                    }
                }
            }
            div { class: "av-datepicker__weekdays",
                for wd in ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] {
                    span { class: "av-datepicker__weekday", "aria-hidden": "true", "{wd}" }
                }
            }
            div { class: "av-datepicker__grid", role: "grid", "aria-label": "{m_name} {cur_year}",
                for b in 0..leading_blanks {
                    span { key: "blank-{b}", class: "av-datepicker__day av-datepicker__day--empty", "aria-hidden": "true" }
                }
                for day in 1..=total_days {
                    {
                        let iso = format!("{cur_year:04}-{cur_month:02}-{day:02}");
                        let is_selected = selected().as_deref() == Some(iso.as_str());
                        let is_disabled = disabled_dates.iter().any(|d| d == &iso);
                        let iso_click = iso.clone();
                        let day_idx = (day - 1) as usize;
                        rsx! {
                            button {
                                key: "{iso}",
                                r#type: "button",
                                class: "av-datepicker__day av-tabular",
                                "data-date": "{iso}",
                                "aria-label": "{m_name} {day}, {cur_year}",
                                "aria-selected": "{is_selected}",
                                disabled: is_disabled,
                                tabindex: if day == active_focus { "0" } else { "-1" },
                                onmounted: move |evt| {
                                    let mut list = mounted_days.write();
                                    if list.len() > day_idx {
                                        list[day_idx] = Some(evt.data());
                                    }
                                },
                                onclick: move |_| {
                                    focused_day.set(day);
                                    selected.set(Some(iso_click.clone()));
                                    if let Some(cb) = &onselect {
                                        cb.call(iso_click.clone());
                                    }
                                },
                                onkeydown: move |evt: KeyboardEvent| {
                                    let next_day = match evt.key() {
                                        Key::ArrowRight => Some((day + 1).min(total_days)),
                                        Key::ArrowLeft => Some(day.saturating_sub(1).max(1)),
                                        Key::ArrowDown => Some((day + 7).min(total_days)),
                                        Key::ArrowUp => Some(if day > 7 { day - 7 } else { 1 }),
                                        Key::Home => Some(1),
                                        Key::End => Some(total_days),
                                        _ => None,
                                    };
                                    if let Some(target) = next_day {
                                        evt.prevent_default();
                                        focused_day.set(target);
                                        if let Some(Some(el)) = mounted_days.read().get((target - 1) as usize).cloned() {
                                            spawn(async move {
                                                let _ = el.set_focus(true).await;
                                            });
                                        }
                                    }
                                },
                                "{day}"
                            }
                        }
                    }
                }
            }
            div { class: "av-datepicker__footer",
                span { class: "av-hint", "Selected date" }
                strong { class: "av-tabular", "{selected_readout}" }
            }
        }
    }
}

#[derive(Clone, PartialEq, Eq)]
pub struct QueuedFileData {
    pub id: usize,
    pub name: String,
    pub size_bytes: u64,
    pub size_label: String,
    pub valid: bool,
}

fn dz_format_size(bytes: u64) -> String {
    if bytes >= 1024 * 1024 {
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
    onchange: Option<EventHandler<Vec<QueuedFileData>>>,
) -> Element {
    let mut next_id = use_signal(|| 2usize);
    let mut files = use_signal(|| {
        vec![QueuedFileData {
            id: 1,
            name: "forge-aurora.wgsl".to_string(),
            size_bytes: 2450,
            size_label: "2 KB".to_string(),
            valid: true,
        }]
    });
    let mut error_msg = use_signal(|| None::<String>);
    let mut drag_over = use_signal(|| false);

    let formats_display = if accepted_extensions.is_empty() {
        "Any file".to_string()
    } else {
        accepted_extensions.join(", ")
    };
    let accept_attr = accepted_extensions.join(",");
    let accepted_for_input = accepted_extensions.clone();
    let accepted_for_presets = accepted_extensions.clone();
    let target_cls = if drag_over() {
        "av-dropzone__target av-dropzone__target--active"
    } else {
        "av-dropzone__target"
    };

    let mut try_add_file = move |name: String, size_bytes: u64, accepted: &[String]| {
        match dz_validate_file(&name, size_bytes, accepted, max_size_mb) {
            Ok(()) => {
                error_msg.set(None);
                let id = next_id();
                next_id.set(id + 1);
                let mut list = files();
                list.push(QueuedFileData {
                    id,
                    name,
                    size_bytes,
                    size_label: dz_format_size(size_bytes),
                    valid: true,
                });
                files.set(list.clone());
                if let Some(cb) = &onchange {
                    cb.call(list);
                }
            }
            Err(err) => {
                error_msg.set(Some(err));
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
                    ondragover: move |evt| {
                        evt.prevent_default();
                        drag_over.set(true);
                    },
                    ondragleave: move |_| drag_over.set(false),
                    ondrop: move |evt| {
                        evt.prevent_default();
                        drag_over.set(false);
                    },
                    input {
                        id: "{id_prefix}-input",
                        class: "av-sr-only",
                        r#type: "file",
                        multiple: true,
                        accept: "{accept_attr}",
                        onchange: move |evt: FormEvent| {
                            for f in evt.files() {
                                try_add_file(f.name(), f.size(), &accepted_for_input);
                            }
                        },
                    }
                    span { class: "av-dropzone__prompt", "Drop files here or click to browse" }
                    span { class: "av-hint", "Formats: {formats_display} (up to {max_size_mb} MB)" }
                }
                div { class: "av-dropzone__presets",
                    Button {
                        variant: ButtonVariant::Outline,
                        size: ButtonSize::Sm,
                        onclick: {
                            let acc = accepted_for_presets.clone();
                            move |_| try_add_file("themes.json".to_string(), 43_008, &acc)
                        },
                        "+ themes.json"
                    }
                    Button {
                        variant: ButtonVariant::Outline,
                        size: ButtonSize::Sm,
                        onclick: {
                            let acc = accepted_for_presets.clone();
                            move |_| try_add_file("invalid-archive.zip".to_string(), 120_000, &acc)
                        },
                        "Test bad .zip"
                    }
                    Button {
                        variant: ButtonVariant::Outline,
                        size: ButtonSize::Sm,
                        onclick: {
                            let acc = accepted_for_presets.clone();
                            move |_| try_add_file("oversized-pack.json".to_string(), 8_400_000, &acc)
                        },
                        "Test >5 MB"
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
                                                    let next: Vec<QueuedFileData> = files()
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

#[derive(Clone, PartialEq, Eq)]
pub struct SidebarItemData {
    pub id: String,
    pub label: String,
    pub route: String,
    pub icon: String,
    pub badge: Option<String>,
}

pub fn default_sidebar_items() -> Vec<SidebarItemData> {
    vec![
        SidebarItemData {
            id: "overview".into(),
            label: "Overview".into(),
            route: "/overview".into(),
            icon: "OV".into(),
            badge: Some("24".into()),
        },
        SidebarItemData {
            id: "tokens".into(),
            label: "Tokens".into(),
            route: "/tokens".into(),
            icon: "TK".into(),
            badge: Some("10".into()),
        },
        SidebarItemData {
            id: "shaders".into(),
            label: "Shaders".into(),
            route: "/shaders".into(),
            icon: "WG".into(),
            badge: None,
        },
        SidebarItemData {
            id: "releases".into(),
            label: "Releases".into(),
            route: "/releases".into(),
            icon: "RL".into(),
            badge: Some("v0.4".into()),
        },
    ]
}

#[component]
pub fn CollapsibleSidebar(
    #[props(default = "dx-sidebar".to_string())] id_prefix: String,
    #[props(default = "Anvil Studio".to_string())] brand: String,
    #[props(default = false)] initial_collapsed: bool,
    #[props(default = default_sidebar_items())] items: Vec<SidebarItemData>,
    onnavigate: Option<EventHandler<String>>,
) -> Element {
    let mut collapsed = use_signal(move || initial_collapsed);
    let initial_active = items.first().map(|i| i.id.clone()).unwrap_or_default();
    let mut active_id = use_signal(move || initial_active);

    let is_collapsed = collapsed();
    let cls = if is_collapsed {
        "av-sidebar av-sidebar--collapsed"
    } else {
        "av-sidebar"
    };
    let active_route = items
        .iter()
        .find(|i| i.id == active_id())
        .map(|i| i.route.clone())
        .unwrap_or_else(|| "/".to_string());

    rsx! {
        aside { id: "{id_prefix}", class: "{cls}", "aria-label": "{brand} navigation",
            div { class: "av-sidebar__header",
                span { class: "av-sidebar__brand", "{brand}" }
                button {
                    r#type: "button",
                    class: "av-btn av-btn--ghost av-btn--sm av-sidebar__toggle",
                    "aria-expanded": "{!is_collapsed}",
                    "aria-controls": "{id_prefix}-nav",
                    "aria-label": if is_collapsed { "Expand sidebar" } else { "Collapse sidebar" },
                    onclick: move |_| collapsed.set(!is_collapsed),
                    if is_collapsed { "»" } else { "«" }
                }
            }
            nav { id: "{id_prefix}-nav", class: "av-sidebar__nav",
                for item in items {
                    {
                        let item_id = item.id.clone();
                        let item_route = item.route.clone();
                        let is_active = active_id() == item_id;
                        let item_cls = if is_active {
                            "av-sidebar__item av-sidebar__item--active"
                        } else {
                            "av-sidebar__item"
                        };
                        rsx! {
                            button {
                                key: "{item_id}",
                                r#type: "button",
                                class: "{item_cls}",
                                title: "{item.label}",
                                "aria-current": if is_active { "page" },
                                onclick: move |_| {
                                    active_id.set(item_id.clone());
                                    if let Some(cb) = &onnavigate {
                                        cb.call(item_route.clone());
                                    }
                                },
                                span { class: "av-sidebar__icon", "aria-hidden": "true", "{item.icon}" }
                                span { class: "av-sidebar__label", "{item.label}" }
                                if let Some(b) = item.badge {
                                    span { class: "av-badge av-badge--neutral av-sidebar__badge", "{b}" }
                                }
                            }
                        }
                    }
                }
            }
            div { class: "av-sidebar__footer",
                span { class: "av-hint", "Route:" }
                strong { class: "av-sidebar__active-label av-tabular", "{active_route}" }
            }
        }
    }
}
