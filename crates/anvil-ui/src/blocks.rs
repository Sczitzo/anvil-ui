//! Twelve showcase layout blocks built from `anvil-ui` primitives.

use super::escape::escape_html;
use super::primitives::{
    Badge, BadgeVariant, Button, ButtonSize, ButtonVariant, Card, Input, Select, SelectOption,
    TabItem, Tabs,
};

#[derive(Debug, Clone)]
pub struct MarketingHero {
    pub badge_text: String,
    pub headline: String,
    pub lead: String,
    pub primary_cta: String,
    pub secondary_cta: String,
    pub snippet_tabs: Vec<TabItem>,
}

impl MarketingHero {
    pub fn render(&self) -> String {
        let badge = Badge::new(&self.badge_text).render();
        let primary = Button::new(&self.primary_cta)
            .variant(ButtonVariant::Primary)
            .size(ButtonSize::Lg)
            .render();
        let secondary = Button::new(&self.secondary_cta)
            .variant(ButtonVariant::Outline)
            .size(ButtonSize::Lg)
            .render();
        let tabs_html = Tabs::new("Install snippets", self.snippet_tabs.clone()).render();
        let card = Card::new("Install or Copy via CLI", tabs_html)
            .description("Zero-dependency Rust core + copy-and-own Dioxus blocks.")
            .elevated(true)
            .render();

        format!(
            "<section class=\"av-hero\"><div class=\"av-hero__copy\">{badge}<h1 class=\"av-hero__title\">{}</h1><p class=\"av-hero__lead\">{}</p><div class=\"av-hero__actions\">{primary}{secondary}</div></div>{card}</section>",
            escape_html(&self.headline),
            escape_html(&self.lead),
        )
    }
}

#[derive(Debug, Clone)]
pub struct PipelineRow {
    pub artifact: String,
    pub target: String,
    pub status: String,
    pub variant: BadgeVariant,
    pub updated: String,
}

#[derive(Debug, Clone)]
pub struct SaasDashboardShell {
    pub id_prefix: String,
    pub brand: String,
    pub title: String,
    pub nav_items: Vec<String>,
    pub kpis: Vec<(String, String)>,
    pub rows: Vec<PipelineRow>,
}

impl SaasDashboardShell {
    pub fn render(&self) -> String {
        let prefix = if self.id_prefix.is_empty() {
            "dash"
        } else {
            &self.id_prefix
        };
        let mut nav_html = String::new();
        for (i, item) in self.nav_items.iter().enumerate() {
            let current = if i == 0 { " aria-current=\"page\"" } else { "" };
            nav_html.push_str(&format!(
                "<button type=\"button\" class=\"av-nav-item\"{current}>{}</button>",
                escape_html(item)
            ));
        }

        let mut kpi_html = String::new();
        for (label, value) in &self.kpis {
            kpi_html.push_str(&format!(
                "<div class=\"av-kpi-cell\"><div class=\"av-kpi-cell__label\">{}</div><div class=\"av-kpi-cell__value av-tabular\">{}</div></div>",
                escape_html(label),
                escape_html(value),
            ));
        }

        let search = Input::new(format!("{prefix}-search"), "Filter builds")
            .input_type("search")
            .placeholder("Filter service or status...")
            .render();
        let filter_select = Select::new(
            format!("{prefix}-status"),
            "Status",
            vec![
                SelectOption {
                    value: "all".into(),
                    label: "All".into(),
                },
                SelectOption {
                    value: "passing".into(),
                    label: "Passing".into(),
                },
            ],
        )
        .render();
        let trigger_btn = Button::new("Trigger Check")
            .variant(ButtonVariant::Primary)
            .render();

        let rows_html = if self.rows.is_empty() {
            "<div class=\"av-empty-state\">No matching artifacts.</div>".to_string()
        } else {
            let mut body = String::new();
            for row in &self.rows {
                let badge = Badge::new(&row.status).variant(row.variant).render();
                body.push_str(&format!(
                    "<tr><td>{}</td><td>{}</td><td>{badge}</td><td class=\"av-tabular\">{}</td></tr>",
                    escape_html(&row.artifact),
                    escape_html(&row.target),
                    escape_html(&row.updated),
                ));
            }
            format!(
                "<div class=\"av-table-wrap\"><table class=\"av-table\"><thead><tr><th>Artifact</th><th>Target</th><th>Status</th><th>Updated</th></tr></thead><tbody>{body}</tbody></table></div>"
            )
        };

        format!(
            "<section class=\"av-shell\"><aside class=\"av-shell__sidebar\"><div class=\"av-shell__brand\">{}</div><nav class=\"av-shell__nav\">{nav_html}</nav></aside><div class=\"av-shell__main\"><div class=\"av-shell__topbar\"><h2>{}</h2><div class=\"av-row\">{search}{filter_select}{trigger_btn}</div></div><div class=\"av-kpi-strip\">{kpi_html}</div>{rows_html}</div></section>",
            escape_html(&self.brand),
            escape_html(&self.title),
        )
    }
}

#[derive(Debug, Clone)]
pub struct AiChatWorkspace {
    pub id_prefix: String,
    pub assistant_name: String,
    pub threads: Vec<String>,
    pub user_prompt: String,
    pub reasoning_summary: String,
    pub code_snippet: String,
}

impl AiChatWorkspace {
    pub fn render(&self) -> String {
        let prefix = if self.id_prefix.is_empty() {
            "ai"
        } else {
            &self.id_prefix
        };
        let mut threads_html = String::new();
        for (i, t) in self.threads.iter().enumerate() {
            let current = if i == 0 { " aria-current=\"page\"" } else { "" };
            threads_html.push_str(&format!(
                "<button type=\"button\" class=\"av-nav-item\"{current}>{}</button>",
                escape_html(t)
            ));
        }

        let copy_btn = Button::new("Copy")
            .variant(ButtonVariant::Ghost)
            .size(ButtonSize::Sm)
            .render();
        let prompt_input = Input::new(format!("{prefix}-prompt"), "Ask Anvil Agent")
            .placeholder("Ask about tokens or components...")
            .render();
        let send_btn = Button::new("Send")
            .variant(ButtonVariant::Primary)
            .button_type("submit")
            .render();

        format!(
            "<section class=\"av-ai-chat\"><aside class=\"av-ai-chat__threads\">{threads_html}</aside><div class=\"av-ai-chat__main\"><div class=\"av-ai-chat__header\"><strong>{}</strong><span class=\"av-badge av-badge--neutral\">registry.json connected</span></div><div class=\"av-ai-chat__messages\"><div class=\"av-msg av-msg--user\">{}</div><div class=\"av-msg av-msg--assistant\"><details class=\"av-reasoning\"><summary class=\"av-reasoning__summary\">Reasoning</summary><div class=\"av-reasoning__body\">{}</div></details><div class=\"av-code-block\"><div class=\"av-code-block__bar\"><span>rust</span>{copy_btn}</div><pre><code>{}</code></pre></div></div></div><form class=\"av-ai-chat__composer\">{prompt_input}{send_btn}</form></div></section>",
            escape_html(&self.assistant_name),
            escape_html(&self.user_prompt),
            escape_html(&self.reasoning_summary),
            escape_html(&self.code_snippet),
        )
    }
}

#[derive(Debug, Clone)]
pub struct PricingTier {
    pub name: String,
    pub price_label: String,
    pub period_label: String,
    pub summary: String,
    pub features: Vec<String>,
    pub cta_label: String,
    pub featured: bool,
}

#[derive(Debug, Clone)]
pub struct PricingGrid {
    pub billing_label: String,
    pub tiers: Vec<PricingTier>,
}

impl PricingGrid {
    pub fn render(&self) -> String {
        let mut cards = String::new();
        for tier in &self.tiers {
            let feat_cls = if tier.featured {
                " av-pricing-card--featured"
            } else {
                ""
            };
            let badge_html = if tier.featured {
                Badge::new("Recommended")
                    .variant(BadgeVariant::Primary)
                    .render()
            } else {
                String::new()
            };
            let mut list_html = String::new();
            for item in &tier.features {
                list_html.push_str(&format!("<li>{}</li>", escape_html(item)));
            }
            let btn_variant = if tier.featured {
                ButtonVariant::Primary
            } else {
                ButtonVariant::Outline
            };
            let cta = Button::new(&tier.cta_label).variant(btn_variant).render();
            cards.push_str(&format!(
                "<article class=\"av-card av-pricing-card{feat_cls}\"><div class=\"av-card__header\"><div class=\"av-row\" style=\"justify-content: space-between;\"><h3 class=\"av-card__title\">{}</h3>{badge_html}</div><p class=\"av-card__description\">{}</p></div><div class=\"av-card__body\"><div class=\"av-pricing-price av-tabular\"><span>{}</span><span class=\"av-hint\">{}</span></div><ul class=\"av-pricing-list\">{list_html}</ul></div><div class=\"av-card__footer\">{cta}</div></article>",
                escape_html(&tier.name),
                escape_html(&tier.summary),
                escape_html(&tier.price_label),
                escape_html(&tier.period_label),
            ));
        }

        format!(
            "<section class=\"av-pricing\" aria-label=\"{}\"><div class=\"av-pricing-grid\">{cards}</div></section>",
            escape_html(&self.billing_label),
        )
    }
}

#[derive(Debug, Clone)]
pub struct CommandItem {
    pub id: String,
    pub label: String,
    pub group: String,
    pub shortcut: String,
}

#[derive(Debug, Clone)]
pub struct CommandPalette {
    pub id: String,
    pub placeholder: String,
    pub items: Vec<CommandItem>,
    pub open: bool,
}

impl CommandPalette {
    pub fn render(&self) -> String {
        let id = escape_html(&self.id);
        let query_id = format!("{id}-query");
        let list_id = format!("{id}-list");
        let hidden = if self.open { "" } else { " hidden" };
        let active_desc = if self.open && !self.items.is_empty() {
            format!(" aria-activedescendant=\"{id}-opt-0\"")
        } else {
            String::new()
        };

        let list_html = if self.items.is_empty() {
            "<div class=\"av-empty-state\">No matching commands.</div>".to_string()
        } else {
            let mut opts = String::new();
            for (i, item) in self.items.iter().enumerate() {
                let selected = i == 0;
                let badge = Badge::new(&item.shortcut).render();
                opts.push_str(&format!(
                    "<li id=\"{id}-opt-{i}\" class=\"av-cmdk__item\" role=\"option\" aria-selected=\"{selected}\" data-cmd-id=\"{}\"><span>{} <span class=\"av-hint\">({})</span></span>{badge}</li>",
                    escape_html(&item.id),
                    escape_html(&item.label),
                    escape_html(&item.group),
                ));
            }
            format!(
                "<ul id=\"{list_id}\" class=\"av-cmdk__list\" role=\"listbox\" aria-label=\"Available commands\">{opts}</ul>"
            )
        };

        let search_input = format!(
            "<div class=\"av-field\"><label class=\"av-sr-only\" for=\"{query_id}\">Search commands</label><input id=\"{query_id}\" class=\"av-input\" type=\"search\" role=\"combobox\" aria-autocomplete=\"list\" aria-expanded=\"{}\" aria-controls=\"{list_id}\"{active_desc} placeholder=\"{}\" /></div>",
            self.open,
            escape_html(&self.placeholder),
        );

        format!(
            "<div id=\"{id}-backdrop\" class=\"av-dialog-backdrop\"{hidden}><div id=\"{id}\" class=\"av-dialog av-cmdk\" role=\"dialog\" aria-modal=\"true\" aria-label=\"Command palette\">{search_input}{list_html}</div></div>"
        )
    }
}

#[derive(Debug, Clone)]
pub struct AuthFlow {
    pub id_prefix: String,
    pub title: String,
    pub subtitle: String,
    pub email_value: String,
    pub email_error: Option<String>,
    pub password_error: Option<String>,
}

impl AuthFlow {
    pub fn render(&self) -> String {
        let prefix = if self.id_prefix.is_empty() {
            "auth"
        } else {
            &self.id_prefix
        };
        let mut email_input = Input::new(format!("{prefix}-email"), "Work email")
            .input_type("email")
            .placeholder("builder@anvil-ui.dev")
            .value(&self.email_value);
        if let Some(err) = &self.email_error {
            email_input = email_input.error(err);
        }

        let pw_id = escape_html(&format!("{prefix}-password"));
        let pw_err_html = self
            .password_error
            .as_ref()
            .map(|e| format!("<span id=\"{pw_id}-msg\" class=\"av-error-text\">{}</span>", escape_html(e)))
            .unwrap_or_default();
        let pw_invalid = self.password_error.is_some();
        let pw_desc = if pw_invalid {
            format!(" aria-describedby=\"{pw_id}-msg\"")
        } else {
            String::new()
        };
        let password_row = format!(
            "<div class=\"av-field\"><label class=\"av-label\" for=\"{pw_id}\">Password</label><div class=\"av-password-row\"><input id=\"{pw_id}\" class=\"av-input\" type=\"password\" placeholder=\"Minimum 8 characters\" aria-invalid=\"{pw_invalid}\"{pw_desc} /><button type=\"button\" class=\"av-btn av-btn--outline av-btn--md\">Show password</button></div>{pw_err_html}</div>"
        );
        let submit = Button::new("Sign in")
            .variant(ButtonVariant::Primary)
            .button_type("submit")
            .render();

        let password_form = format!(
            "<form class=\"av-auth-form\">{}{password_row}{submit}</form>",
            email_input.render()
        );
        let magic_form = format!(
            "<form class=\"av-auth-form\">{}{}</form>",
            Input::new(format!("{prefix}-magic-email"), "Work email")
                .input_type("email")
                .placeholder("builder@anvil-ui.dev")
                .render(),
            Button::new("Send magic link")
                .variant(ButtonVariant::Outline)
                .button_type("submit")
                .render(),
        );

        let tabs = Tabs::new(
            "Sign in method",
            vec![
                TabItem {
                    id: format!("{prefix}-pw"),
                    label: "Password".into(),
                    panel_html: password_form,
                },
                TabItem {
                    id: format!("{prefix}-magic"),
                    label: "Magic Link".into(),
                    panel_html: magic_form,
                },
            ],
        )
        .render();

        Card::new(&self.title, tabs)
            .description(&self.subtitle)
            .render()
    }
}

#[derive(Debug, Clone)]
pub struct BentoTile {
    pub title: String,
    pub badge: String,
    /// Must contain trusted/escaped HTML (not escaped by `BentoFeatureGrid::render`).
    pub body_html: String,
    pub wide: bool,
}

#[derive(Debug, Clone)]
pub struct BentoFeatureGrid {
    pub tiles: Vec<BentoTile>,
}

impl BentoFeatureGrid {
    pub fn render(&self) -> String {
        let mut html = String::new();
        for tile in &self.tiles {
            let span_cls = if tile.wide {
                " av-bento__tile--wide"
            } else {
                ""
            };
            let badge = Badge::new(&tile.badge).render();
            html.push_str(&format!(
                "<article class=\"av-card av-bento__tile{span_cls}\"><div class=\"av-card__header\"><div class=\"av-row\" style=\"justify-content: space-between;\"><h3 class=\"av-card__title\">{}</h3>{badge}</div></div><div class=\"av-card__body\">{}</div></article>",
                escape_html(&tile.title),
                tile.body_html,
            ));
        }
        format!("<section class=\"av-bento\">{html}</section>")
    }
}

/// Sort direction for `DataTable` column headers (`aria-sort`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum SortDirection {
    #[default]
    None,
    Ascending,
    Descending,
}

impl SortDirection {
    pub fn aria_sort(self) -> &'static str {
        match self {
            SortDirection::None => "none",
            SortDirection::Ascending => "ascending",
            SortDirection::Descending => "descending",
        }
    }

    pub fn indicator(self) -> &'static str {
        match self {
            SortDirection::None => "↕",
            SortDirection::Ascending => "↑",
            SortDirection::Descending => "↓",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DataTableColumn {
    pub key: String,
    pub label: String,
    pub sortable: bool,
    pub numeric: bool,
}

impl DataTableColumn {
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

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct DataTableRow {
    pub id: String,
    pub cells: Vec<String>,
}

impl DataTableRow {
    pub fn new(id: impl Into<String>, cells: Vec<String>) -> Self {
        Self {
            id: id.into(),
            cells,
        }
    }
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

/// Sortable, searchable, paginated SSR DataTable block.
#[derive(Debug, Clone)]
pub struct DataTable {
    pub id_prefix: String,
    pub caption: String,
    pub columns: Vec<DataTableColumn>,
    pub rows: Vec<DataTableRow>,
    pub sort_column: Option<String>,
    pub sort_direction: SortDirection,
    pub search_query: String,
    pub page: usize,
    pub page_size: usize,
}

impl DataTable {
    pub fn new(
        id_prefix: impl Into<String>,
        caption: impl Into<String>,
        columns: Vec<DataTableColumn>,
        rows: Vec<DataTableRow>,
    ) -> Self {
        Self {
            id_prefix: id_prefix.into(),
            caption: caption.into(),
            columns,
            rows,
            sort_column: None,
            sort_direction: SortDirection::None,
            search_query: String::new(),
            page: 0,
            page_size: 5,
        }
    }

    pub fn filtered_sorted_rows(&self) -> Vec<&DataTableRow> {
        let q = self.search_query.trim().to_ascii_lowercase();
        let mut matched: Vec<&DataTableRow> = self
            .rows
            .iter()
            .filter(|row| {
                q.is_empty()
                    || row
                        .cells
                        .iter()
                        .any(|cell| cell.to_ascii_lowercase().contains(&q))
            })
            .collect();

        if self.sort_direction != SortDirection::None {
            if let Some(sort_key) = &self.sort_column {
                if let Some((col_idx, col)) = self
                    .columns
                    .iter()
                    .enumerate()
                    .find(|(_, c)| c.sortable && c.key == *sort_key)
                {
                    matched.sort_by(|ra, rb| {
                        let ca = ra.cells.get(col_idx).map(String::as_str).unwrap_or("");
                        let cb = rb.cells.get(col_idx).map(String::as_str).unwrap_or("");
                        let ord = compare_table_cells(ca, cb, col.numeric);
                        match self.sort_direction {
                            SortDirection::Descending => ord.reverse(),
                            _ => ord,
                        }
                    });
                }
            }
        }
        matched
    }

    pub fn render(&self) -> String {
        let prefix = if self.id_prefix.is_empty() {
            "table".to_string()
        } else {
            escape_html(&self.id_prefix)
        };
        let caption_esc = escape_html(&self.caption);
        let query_esc = escape_html(&self.search_query);
        let page_size = self.page_size.max(1);

        let filtered = self.filtered_sorted_rows();
        let total_matches = filtered.len();
        let total_pages = if total_matches == 0 {
            1
        } else {
            total_matches.div_ceil(page_size)
        };
        let current_page = self.page.min(total_pages - 1);
        let start = current_page * page_size;
        let page_rows = &filtered[start..(start + page_size).min(total_matches)];

        let mut head_html = String::new();
        for col in &self.columns {
            let key_esc = escape_html(&col.key);
            let label_esc = escape_html(&col.label);
            let th_cls = if col.numeric {
                " class=\"av-table__th--numeric\""
            } else {
                ""
            };
            if col.sortable {
                let is_active = self.sort_column.as_deref() == Some(col.key.as_str());
                let dir = if is_active {
                    self.sort_direction
                } else {
                    SortDirection::None
                };
                head_html.push_str(&format!(
                    "<th scope=\"col\"{th_cls} aria-sort=\"{}\"><button type=\"button\" class=\"av-table__sort\" data-sort-key=\"{key_esc}\"><span>{label_esc}</span><span class=\"av-table__sort-icon\" aria-hidden=\"true\">{}</span></button></th>",
                    dir.aria_sort(),
                    dir.indicator(),
                ));
            } else {
                head_html.push_str(&format!(
                    "<th scope=\"col\"{th_cls} aria-sort=\"none\">{label_esc}</th>"
                ));
            }
        }

        let colspan = self.columns.len().max(1);
        let body_html = if page_rows.is_empty() {
            format!(
                "<tr class=\"av-table__empty-row\"><td colspan=\"{colspan}\" class=\"av-empty-state\">No matching rows.</td></tr>"
            )
        } else {
            let mut out = String::new();
            for row in page_rows {
                let row_id = escape_html(&row.id);
                let mut cells_html = String::new();
                for (idx, col) in self.columns.iter().enumerate() {
                    let val = row.cells.get(idx).map(String::as_str).unwrap_or("");
                    let cls = if col.numeric {
                        " class=\"av-tabular av-table__td--numeric\""
                    } else {
                        ""
                    };
                    cells_html.push_str(&format!("<td{cls}>{}</td>", escape_html(val)));
                }
                out.push_str(&format!("<tr data-row-id=\"{row_id}\">{cells_html}</tr>"));
            }
            out
        };

        let prev_disabled = if current_page == 0 { " disabled" } else { "" };
        let next_disabled = if current_page + 1 >= total_pages {
            " disabled"
        } else {
            ""
        };
        let page_display = current_page + 1;

        format!(
            "<section id=\"{prefix}\" class=\"av-table-card\"><div class=\"av-table-toolbar\"><div class=\"av-field av-table-search\"><label class=\"av-sr-only\" for=\"{prefix}-search\">Search {caption_esc}</label><input id=\"{prefix}-search\" class=\"av-input\" type=\"search\" value=\"{query_esc}\" placeholder=\"Search rows...\" /></div><div class=\"av-table-meta av-tabular\"><span class=\"av-hint\">{total_matches} results · {page_size} / page</span></div></div><div class=\"av-table-wrap\"><table class=\"av-table\"><caption class=\"av-sr-only\">{caption_esc}</caption><thead><tr>{head_html}</tr></thead><tbody>{body_html}</tbody></table></div><div class=\"av-table-pagination\"><span class=\"av-hint av-tabular\">Page {page_display} of {total_pages}</span><div class=\"av-table-pagination__actions\"><button type=\"button\" class=\"av-btn av-btn--outline av-btn--sm\"{prev_disabled}>Previous</button><button type=\"button\" class=\"av-btn av-btn--outline av-btn--sm\"{next_disabled}>Next</button></div></div></section>"
        )
    }
}

/// One step inside a [`MultiStepForm`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FormStep {
    pub id: String,
    pub title: String,
    pub description: String,
    pub field_label: String,
    pub field_value: String,
    pub field_placeholder: String,
    pub required: bool,
}

impl FormStep {
    pub fn new(
        id: impl Into<String>,
        title: impl Into<String>,
        field_label: impl Into<String>,
    ) -> Self {
        Self {
            id: id.into(),
            title: title.into(),
            description: String::new(),
            field_label: field_label.into(),
            field_value: String::new(),
            field_placeholder: String::new(),
            required: true,
        }
    }

    pub fn description(mut self, description: impl Into<String>) -> Self {
        self.description = description.into();
        self
    }

    pub fn value(mut self, value: impl Into<String>) -> Self {
        self.field_value = value.into();
        self
    }

    pub fn placeholder(mut self, placeholder: impl Into<String>) -> Self {
        self.field_placeholder = placeholder.into();
        self
    }

    pub fn required(mut self, required: bool) -> Self {
        self.required = required;
        self
    }
}

/// Accessible multi-step form wizard with progress bar, step indicators, and validation summary.
#[derive(Debug, Clone)]
pub struct MultiStepForm {
    pub id_prefix: String,
    pub title: String,
    pub steps: Vec<FormStep>,
    pub active_step: usize,
    pub validation_summary: Option<String>,
    pub completed: bool,
}

impl MultiStepForm {
    pub fn new(
        id_prefix: impl Into<String>,
        title: impl Into<String>,
        steps: Vec<FormStep>,
    ) -> Self {
        Self {
            id_prefix: id_prefix.into(),
            title: title.into(),
            steps,
            active_step: 0,
            validation_summary: None,
            completed: false,
        }
    }

    pub fn render(&self) -> String {
        let raw_prefix = if self.id_prefix.is_empty() {
            "stepper"
        } else {
            &self.id_prefix
        };
        let prefix = escape_html(raw_prefix);
        let title_esc = escape_html(&self.title);
        if self.steps.is_empty() {
            return format!(
                "<section id=\"{prefix}\" class=\"av-card av-stepper\" aria-label=\"{title_esc}\"><div class=\"av-stepper__header\"><div><h3 class=\"av-card__title\">{title_esc}</h3><span class=\"av-hint av-tabular\">0 steps configured</span></div><span class=\"av-badge av-badge--neutral av-tabular\">0%</span></div><div class=\"av-stepper__progress\" role=\"progressbar\" aria-label=\"Form progress\" aria-valuenow=\"0\" aria-valuemin=\"0\" aria-valuemax=\"100\"><div class=\"av-stepper__progress-fill\" style=\"transform: scaleX(0)\"></div></div><ol class=\"av-stepper__steps\"></ol><div class=\"av-stepper__panel\"><div class=\"av-empty-state\">No steps configured.</div></div></section>"
            );
        }

        let total = self.steps.len();
        let active = self.active_step.min(total - 1);
        let pct = if self.completed {
            100
        } else {
            ((active + 1) * 100) / total
        };
        let progress_scale = (pct as f64) / 100.0;
        let status_label = if self.completed {
            "Completed".to_string()
        } else {
            format!("Step {} of {total}", active + 1)
        };

        let mut steps_html = String::new();
        for (i, step) in self.steps.iter().enumerate() {
            let is_done = self.completed || i < active;
            let is_active = !self.completed && i == active;
            let state_cls = if is_active {
                " av-stepper__step--active"
            } else if is_done {
                " av-stepper__step--done"
            } else {
                ""
            };
            let current = if is_active {
                " aria-current=\"step\""
            } else {
                ""
            };
            let marker = if is_done {
                "✓".to_string()
            } else {
                (i + 1).to_string()
            };
            steps_html.push_str(&format!(
                "<li class=\"av-stepper__step{state_cls}\"{current}><span class=\"av-stepper__marker\" aria-hidden=\"true\">{marker}</span><span class=\"av-stepper__step-title\">{}</span></li>",
                escape_html(&step.title),
            ));
        }

        let summary_html = if !self.completed {
            self.validation_summary
                .as_ref()
                .map(|err| {
                    format!(
                        "<div class=\"av-stepper__error\" role=\"alert\"><span class=\"av-badge av-badge--danger\">Error</span><span>{}</span></div>",
                        escape_html(err)
                    )
                })
                .unwrap_or_default()
        } else {
            String::new()
        };

        let panel_html = if self.completed {
            let reset_btn = Button::new("Start Over")
                .variant(ButtonVariant::Outline)
                .render();
            format!(
                "<div class=\"av-stepper__panel\"><p class=\"av-stepper__panel-title\">All {total} steps verified</p><p class=\"av-hint\">Configuration is ready for export.</p><div class=\"av-stepper__actions\">{reset_btn}</div></div>"
            )
        } else if let Some(step) = self.steps.get(active) {
            let mut input = Input::new(format!("{raw_prefix}-{}", step.id), &step.field_label)
                .placeholder(&step.field_placeholder)
                .value(&step.field_value);
            if let Some(err) = &self.validation_summary {
                input = input.error(err);
            } else if !step.description.is_empty() {
                input = input.hint(&step.description);
            }
            let back_btn = Button::new("Back")
                .variant(ButtonVariant::Outline)
                .disabled(active == 0)
                .render();
            let next_label = if active + 1 >= total {
                "Complete"
            } else {
                "Next"
            };
            let next_btn = Button::new(next_label)
                .variant(ButtonVariant::Primary)
                .render();
            format!(
                "<div class=\"av-stepper__panel\"><p class=\"av-stepper__panel-title\">{}</p>{}<div class=\"av-stepper__actions\">{back_btn}{next_btn}</div></div>",
                escape_html(&step.title),
                input.render(),
            )
        } else {
            "<div class=\"av-stepper__panel\"><div class=\"av-empty-state\">No steps configured.</div></div>".to_string()
        };

        format!(
            "<section id=\"{prefix}\" class=\"av-card av-stepper\" aria-label=\"{title_esc}\"><div class=\"av-stepper__header\"><div><h3 class=\"av-card__title\">{title_esc}</h3><span class=\"av-hint av-tabular\">{status_label}</span></div><span class=\"av-badge av-badge--neutral av-tabular\">{pct}%</span></div><div class=\"av-stepper__progress\" role=\"progressbar\" aria-label=\"Form progress\" aria-valuenow=\"{pct}\" aria-valuemin=\"0\" aria-valuemax=\"100\"><div class=\"av-stepper__progress-fill\" style=\"transform: scaleX({progress_scale:.4})\"></div></div><ol class=\"av-stepper__steps\">{steps_html}</ol>{summary_html}{panel_html}</section>"
        )
    }
}

fn clamp_year(year: i32) -> i32 {
    year.clamp(1, 9999)
}

fn is_leap_year(year: i32) -> bool {
    let year = clamp_year(year);
    (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0)
}

fn days_in_month(year: i32, month: u8) -> u8 {
    let year = clamp_year(year);
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if is_leap_year(year) {
                29
            } else {
                28
            }
        }
        _ => 30,
    }
}

fn weekday_sunday0(year: i32, month: u8, day: u8) -> u8 {
    const T: [i32; 12] = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
    let mut y = clamp_year(year);
    let m_clamped = month.clamp(1, 12);
    let d_clamped = day.clamp(1, days_in_month(y, m_clamped));
    if m_clamped < 3 {
        y -= 1;
    }
    let m = (m_clamped - 1) as usize;
    (y + y / 4 - y / 100 + y / 400 + T[m] + d_clamped as i32).rem_euclid(7) as u8
}

fn month_name(month: u8) -> &'static str {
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

/// Accessible calendar DatePicker SSR block.
#[derive(Debug, Clone)]
pub struct DatePicker {
    pub id_prefix: String,
    pub label: String,
    pub year: i32,
    pub month: u8,
    pub selected_date: Option<String>,
    pub disabled_dates: Vec<String>,
    pub min_date: Option<String>,
    pub max_date: Option<String>,
}

impl DatePicker {
    pub fn new(id_prefix: impl Into<String>, label: impl Into<String>, year: i32, month: u8) -> Self {
        Self {
            id_prefix: id_prefix.into(),
            label: label.into(),
            year: clamp_year(year),
            month: month.clamp(1, 12),
            selected_date: None,
            disabled_dates: Vec::new(),
            min_date: None,
            max_date: None,
        }
    }

    fn is_disabled(&self, iso: &str) -> bool {
        if self.disabled_dates.iter().any(|d| d == iso) {
            return true;
        }
        if let Some(min) = &self.min_date {
            if iso < min.as_str() {
                return true;
            }
        }
        if let Some(max) = &self.max_date {
            if iso > max.as_str() {
                return true;
            }
        }
        false
    }

    pub fn render(&self) -> String {
        let prefix = if self.id_prefix.is_empty() {
            "datepicker".to_string()
        } else {
            escape_html(&self.id_prefix)
        };
        let label_esc = escape_html(&self.label);
        let year = clamp_year(self.year);
        let month = self.month.clamp(1, 12);
        let m_name = month_name(month);
        let total_days = days_in_month(year, month);
        let leading_blanks = weekday_sunday0(year, month, 1);

        let mut cells: Vec<String> = Vec::new();
        let empty_cell = "<div class=\"av-datepicker__cell av-datepicker__cell--empty\" role=\"gridcell\" aria-disabled=\"true\"><span class=\"av-datepicker__day av-datepicker__day--empty\" aria-hidden=\"true\"></span></div>";
        for _ in 0..leading_blanks {
            cells.push(empty_cell.to_string());
        }
        for day in 1..=total_days {
            let iso = format!("{:04}-{:02}-{:02}", year, month, day);
            let is_selected = self.selected_date.as_deref() == Some(iso.as_str());
            let disabled = self.is_disabled(&iso);
            let disabled_attr = if disabled { " disabled" } else { "" };
            let aria_disabled = if disabled {
                " aria-disabled=\"true\""
            } else {
                ""
            };
            cells.push(format!(
                "<div class=\"av-datepicker__cell\" role=\"gridcell\" aria-selected=\"{is_selected}\"{aria_disabled}><button type=\"button\" class=\"av-datepicker__day av-tabular\" data-date=\"{iso}\" aria-label=\"{m_name} {day}, {year}\"{disabled_attr}>{day}</button></div>"
            ));
        }
        while cells.len() % 7 != 0 {
            cells.push(empty_cell.to_string());
        }

        let mut grid_html = String::new();
        for week in cells.chunks(7) {
            grid_html.push_str("<div class=\"av-datepicker__row\" role=\"row\">");
            for cell in week {
                grid_html.push_str(cell);
            }
            grid_html.push_str("</div>");
        }

        let weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
            .iter()
            .map(|d| format!("<span class=\"av-datepicker__weekday\" aria-hidden=\"true\">{d}</span>"))
            .collect::<String>();

        let selected_readout = self
            .selected_date
            .as_deref()
            .map(escape_html)
            .unwrap_or_else(|| "None".to_string());

        format!(
            "<section id=\"{prefix}\" class=\"av-card av-datepicker\" aria-label=\"{label_esc}\"><div class=\"av-datepicker__header\"><div><span class=\"av-label\">{label_esc}</span><div class=\"av-datepicker__title\">{m_name} {year}</div></div><div class=\"av-datepicker__nav\"><button type=\"button\" class=\"av-btn av-btn--outline av-btn--sm\" aria-label=\"Previous month\">Prev</button><button type=\"button\" class=\"av-btn av-btn--outline av-btn--sm\" aria-label=\"Next month\">Next</button></div></div><div class=\"av-datepicker__weekdays\">{weekdays}</div><div class=\"av-datepicker__grid\" role=\"grid\" aria-label=\"{m_name} {year}\">{grid_html}</div><div class=\"av-datepicker__footer\"><span class=\"av-hint\">Selected date</span><strong class=\"av-tabular\">{selected_readout}</strong></div></section>"
        )
    }
}

/// Queued file entry inside a [`FileDropzone`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct QueuedFile {
    pub name: String,
    pub size_label: String,
    pub status: String,
    pub valid: bool,
}

impl QueuedFile {
    pub fn new(name: impl Into<String>, size_label: impl Into<String>, valid: bool) -> Self {
        Self {
            name: name.into(),
            size_label: size_label.into(),
            status: if valid { "Ready".into() } else { "Rejected".into() },
            valid,
        }
    }
}

/// Accessible file dropzone with accepted formats/max-size hints and queued file rows.
#[derive(Debug, Clone)]
pub struct FileDropzone {
    pub id_prefix: String,
    pub label: String,
    pub accepted_formats: Vec<String>,
    pub max_size_mb: u32,
    pub files: Vec<QueuedFile>,
    pub error_message: Option<String>,
}

impl FileDropzone {
    pub fn new(id_prefix: impl Into<String>, label: impl Into<String>) -> Self {
        Self {
            id_prefix: id_prefix.into(),
            label: label.into(),
            accepted_formats: vec![".rs".into(), ".wgsl".into(), ".json".into()],
            max_size_mb: 5,
            files: Vec::new(),
            error_message: None,
        }
    }

    pub fn render(&self) -> String {
        let prefix = if self.id_prefix.is_empty() {
            "dropzone".to_string()
        } else {
            escape_html(&self.id_prefix)
        };
        let label_esc = escape_html(&self.label);
        let formats_display = if self.accepted_formats.is_empty() {
            "Any file".to_string()
        } else {
            self.accepted_formats
                .iter()
                .map(|f| escape_html(f))
                .collect::<Vec<_>>()
                .join(", ")
        };
        let accept_attr = self
            .accepted_formats
            .iter()
            .map(|f| escape_html(f))
            .collect::<Vec<_>>()
            .join(",");

        let err_html = self
            .error_message
            .as_ref()
            .map(|err| {
                format!(
                    "<div class=\"av-dropzone__error\" role=\"alert\"><span class=\"av-badge av-badge--danger\">Error</span><span>{}</span></div>",
                    escape_html(err)
                )
            })
            .unwrap_or_default();

        let list_html = if self.files.is_empty() {
            "<div class=\"av-empty-state\">No files queued yet.</div>".to_string()
        } else {
            let mut rows = String::new();
            for file in &self.files {
                let name_esc = escape_html(&file.name);
                let size_esc = escape_html(&file.size_label);
                let variant = if file.valid {
                    BadgeVariant::Success
                } else {
                    BadgeVariant::Danger
                };
                let badge = Badge::new(&file.status).variant(variant).render();
                rows.push_str(&format!(
                    "<li class=\"av-dropzone__item\"><div class=\"av-dropzone__file-meta\"><span class=\"av-dropzone__file-name\">{name_esc}</span><span class=\"av-hint av-tabular\">{size_esc}</span></div><div class=\"av-dropzone__file-actions\">{badge}<button type=\"button\" class=\"av-btn av-btn--ghost av-btn--sm\" aria-label=\"Remove {name_esc}\">Remove</button></div></li>"
                ));
            }
            format!("<ul class=\"av-dropzone__list\">{rows}</ul>")
        };

        format!(
            "<section id=\"{prefix}\" class=\"av-card av-dropzone-card\" aria-label=\"{label_esc}\"><div class=\"av-card__header\"><h3 class=\"av-card__title\">{label_esc}</h3><p class=\"av-card__description\">Accepted: {formats_display} · Max {} MB per file</p></div><div class=\"av-card__body\"><label class=\"av-dropzone__target\" for=\"{prefix}-input\"><input id=\"{prefix}-input\" class=\"av-sr-only\" type=\"file\" multiple accept=\"{accept_attr}\" /><span class=\"av-dropzone__prompt\">Drop files here or click to browse</span><span class=\"av-hint\">Formats: {formats_display} (up to {} MB)</span></label>{err_html}{list_html}</div></section>",
            self.max_size_mb,
            self.max_size_mb,
        )
    }
}

/// Navigation item inside a [`CollapsibleSidebar`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SidebarNavItem {
    pub id: String,
    pub label: String,
    pub icon_text: String,
    pub badge: Option<String>,
}

impl SidebarNavItem {
    pub fn new(
        id: impl Into<String>,
        label: impl Into<String>,
        icon_text: impl Into<String>,
    ) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            icon_text: icon_text.into(),
            badge: None,
        }
    }

    pub fn badge(mut self, badge: impl Into<String>) -> Self {
        self.badge = Some(badge.into());
        self
    }
}

/// Collapsible navigation sidebar block with compact/expanded mode and badge items.
#[derive(Debug, Clone)]
pub struct CollapsibleSidebar {
    pub id_prefix: String,
    pub brand: String,
    pub collapsed: bool,
    pub items: Vec<SidebarNavItem>,
    pub active_id: String,
}

impl CollapsibleSidebar {
    pub fn new(
        id_prefix: impl Into<String>,
        brand: impl Into<String>,
        items: Vec<SidebarNavItem>,
        active_id: impl Into<String>,
    ) -> Self {
        Self {
            id_prefix: id_prefix.into(),
            brand: brand.into(),
            collapsed: false,
            items,
            active_id: active_id.into(),
        }
    }

    pub fn render(&self) -> String {
        let prefix = if self.id_prefix.is_empty() {
            "sidebar".to_string()
        } else {
            escape_html(&self.id_prefix)
        };
        let brand_esc = escape_html(&self.brand);
        let collapsed_cls = if self.collapsed {
            " av-sidebar--collapsed"
        } else {
            ""
        };
        let expanded = !self.collapsed;
        let toggle_label = if self.collapsed {
            "Expand sidebar"
        } else {
            "Collapse sidebar"
        };
        let toggle_glyph = if self.collapsed { "»" } else { "«" };

        let mut nav_html = String::new();
        let mut active_label = String::from("None");
        for item in &self.items {
            let is_active = item.id == self.active_id;
            if is_active {
                active_label = escape_html(&item.label);
            }
            let active_cls = if is_active {
                " av-sidebar__item--active"
            } else {
                ""
            };
            let current = if is_active {
                " aria-current=\"page\""
            } else {
                ""
            };
            let id_esc = escape_html(&item.id);
            let label_esc = escape_html(&item.label);
            let icon_esc = escape_html(&item.icon_text);
            let badge_html = item
                .badge
                .as_ref()
                .map(|b| {
                    format!(
                        "<span class=\"av-badge av-badge--neutral av-sidebar__badge\">{}</span>",
                        escape_html(b)
                    )
                })
                .unwrap_or_default();
            nav_html.push_str(&format!(
                "<button type=\"button\" class=\"av-sidebar__item{active_cls}\" data-nav-id=\"{id_esc}\" title=\"{label_esc}\"{current}><span class=\"av-sidebar__icon\" aria-hidden=\"true\">{icon_esc}</span><span class=\"av-sidebar__label\">{label_esc}</span>{badge_html}</button>"
            ));
        }

        format!(
            "<aside id=\"{prefix}\" class=\"av-sidebar{collapsed_cls}\" aria-label=\"{brand_esc} navigation\"><div class=\"av-sidebar__header\"><span class=\"av-sidebar__brand\">{brand_esc}</span><button type=\"button\" class=\"av-btn av-btn--ghost av-btn--sm av-sidebar__toggle\" aria-expanded=\"{expanded}\" aria-controls=\"{prefix}-nav\" aria-label=\"{toggle_label}\">{toggle_glyph}</button></div><nav id=\"{prefix}-nav\" class=\"av-sidebar__nav\">{nav_html}</nav><div class=\"av-sidebar__footer\"><span class=\"av-hint\">Active:</span> <strong class=\"av-sidebar__active-label\">{active_label}</strong></div></aside>"
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn renders_all_wave1_and_wave2_blocks() {
        let hero = MarketingHero {
            badge_text: "MIT".into(),
            headline: "Build once".into(),
            lead: "Share everywhere".into(),
            primary_cta: "Start".into(),
            secondary_cta: "Docs".into(),
            snippet_tabs: vec![TabItem {
                id: "cli".into(),
                label: "CLI".into(),
                panel_html: "<pre><code>anvil list</code></pre>".into(),
            }],
        }
        .render();
        assert!(hero.contains("av-hero"));
        assert!(hero.contains("role=\"tablist\""));

        let empty_dash = SaasDashboardShell {
            id_prefix: "d1".into(),
            brand: "Ops".into(),
            title: "Builds".into(),
            nav_items: vec!["Deployments".into()],
            kpis: vec![("Targets".into(), "8".into())],
            rows: vec![],
        }
        .render();
        assert!(empty_dash.contains("av-empty-state"));
        assert!(empty_dash.contains("id=\"d1-search\""));

        let chat = AiChatWorkspace {
            id_prefix: "c1".into(),
            assistant_name: "Anvil".into(),
            threads: vec!["Thread 1".into()],
            user_prompt: "<hello>".into(),
            reasoning_summary: "Checked".into(),
            code_snippet: "fn main() {}".into(),
        }
        .render();
        assert!(chat.contains("&lt;hello&gt;"));
        assert!(chat.contains("id=\"c1-prompt\""));

        let pricing = PricingGrid {
            billing_label: "Monthly".into(),
            tiers: vec![PricingTier {
                name: "Pro".into(),
                price_label: "$19".into(),
                period_label: "/mo".into(),
                summary: "Team tier".into(),
                features: vec!["All blocks".into()],
                cta_label: "Choose Pro".into(),
                featured: true,
            }],
        }
        .render();
        assert!(pricing.contains("av-pricing-card--featured"));
        assert!(pricing.contains("Recommended"));

        let cmdk = CommandPalette {
            id: "cmdk&1".into(),
            placeholder: "Search...".into(),
            items: vec![CommandItem {
                id: "t".into(),
                label: "Theme".into(),
                group: "View".into(),
                shortcut: "T".into(),
            }],
            open: true,
        }
        .render();
        assert!(cmdk.contains("role=\"combobox\""));
        assert!(cmdk.contains("aria-activedescendant=\"cmdk&amp;1-opt-0\""));
        assert!(!cmdk.contains("&amp;amp;"));

        let auth = AuthFlow {
            id_prefix: "a1".into(),
            title: "Sign in".into(),
            subtitle: "Access workspace".into(),
            email_value: "bad".into(),
            email_error: Some("Enter a valid email".into()),
            password_error: Some("Too short".into()),
        }
        .render();
        assert!(auth.contains("id=\"a1-email\""));
        assert!(auth.contains("id=\"a1-password\""));
        assert!(auth.contains("Show password"));
        assert!(auth.contains("Magic Link"));

        let bento = BentoFeatureGrid {
            tiles: vec![BentoTile {
                title: "Upstream Bridge".into(),
                badge: "gpui-kit".into(),
                body_html: "<p>Drop-in JSON</p>".into(),
                wide: true,
            }],
        }
        .render();
        assert!(bento.contains("av-bento__tile--wide"));
    }

    fn sample_table(rows: Vec<DataTableRow>) -> DataTable {
        DataTable::new(
            "dt1",
            "Catalog Components",
            vec![
                DataTableColumn::new("name", "Component"),
                DataTableColumn::new("kind", "Kind"),
                DataTableColumn::new("latency", "Render (ms)").numeric(true),
            ],
            rows,
        )
    }

    #[test]
    fn data_table_sorts_filters_and_paginates() {
        let rows = vec![
            DataTableRow::new("r1", vec!["Button".into(), "primitive".into(), "1.2".into()]),
            DataTableRow::new("r2", vec!["Dialog".into(), "primitive".into(), "12.4".into()]),
            DataTableRow::new("r3", vec!["Aurora".into(), "shader".into(), "3.1".into()]),
            DataTableRow::new("r4", vec!["Tabs".into(), "primitive".into(), "2.0".into()]),
            DataTableRow::new("r5", vec!["Toast".into(), "primitive".into(), "4.5".into()]),
            DataTableRow::new("r6", vec!["Pricing".into(), "block".into(), "8.0".into()]),
        ];

        let mut table = sample_table(rows);
        table.sort_column = Some("latency".into());
        table.sort_direction = SortDirection::Descending;
        table.page_size = 5;
        table.page = 0;

        let page0 = table.render();
        assert!(page0.contains("aria-sort=\"descending\""));
        assert!(page0.contains("Page 1 of 2"));
        assert!(page0.contains("6 results"));
        // 12.4ms Dialog should appear on page 1 before 1.2ms Button
        let dialog_pos = page0.find("Dialog").unwrap();
        let pricing_pos = page0.find("Pricing").unwrap();
        assert!(dialog_pos < pricing_pos);
        assert!(!page0.contains("Button"));

        table.page = 1;
        let page1 = table.render();
        assert!(page1.contains("Page 2 of 2"));
        assert!(page1.contains("Button"));
        assert!(!page1.contains("Dialog"));

        // Search filter narrows results and updates page count
        table.search_query = "shader".into();
        table.page = 0;
        let filtered = table.render();
        assert!(filtered.contains("1 results"));
        assert!(filtered.contains("Aurora"));
        assert!(filtered.contains("Page 1 of 1"));
    }

    #[test]
    fn data_table_renders_empty_state_and_escapes_xss() {
        let mut table = sample_table(vec![DataTableRow::new(
            "x\"1",
            vec!["<script>alert(1)</script>".into(), "block".into(), "5".into()],
        )]);
        table.search_query = "nomatch-zzz".into();
        let empty = table.render();
        assert!(empty.contains("av-table__empty-row"));
        assert!(empty.contains("No matching rows."));
        assert!(empty.contains("0 results"));

        table.search_query.clear();
        let xss = table.render();
        assert!(!xss.contains("<script>"));
        assert!(xss.contains("&lt;script&gt;alert(1)&lt;/script&gt;"));
        assert!(xss.contains("data-row-id=\"x&quot;1\""));
    }

    #[test]
    fn multi_step_form_renders_progress_validation_and_escapes_xss() {
        let mut form = MultiStepForm::new(
            "ms&1",
            "Release <Setup>",
            vec![
                FormStep::new("proj", "Project", "Workspace name")
                    .value("anvil")
                    .placeholder("my-app"),
                FormStep::new("target", "Target", "Runtime target").placeholder("dioxus"),
                FormStep::new("confirm", "Review", "Notes").required(false),
            ],
        );
        form.active_step = 1;
        form.validation_summary = Some("Runtime <target> is required".into());

        let html = form.render();
        assert!(html.contains("Step 2 of 3"));
        assert!(html.contains("aria-valuenow=\"66\""));
        assert!(html.contains("aria-current=\"step\""));
        assert!(html.contains("role=\"alert\""));
        assert!(html.contains("Runtime &lt;target&gt; is required"));
        assert!(html.contains("Release &lt;Setup&gt;"));
        assert!(!html.contains("&amp;amp;"));

        form.completed = true;
        form.validation_summary = None;
        let done_html = form.render();
        assert!(done_html.contains("Completed"));
        assert!(done_html.contains("Start Over"));
    }

    #[test]
    fn multi_step_form_empty_steps_renders_explicit_empty_state() {
        let empty = MultiStepForm::new("ms-empty", "Empty Wizard", vec![]).render();
        assert!(empty.contains("0 steps configured"));
        assert!(empty.contains("No steps configured."));
        assert!(empty.contains("aria-valuenow=\"0\""));
        assert!(empty.contains(">0%<"));
        assert!(!empty.contains("Step 1 of 1"));
        assert!(!empty.contains("100%"));

        let mut empty_completed = MultiStepForm::new("ms-empty2", "Empty Wizard", vec![]);
        empty_completed.completed = true;
        let empty_done = empty_completed.render();
        assert!(empty_done.contains("0 steps configured"));
        assert!(!empty_done.contains("All 1 steps verified"));
        assert!(!empty_done.contains("100%"));
    }

    #[test]
    fn date_picker_renders_calendar_grid_disabled_selected_and_leap_year() {
        let mut dp = DatePicker::new("dp1", "Deploy <Date>", 2024, 2);
        dp.selected_date = Some("2024-02-29".into());
        dp.disabled_dates = vec!["2024-02-01".into()];

        let html = dp.render();
        assert!(html.contains("February 2024"));
        assert!(html.contains("Deploy &lt;Date&gt;"));
        assert!(html.contains("role=\"grid\""));
        assert!(html.contains("<div class=\"av-datepicker__row\" role=\"row\">"));
        assert_eq!(html.matches("class=\"av-datepicker__row\" role=\"row\"").count(), 5);
        assert_eq!(html.matches("role=\"gridcell\"").count(), 35);
        assert!(html.contains(
            "<div class=\"av-datepicker__cell\" role=\"gridcell\" aria-selected=\"true\"><button type=\"button\" class=\"av-datepicker__day av-tabular\" data-date=\"2024-02-29\" aria-label=\"February 29, 2024\">29</button></div>"
        ));
        assert!(html.contains(
            "<div class=\"av-datepicker__cell\" role=\"gridcell\" aria-selected=\"false\" aria-disabled=\"true\"><button type=\"button\" class=\"av-datepicker__day av-tabular\" data-date=\"2024-02-01\" aria-label=\"February 1, 2024\" disabled>1</button></div>"
        ));
        assert!(html.contains("<strong class=\"av-tabular\">2024-02-29</strong>"));
    }

    #[test]
    fn date_picker_clamps_extreme_years_without_panic() {
        assert_eq!(weekday_sunday0(i32::MIN, 1, 1), weekday_sunday0(1, 1, 1));
        assert_eq!(weekday_sunday0(0, 1, 1), weekday_sunday0(1, 1, 1));
        assert_eq!(weekday_sunday0(1, 1, 1), 1);
        assert_eq!(weekday_sunday0(9999, 12, 31), 5);
        assert_eq!(weekday_sunday0(2024, 2, 29), 4);
        assert_eq!(days_in_month(2024, 2), 29);
        assert_eq!(days_in_month(2023, 2), 28);
        assert_eq!(days_in_month(1900, 2), 28);
        assert_eq!(days_in_month(2000, 2), 29);

        let mut dp_min = DatePicker::new("dp-min", "Min Year", i32::MIN, 1);
        assert_eq!(dp_min.year, 1);
        dp_min.year = i32::MIN;
        let min_html = dp_min.render();
        assert!(min_html.contains("January 1"));
        assert!(min_html.contains("data-date=\"0001-01-01\""));

        let mut dp_zero = DatePicker::new("dp-zero", "Zero Year", 0, 2);
        dp_zero.year = 0;
        let zero_html = dp_zero.render();
        assert!(zero_html.contains("February 1"));
        assert!(zero_html.contains("data-date=\"0001-02-28\""));
        assert!(!zero_html.contains("0001-02-29"));
    }

    #[test]
    fn file_dropzone_renders_hints_queued_files_and_escapes_xss() {
        let mut dz = FileDropzone::new("dz1", "Upload <Assets>");
        dz.max_size_mb = 10;
        dz.error_message = Some("Rejected <bad.exe>".into());
        dz.files = vec![
            QueuedFile::new("forge-aurora.wgsl", "2.4 KB", true),
            QueuedFile::new("<script>evil.zip", "12 MB", false),
        ];

        let html = dz.render();
        assert!(html.contains("Accepted: .rs, .wgsl, .json · Max 10 MB per file"));
        assert!(html.contains("Upload &lt;Assets&gt;"));
        assert!(html.contains("Rejected &lt;bad.exe&gt;"));
        assert!(html.contains("&lt;script&gt;evil.zip"));
        assert!(!html.contains("<script>evil.zip"));
        assert!(html.contains("av-badge--success"));
        assert!(html.contains("av-badge--danger"));
    }

    #[test]
    fn collapsible_sidebar_renders_collapsed_state_badges_and_escapes_xss() {
        let mut sidebar = CollapsibleSidebar::new(
            "sb1",
            "Anvil <Ops>",
            vec![
                SidebarNavItem::new("overview", "Overview", "OV").badge("5"),
                SidebarNavItem::new("tokens", "<Tokens>", "TK"),
            ],
            "tokens",
        );
        sidebar.collapsed = true;

        let html = sidebar.render();
        assert!(html.contains("av-sidebar--collapsed"));
        assert!(html.contains("aria-expanded=\"false\""));
        assert!(html.contains("aria-current=\"page\""));
        assert!(html.contains("Anvil &lt;Ops&gt;"));
        assert!(html.contains("&lt;Tokens&gt;"));
        assert!(html.contains("av-sidebar__badge"));
    }
}
