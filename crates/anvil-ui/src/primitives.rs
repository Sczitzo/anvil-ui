//! Eight accessible core UI primitives matching `core/specs/components.json`.
//!
//! All text fields (labels, titles, descriptions, options, messages) are HTML-escaped via
//! [`crate::escape::escape_html`]. Raw slot methods (`Card::new`, `footer_html`,
//! `Dialog::body_html`, `TabItem::panel_html`) expect trusted, pre-rendered HTML from
//! `anvil-ui` builders or sanitized templates.

use super::escape::escape_html;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ButtonVariant {
    Primary,
    Secondary,
    Outline,
    Ghost,
    Destructive,
}

impl ButtonVariant {
    const fn class_name(self) -> &'static str {
        match self {
            ButtonVariant::Primary => "av-btn--primary",
            ButtonVariant::Secondary => "av-btn--secondary",
            ButtonVariant::Outline => "av-btn--outline",
            ButtonVariant::Ghost => "av-btn--ghost",
            ButtonVariant::Destructive => "av-btn--destructive",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ButtonSize {
    Sm,
    Md,
    Lg,
}

impl ButtonSize {
    const fn class_name(self) -> &'static str {
        match self {
            ButtonSize::Sm => "av-btn--sm",
            ButtonSize::Md => "av-btn--md",
            ButtonSize::Lg => "av-btn--lg",
        }
    }
}

#[derive(Debug, Clone)]
pub struct Button {
    label: String,
    variant: ButtonVariant,
    size: ButtonSize,
    disabled: bool,
    loading: bool,
    button_type: &'static str,
}

impl Button {
    pub fn new(label: impl Into<String>) -> Self {
        Self {
            label: label.into(),
            variant: ButtonVariant::Primary,
            size: ButtonSize::Md,
            disabled: false,
            loading: false,
            button_type: "button",
        }
    }

    pub fn variant(mut self, variant: ButtonVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn size(mut self, size: ButtonSize) -> Self {
        self.size = size;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn loading(mut self, loading: bool) -> Self {
        self.loading = loading;
        self
    }

    pub fn button_type(mut self, button_type: &'static str) -> Self {
        self.button_type = button_type;
        self
    }

    pub fn render(&self) -> String {
        let disabled_attr = if self.disabled || self.loading {
            " disabled"
        } else {
            ""
        };
        let spinner = if self.loading {
            "<span class=\"av-spinner\" aria-hidden=\"true\"></span>"
        } else {
            ""
        };
        format!(
            "<button type=\"{}\" class=\"av-btn {} {}\" aria-busy=\"{}\"{}>{}{}</button>",
            escape_html(self.button_type),
            self.variant.class_name(),
            self.size.class_name(),
            self.loading,
            disabled_attr,
            spinner,
            escape_html(&self.label)
        )
    }
}

#[derive(Debug, Clone)]
pub struct Input {
    id: String,
    label: String,
    input_type: &'static str,
    placeholder: String,
    value: String,
    hint: Option<String>,
    error: Option<String>,
    disabled: bool,
}

impl Input {
    pub fn new(id: impl Into<String>, label: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            input_type: "text",
            placeholder: String::new(),
            value: String::new(),
            hint: None,
            error: None,
            disabled: false,
        }
    }

    pub fn input_type(mut self, input_type: &'static str) -> Self {
        self.input_type = input_type;
        self
    }

    pub fn placeholder(mut self, placeholder: impl Into<String>) -> Self {
        self.placeholder = placeholder.into();
        self
    }

    pub fn value(mut self, value: impl Into<String>) -> Self {
        self.value = value.into();
        self
    }

    pub fn hint(mut self, hint: impl Into<String>) -> Self {
        self.hint = Some(hint.into());
        self
    }

    pub fn error(mut self, error: impl Into<String>) -> Self {
        self.error = Some(error.into());
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }

    pub fn render(&self) -> String {
        let id = escape_html(&self.id);
        let msg_id = format!("{id}-msg");
        let invalid = self.error.is_some();
        let disabled_attr = if self.disabled { " disabled" } else { "" };

        let described_by = if self.error.is_some() || self.hint.is_some() {
            format!(" aria-describedby=\"{msg_id}\"")
        } else {
            String::new()
        };

        let message_html = if let Some(err) = &self.error {
            format!(
                "<span id=\"{msg_id}\" class=\"av-error-text\">{}</span>",
                escape_html(err)
            )
        } else if let Some(hint) = &self.hint {
            format!(
                "<span id=\"{msg_id}\" class=\"av-hint\">{}</span>",
                escape_html(hint)
            )
        } else {
            String::new()
        };

        format!(
            "<div class=\"av-field\"><label class=\"av-label\" for=\"{id}\">{}</label><input id=\"{id}\" class=\"av-input\" type=\"{}\" placeholder=\"{}\" value=\"{}\" aria-invalid=\"{}\"{}{}/>{message_html}</div>",
            escape_html(&self.label),
            escape_html(self.input_type),
            escape_html(&self.placeholder),
            escape_html(&self.value),
            invalid,
            described_by,
            disabled_attr,
        )
    }
}

#[derive(Debug, Clone)]
pub struct Card {
    title: String,
    description: Option<String>,
    body_html: String,
    footer_html: Option<String>,
    elevated: bool,
}

impl Card {
    /// `body_html` must contain trusted/escaped HTML.
    pub fn new(title: impl Into<String>, body_html: impl Into<String>) -> Self {
        Self {
            title: title.into(),
            description: None,
            body_html: body_html.into(),
            footer_html: None,
            elevated: false,
        }
    }

    pub fn description(mut self, description: impl Into<String>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// `footer_html` must contain trusted/escaped HTML.
    pub fn footer_html(mut self, footer_html: impl Into<String>) -> Self {
        self.footer_html = Some(footer_html.into());
        self
    }

    pub fn elevated(mut self, elevated: bool) -> Self {
        self.elevated = elevated;
        self
    }

    pub fn render(&self) -> String {
        let elev_cls = if self.elevated { " av-card--elevated" } else { "" };
        let desc_html = self
            .description
            .as_ref()
            .map(|d| format!("<p class=\"av-card__description\">{}</p>", escape_html(d)))
            .unwrap_or_default();
        let footer = self
            .footer_html
            .as_ref()
            .map(|f| format!("<div class=\"av-card__footer\">{f}</div>"))
            .unwrap_or_default();
        format!(
            "<article class=\"av-card{elev_cls}\"><div class=\"av-card__header\"><h3 class=\"av-card__title\">{}</h3>{desc_html}</div><div class=\"av-card__body\">{}</div>{footer}</article>",
            escape_html(&self.title),
            self.body_html,
        )
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BadgeVariant {
    Neutral,
    Primary,
    Success,
    Warning,
    Danger,
}

impl BadgeVariant {
    const fn class_name(self) -> &'static str {
        match self {
            BadgeVariant::Neutral => "av-badge--neutral",
            BadgeVariant::Primary => "av-badge--primary",
            BadgeVariant::Success => "av-badge--success",
            BadgeVariant::Warning => "av-badge--warning",
            BadgeVariant::Danger => "av-badge--danger",
        }
    }
}

#[derive(Debug, Clone)]
pub struct Badge {
    label: String,
    variant: BadgeVariant,
}

impl Badge {
    pub fn new(label: impl Into<String>) -> Self {
        Self {
            label: label.into(),
            variant: BadgeVariant::Neutral,
        }
    }

    pub fn variant(mut self, variant: BadgeVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn render(&self) -> String {
        format!(
            "<span class=\"av-badge {}\">{}</span>",
            self.variant.class_name(),
            escape_html(&self.label)
        )
    }
}

#[derive(Debug, Clone)]
pub struct Dialog {
    id: String,
    title: String,
    description: String,
    body_html: String,
    footer_html: String,
    open: bool,
}

impl Dialog {
    pub fn new(
        id: impl Into<String>,
        title: impl Into<String>,
        description: impl Into<String>,
    ) -> Self {
        Self {
            id: id.into(),
            title: title.into(),
            description: description.into(),
            body_html: String::new(),
            footer_html: String::new(),
            open: false,
        }
    }

    /// `html` must contain trusted/escaped HTML.
    pub fn body_html(mut self, html: impl Into<String>) -> Self {
        self.body_html = html.into();
        self
    }

    /// `html` must contain trusted/escaped HTML.
    pub fn footer_html(mut self, html: impl Into<String>) -> Self {
        self.footer_html = html.into();
        self
    }

    pub fn open(mut self, open: bool) -> Self {
        self.open = open;
        self
    }

    pub fn render(&self) -> String {
        let id = escape_html(&self.id);
        let hidden = if self.open { "" } else { " hidden" };
        format!(
            "<div id=\"{id}-backdrop\" class=\"av-dialog-backdrop\"{hidden}><div id=\"{id}\" class=\"av-dialog\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"{id}-title\" aria-describedby=\"{id}-desc\"><div class=\"av-dialog__header\"><div><h2 id=\"{id}-title\" class=\"av-dialog__title\">{}</h2><p id=\"{id}-desc\" class=\"av-dialog__description\">{}</p></div></div>{}<div class=\"av-dialog__footer\">{}</div></div></div>",
            escape_html(&self.title),
            escape_html(&self.description),
            self.body_html,
            self.footer_html,
        )
    }
}

#[derive(Debug, Clone)]
pub struct TabItem {
    pub id: String,
    pub label: String,
    /// Must contain trusted/escaped HTML.
    pub panel_html: String,
}

#[derive(Debug, Clone)]
pub struct Tabs {
    group_label: String,
    items: Vec<TabItem>,
    active_index: usize,
}

impl Tabs {
    pub fn new(group_label: impl Into<String>, items: Vec<TabItem>) -> Self {
        Self {
            group_label: group_label.into(),
            items,
            active_index: 0,
        }
    }

    pub fn active_index(mut self, idx: usize) -> Self {
        self.active_index = idx;
        self
    }

    pub fn render(&self) -> String {
        let active = self.active_index.min(self.items.len().saturating_sub(1));
        let mut tabs_html = String::new();
        let mut panels_html = String::new();

        for (i, item) in self.items.iter().enumerate() {
            let selected = i == active;
            let id = escape_html(&item.id);
            let tabindex = if selected { "" } else { " tabindex=\"-1\"" };
            let hidden = if selected { "" } else { " hidden" };
            tabs_html.push_str(&format!(
                "<button type=\"button\" class=\"av-tab\" role=\"tab\" aria-selected=\"{}\" aria-controls=\"{id}-panel\" id=\"{id}-tab\"{tabindex}>{}</button>",
                selected,
                escape_html(&item.label)
            ));
            panels_html.push_str(&format!(
                "<div class=\"av-tabpanel\" role=\"tabpanel\" id=\"{id}-panel\" aria-labelledby=\"{id}-tab\"{hidden}>{}</div>",
                item.panel_html
            ));
        }

        format!(
            "<div class=\"av-tabs\"><div class=\"av-tablist\" role=\"tablist\" aria-label=\"{}\">{tabs_html}</div>{panels_html}</div>",
            escape_html(&self.group_label)
        )
    }
}

#[derive(Debug, Clone)]
pub struct SelectOption {
    pub value: String,
    pub label: String,
}

#[derive(Debug, Clone)]
pub struct Select {
    id: String,
    label: String,
    options: Vec<SelectOption>,
    selected_value: Option<String>,
    open: bool,
}

impl Select {
    pub fn new(id: impl Into<String>, label: impl Into<String>, options: Vec<SelectOption>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            options,
            selected_value: None,
            open: false,
        }
    }

    pub fn selected_value(mut self, value: impl Into<String>) -> Self {
        self.selected_value = Some(value.into());
        self
    }

    pub fn open(mut self, open: bool) -> Self {
        self.open = open;
        self
    }

    pub fn render(&self) -> String {
        let id = escape_html(&self.id);
        let label_id = format!("{id}-label");
        let listbox_id = format!("{id}-listbox");
        let current_idx = self
            .selected_value
            .as_deref()
            .and_then(|v| self.options.iter().position(|o| o.value == v))
            .unwrap_or(0);
        let current = self.options.get(current_idx);

        let current_label = current.map(|o| o.label.as_str()).unwrap_or("Select...");
        let hidden = if self.open { "" } else { " hidden" };
        let active_desc = if self.open && !self.options.is_empty() {
            format!(" aria-activedescendant=\"{id}-opt-{current_idx}\"")
        } else {
            String::new()
        };

        let mut opts_html = String::new();
        for (i, opt) in self.options.iter().enumerate() {
            let is_sel = current.map(|c| c.value == opt.value).unwrap_or(false);
            opts_html.push_str(&format!(
                "<li id=\"{id}-opt-{i}\" class=\"av-select__option\" role=\"option\" aria-selected=\"{is_sel}\" data-value=\"{}\">{}</li>",
                escape_html(&opt.value),
                escape_html(&opt.label),
            ));
        }

        format!(
            "<div class=\"av-field\"><span id=\"{label_id}\" class=\"av-label\">{}</span><div class=\"av-select\"><button type=\"button\" class=\"av-select__trigger\" role=\"combobox\" aria-labelledby=\"{label_id}\" aria-expanded=\"{}\" aria-controls=\"{listbox_id}\"{active_desc}><span class=\"av-select__value\">{}</span></button><ul id=\"{listbox_id}\" class=\"av-select__listbox\" role=\"listbox\" aria-labelledby=\"{label_id}\"{hidden}>{opts_html}</ul></div></div>",
            escape_html(&self.label),
            self.open,
            escape_html(current_label),
        )
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ToastVariant {
    Info,
    Success,
    Warning,
    Danger,
}

impl ToastVariant {
    const fn class_name(self) -> &'static str {
        match self {
            ToastVariant::Info => "av-toast--info",
            ToastVariant::Success => "av-toast--success",
            ToastVariant::Warning => "av-toast--warning",
            ToastVariant::Danger => "av-toast--danger",
        }
    }
}

#[derive(Debug, Clone)]
pub struct Toast {
    title: String,
    message: String,
    variant: ToastVariant,
}

impl Toast {
    pub fn new(title: impl Into<String>, message: impl Into<String>) -> Self {
        Self {
            title: title.into(),
            message: message.into(),
            variant: ToastVariant::Info,
        }
    }

    pub fn variant(mut self, variant: ToastVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn render(&self) -> String {
        format!(
            "<div class=\"av-toast {}\" role=\"status\" aria-live=\"polite\" aria-atomic=\"true\"><span class=\"av-toast__dot\" aria-hidden=\"true\"></span><div class=\"av-toast__body\"><div class=\"av-toast__title\">{}</div><div class=\"av-toast__message\">{}</div></div><button type=\"button\" class=\"av-btn av-btn--ghost av-btn--sm\" aria-label=\"Dismiss notification\">Close</button></div>",
            self.variant.class_name(),
            escape_html(&self.title),
            escape_html(&self.message)
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn button_renders_variants_sizes_and_loading() {
        let html = Button::new("Deploy <Now>")
            .variant(ButtonVariant::Destructive)
            .size(ButtonSize::Lg)
            .loading(true)
            .render();
        assert!(html.contains("av-btn--destructive"));
        assert!(html.contains("av-btn--lg"));
        assert!(html.contains("aria-busy=\"true\""));
        assert!(html.contains(" disabled"));
        assert!(html.contains("Deploy &lt;Now&gt;"));
    }

    #[test]
    fn input_renders_invalid_error_state() {
        let html = Input::new("email", "Work Email")
            .input_type("email")
            .error("Invalid email")
            .render();
        assert!(html.contains("aria-invalid=\"true\""));
        assert!(html.contains("aria-describedby=\"email-msg\""));
        assert!(html.contains("av-error-text"));
        assert!(html.contains("Invalid email"));
    }

    #[test]
    fn dialog_tabs_select_toast_emit_required_aria_roles() {
        let dialog = Dialog::new("confirm", "Confirm", "Details").open(true).render();
        assert!(dialog.contains("role=\"dialog\""));
        assert!(dialog.contains("aria-modal=\"true\""));
        assert!(!dialog.contains(" hidden"));

        let tabs = Tabs::new(
            "Views",
            vec![
                TabItem {
                    id: "a".into(),
                    label: "Alpha".into(),
                    panel_html: "First".into(),
                },
                TabItem {
                    id: "b".into(),
                    label: "Beta".into(),
                    panel_html: "Second".into(),
                },
            ],
        )
        .active_index(1)
        .render();
        assert!(tabs.contains("type=\"button\""));
        assert!(tabs.contains("role=\"tablist\""));
        assert!(tabs.contains("id=\"b-tab\"") && tabs.contains("aria-selected=\"true\""));

        let select = Select::new(
            "lang",
            "Language",
            vec![
                SelectOption {
                    value: "rust".into(),
                    label: "Rust".into(),
                },
                SelectOption {
                    value: "go".into(),
                    label: "Go".into(),
                },
            ],
        )
        .selected_value("go")
        .open(true)
        .render();
        assert!(select.contains("role=\"combobox\""));
        assert!(select.contains("aria-activedescendant=\"lang-opt-1\""));
        assert!(select.contains("role=\"listbox\""));
        assert!(select.contains(">Go<"));

        let toast = Toast::new("Saved", "Done").variant(ToastVariant::Success).render();
        assert!(toast.contains("av-toast--success"));
        assert!(toast.contains("aria-live=\"polite\""));
        assert!(toast.contains("aria-atomic=\"true\""));
        assert!(toast.contains("Dismiss notification"));
    }
}
