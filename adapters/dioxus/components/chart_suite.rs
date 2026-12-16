//! Accessible SVG chart suite (`BarChart`, `LineChart`, `DonutChart`) styled by `core/styles/anvil.css`
//! and `var(--av-*)` design tokens.

use dioxus::prelude::*;

const SERIES_TOKENS: [&str; 5] = [
    "var(--av-primary)",
    "var(--av-accent)",
    "var(--av-success)",
    "var(--av-warning)",
    "var(--av-danger)",
];

fn default_token(index: usize) -> &'static str {
    SERIES_TOKENS[index % SERIES_TOKENS.len()]
}

fn sanitize_value(v: f64) -> f64 {
    if v.is_finite() {
        v
    } else {
        0.0
    }
}

fn sanitize_non_negative(v: f64) -> f64 {
    sanitize_value(v).max(0.0)
}

fn format_number(v: f64) -> String {
    let clean = sanitize_non_negative(v);
    if clean.abs() < 1e-9 {
        "0".to_string()
    } else if (clean - clean.round()).abs() < 1e-9 {
        format!("{:.0}", clean)
    } else {
        let s = format!("{clean:.2}");
        s.trim_end_matches('0').trim_end_matches('.').to_string()
    }
}

fn is_valid_css_var(s: &str) -> bool {
    let Some(inner) = s
        .strip_prefix("var(--av-")
        .and_then(|rest| rest.strip_suffix(')'))
    else {
        return false;
    };
    !inner.is_empty()
        && inner
            .bytes()
            .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
}

fn is_valid_hex_color(s: &str) -> bool {
    let Some(hex) = s.strip_prefix('#') else {
        return false;
    };
    matches!(hex.len(), 3 | 4 | 6 | 8) && hex.bytes().all(|b| b.is_ascii_hexdigit())
}

fn is_valid_named_color(s: &str) -> bool {
    !s.is_empty() && s.bytes().all(|b| b.is_ascii_alphabetic())
}

fn is_valid_css_color(s: &str) -> bool {
    is_valid_css_var(s) || is_valid_hex_color(s) || is_valid_named_color(s)
}

fn resolve_color(color: Option<&str>, index: usize) -> String {
    match color.map(str::trim) {
        Some(c) if is_valid_css_color(c) => c.to_string(),
        _ => default_token(index).to_string(),
    }
}

fn is_activate_key(evt: &KeyboardEvent) -> bool {
    matches!(evt.key(), Key::Enter) || matches!(evt.key(), Key::Character(ref ch) if ch == " ")
}

fn select_on_key(evt: KeyboardEvent, mut selected_idx: Signal<Option<usize>>, idx: usize) {
    if is_activate_key(&evt) {
        evt.prevent_default();
        selected_idx.set(Some(idx));
    }
}

fn toggle_selection(mut selected_idx: Signal<Option<usize>>, idx: usize) {
    let next = if selected_idx() == Some(idx) {
        None
    } else {
        Some(idx)
    };
    selected_idx.set(next);
}

fn toggle_on_key(evt: KeyboardEvent, selected_idx: Signal<Option<usize>>, idx: usize) {
    if is_activate_key(&evt) {
        evt.prevent_default();
        toggle_selection(selected_idx, idx);
    }
}

fn empty_cartesian_chart(kind: &str, title: &str, desc_text: &str) -> Element {
    rsx! {
        figure { class: "av-chart av-chart--{kind}",
            div { class: "av-chart__header",
                h3 { class: "av-chart__title", "{title}" }
                p { class: "av-chart__desc", "{desc_text}" }
            }
            svg {
                class: "av-chart__svg av-chart__svg--empty",
                view_box: "0 0 520 180",
                role: "img",
                "aria-label": "{title}: No data available",
                title { "{title}" }
                desc { "{desc_text}" }
                rect {
                    x: "1",
                    y: "1",
                    width: "518",
                    height: "178",
                    rx: "8",
                    fill: "var(--av-surface-muted)",
                    stroke: "var(--av-border)",
                }
                text {
                    x: "260",
                    y: "94",
                    text_anchor: "middle",
                    fill: "var(--av-text-muted)",
                    class: "av-chart__empty-text",
                    "No chart data available."
                }
            }
            div { class: "av-empty-state", "No chart data available." }
        }
    }
}

fn cartesian_grid_lines(
    width: f64,
    pad_left: f64,
    pad_right: f64,
    pad_top: f64,
    plot_h: f64,
    max_val: f64,
    unit: &str,
) -> Element {
    rsx! {
        for step in 0..=4 {
            {
                let ratio = step as f64 / 4.0;
                let y = pad_top + plot_h * (1.0 - ratio);
                let tick_val = format!("{}{}", format_number(max_val * ratio), unit);
                let x2 = format!("{:.1}", width - pad_right);
                let y_str = format!("{y:.1}");
                let tx = format!("{:.1}", pad_left - 8.0);
                let ty = format!("{:.1}", y + 4.0);
                rsx! {
                    line {
                        x1: "{pad_left:.1}",
                        y1: "{y_str}",
                        x2: "{x2}",
                        y2: "{y_str}",
                        stroke: "var(--av-border)",
                        stroke_width: "1",
                    }
                    text {
                        x: "{tx}",
                        y: "{ty}",
                        text_anchor: "end",
                        fill: "var(--av-text-muted)",
                        class: "av-chart__axis av-tabular",
                        "{tick_val}"
                    }
                }
            }
        }
    }
}

fn chart_legend(
    entries: Vec<(String, String, String)>,
    active_idx: Option<usize>,
    mut selected_idx: Signal<Option<usize>>,
    toggle_mode: bool,
) -> Element {
    rsx! {
        ul { class: "av-chart__legend",
            for (i, (label, fill, val_str)) in entries.into_iter().enumerate() {
                {
                    let is_selected = active_idx == Some(i);
                    rsx! {
                        li { class: "av-chart__legend-item",
                            button {
                                r#type: "button",
                                class: if is_selected { "av-chart__legend-btn is-selected" } else { "av-chart__legend-btn" },
                                "aria-pressed": "{is_selected}",
                                onclick: move |_| {
                                    if toggle_mode {
                                        toggle_selection(selected_idx, i);
                                    } else {
                                        selected_idx.set(Some(i));
                                    }
                                },
                                onfocus: move |_| {
                                    if !toggle_mode {
                                        selected_idx.set(Some(i));
                                    }
                                },
                                span { class: "av-chart__swatch", style: "background-color: {fill};", "aria-hidden": "true" }
                                span { class: "av-chart__legend-label", "{label}" }
                                span { class: "av-chart__legend-val av-tabular", "{val_str}" }
                            }
                        }
                    }
                }
            }
        }
    }
}

#[derive(Clone, PartialEq)]
pub struct ChartDatumData {
    pub label: String,
    pub value: f64,
    pub color: Option<String>,
}

impl ChartDatumData {
    pub fn new(label: impl Into<String>, value: f64) -> Self {
        Self {
            label: label.into(),
            value,
            color: None,
        }
    }

    pub fn color(mut self, color: impl Into<String>) -> Self {
        self.color = Some(color.into());
        self
    }
}

#[component]
pub fn BarChart(
    title: String,
    description: String,
    data: Vec<ChartDatumData>,
    #[props(default)] unit: String,
) -> Element {
    let mut selected_idx = use_signal(|| if data.is_empty() { None } else { Some(0usize) });
    let active_idx = selected_idx().filter(|&i| i < data.len());

    let desc_text = if description.trim().is_empty() {
        format!("Bar chart showing {title}")
    } else {
        description.clone()
    };

    if data.is_empty() {
        return empty_cartesian_chart("bar", &title, &desc_text);
    }

    let width = 520.0_f64;
    let height = 240.0_f64;
    let pad_left = 48.0_f64;
    let pad_right = 18.0_f64;
    let pad_top = 18.0_f64;
    let pad_bottom = 42.0_f64;
    let plot_w = width - pad_left - pad_right;
    let plot_h = height - pad_top - pad_bottom;

    let max_val = data
        .iter()
        .map(|d| sanitize_non_negative(d.value))
        .fold(0.0_f64, f64::max)
        .max(1.0);

    let count = data.len() as f64;
    let slot_w = plot_w / count;
    let bar_w = (slot_w * 0.58).clamp(12.0, 56.0);

    let readout = active_idx
        .and_then(|idx| data.get(idx))
        .map(|d| format!("{}: {}{}", d.label, format_number(d.value), unit))
        .unwrap_or_else(|| "Select or focus a bar to inspect its value.".to_string());

    let legend_entries: Vec<(String, String, String)> = data
        .iter()
        .enumerate()
        .map(|(i, d)| {
            (
                d.label.clone(),
                resolve_color(d.color.as_deref(), i),
                format!("{}{}", format_number(d.value), unit),
            )
        })
        .collect();

    rsx! {
        figure { class: "av-chart av-chart--bar",
            div { class: "av-chart__header",
                div { class: "av-chart__title-row",
                    h3 { class: "av-chart__title", "{title}" }
                    span { class: "av-chart__readout av-tabular", role: "status", "aria-live": "polite", "{readout}" }
                }
                p { class: "av-chart__desc", "{desc_text}" }
            }
            svg {
                class: "av-chart__svg",
                view_box: "0 0 520 240",
                role: "group",
                "aria-label": "{title}",
                title { "{title}" }
                desc { "{desc_text}" }
                {cartesian_grid_lines(width, pad_left, pad_right, pad_top, plot_h, max_val, &unit)}
                for (i, datum) in data.iter().enumerate() {
                    {
                        let val = sanitize_non_negative(datum.value);
                        let bar_h = (val / max_val) * plot_h;
                        let x = pad_left + slot_w * (i as f64) + (slot_w - bar_w) / 2.0;
                        let y = pad_top + plot_h - bar_h;
                        let cx = x + bar_w / 2.0;
                        let val_str = format!("{}{}", format_number(val), unit);
                        let fill = resolve_color(datum.color.as_deref(), i);
                        let is_selected = active_idx == Some(i);
                        let bar_cls = if is_selected { "av-chart__bar is-selected" } else { "av-chart__bar" };
                        let aria_lbl = format!("{}: {}", datum.label, val_str);
                        let val_y = format!("{:.1}", (y - 6.0).max(12.0));
                        let lbl_y = format!("{:.1}", height - 14.0);
                        rsx! {
                            g { class: "av-chart__item",
                                rect {
                                    class: "{bar_cls}",
                                    x: "{x:.1}",
                                    y: "{y:.1}",
                                    width: "{bar_w:.1}",
                                    height: "{bar_h:.1}",
                                    rx: "4",
                                    fill: "{fill}",
                                    tabindex: "0",
                                    role: "button",
                                    "aria-label": "{aria_lbl}",
                                    "aria-pressed": "{is_selected}",
                                    onclick: move |_| selected_idx.set(Some(i)),
                                    onfocus: move |_| selected_idx.set(Some(i)),
                                    onkeydown: move |evt| select_on_key(evt, selected_idx, i),
                                    title { "{aria_lbl}" }
                                }
                                text {
                                    x: "{cx:.1}",
                                    y: "{val_y}",
                                    text_anchor: "middle",
                                    fill: "var(--av-text)",
                                    class: "av-chart__val av-tabular",
                                    "{val_str}"
                                }
                                text {
                                    x: "{cx:.1}",
                                    y: "{lbl_y}",
                                    text_anchor: "middle",
                                    fill: "var(--av-text-muted)",
                                    class: "av-chart__axis",
                                    "{datum.label}"
                                }
                            }
                        }
                    }
                }
            }
            {chart_legend(legend_entries, active_idx, selected_idx, false)}
        }
    }
}

#[component]
pub fn LineChart(
    title: String,
    description: String,
    data: Vec<ChartDatumData>,
    #[props(default)] unit: String,
    stroke_token: Option<String>,
) -> Element {
    let mut selected_idx = use_signal(|| if data.is_empty() { None } else { Some(0usize) });
    let active_idx = selected_idx().filter(|&i| i < data.len());

    let desc_text = if description.trim().is_empty() {
        format!("Line chart showing {title}")
    } else {
        description.clone()
    };

    if data.is_empty() {
        return empty_cartesian_chart("line", &title, &desc_text);
    }

    let width = 520.0_f64;
    let height = 240.0_f64;
    let pad_left = 48.0_f64;
    let pad_right = 24.0_f64;
    let pad_top = 20.0_f64;
    let pad_bottom = 42.0_f64;
    let plot_w = width - pad_left - pad_right;
    let plot_h = height - pad_top - pad_bottom;

    let max_val = data
        .iter()
        .map(|d| sanitize_non_negative(d.value))
        .fold(0.0_f64, f64::max)
        .max(1.0);

    let n = data.len();
    let points: Vec<(f64, f64)> = data
        .iter()
        .enumerate()
        .map(|(i, d)| {
            let val = sanitize_non_negative(d.value);
            let x = if n == 1 {
                pad_left + plot_w / 2.0
            } else {
                pad_left + plot_w * (i as f64) / ((n - 1) as f64)
            };
            let y = pad_top + plot_h - (val / max_val) * plot_h;
            (x, y)
        })
        .collect();

    let points_attr = points
        .iter()
        .map(|(x, y)| format!("{x:.1},{y:.1}"))
        .collect::<Vec<_>>()
        .join(" ");

    let line_stroke = resolve_color(stroke_token.as_deref(), 0);
    let readout = active_idx
        .and_then(|idx| data.get(idx))
        .map(|d| format!("{}: {}{}", d.label, format_number(d.value), unit))
        .unwrap_or_else(|| "Select or focus a point to inspect its value.".to_string());

    let legend_entries: Vec<(String, String, String)> = data
        .iter()
        .map(|d| {
            (
                d.label.clone(),
                resolve_color(d.color.as_deref(), 0),
                format!("{}{}", format_number(d.value), unit),
            )
        })
        .collect();

    rsx! {
        figure { class: "av-chart av-chart--line",
            div { class: "av-chart__header",
                div { class: "av-chart__title-row",
                    h3 { class: "av-chart__title", "{title}" }
                    span { class: "av-chart__readout av-tabular", role: "status", "aria-live": "polite", "{readout}" }
                }
                p { class: "av-chart__desc", "{desc_text}" }
            }
            svg {
                class: "av-chart__svg",
                view_box: "0 0 520 240",
                role: "group",
                "aria-label": "{title}",
                title { "{title}" }
                desc { "{desc_text}" }
                {cartesian_grid_lines(width, pad_left, pad_right, pad_top, plot_h, max_val, &unit)}
                if n > 1 {
                    polyline {
                        fill: "none",
                        stroke: "{line_stroke}",
                        stroke_width: "2.5",
                        stroke_linecap: "round",
                        stroke_linejoin: "round",
                        points: "{points_attr}",
                    }
                }
                for (i, datum) in data.iter().enumerate() {
                    {
                        let (x, y) = points[i];
                        let dot_color = resolve_color(datum.color.as_deref(), 0);
                        let val_str = format!("{}{}", format_number(datum.value), unit);
                        let is_selected = active_idx == Some(i);
                        let cls = if is_selected { "av-chart__point is-selected" } else { "av-chart__point" };
                        let r = if is_selected { "6" } else { "4.5" };
                        let aria_lbl = format!("{}: {}", datum.label, val_str);
                        let lbl_y = format!("{:.1}", height - 14.0);
                        rsx! {
                            g { class: "av-chart__item",
                                circle {
                                    class: "{cls}",
                                    cx: "{x:.1}",
                                    cy: "{y:.1}",
                                    r: "{r}",
                                    fill: "var(--av-surface)",
                                    stroke: "{dot_color}",
                                    stroke_width: "2.5",
                                    tabindex: "0",
                                    role: "button",
                                    "aria-label": "{aria_lbl}",
                                    "aria-pressed": "{is_selected}",
                                    onclick: move |_| selected_idx.set(Some(i)),
                                    onfocus: move |_| selected_idx.set(Some(i)),
                                    onkeydown: move |evt| select_on_key(evt, selected_idx, i),
                                    title { "{aria_lbl}" }
                                }
                                text {
                                    x: "{x:.1}",
                                    y: "{lbl_y}",
                                    text_anchor: "middle",
                                    fill: "var(--av-text-muted)",
                                    class: "av-chart__axis",
                                    "{datum.label}"
                                }
                            }
                        }
                    }
                }
            }
            {chart_legend(legend_entries, active_idx, selected_idx, false)}
        }
    }
}

#[component]
pub fn DonutChart(
    title: String,
    description: String,
    data: Vec<ChartDatumData>,
    center_label: Option<String>,
    #[props(default)] unit: String,
) -> Element {
    let selected_idx = use_signal(|| None::<usize>);
    let active_idx = selected_idx().filter(|&i| i < data.len());

    let desc_text = if description.trim().is_empty() {
        format!("Donut chart showing {title}")
    } else {
        description.clone()
    };

    let total: f64 = data.iter().map(|d| sanitize_non_negative(d.value)).sum();

    if data.is_empty() || total <= 0.0 {
        return rsx! {
            figure { class: "av-chart av-chart--donut",
                div { class: "av-chart__header",
                    h3 { class: "av-chart__title", "{title}" }
                    p { class: "av-chart__desc", "{desc_text}" }
                }
                svg {
                    class: "av-chart__svg av-chart__svg--empty",
                    view_box: "0 0 200 200",
                    role: "img",
                    "aria-label": "{title}: No data available",
                    title { "{title}" }
                    desc { "{desc_text}" }
                    circle {
                        cx: "100",
                        cy: "100",
                        r: "68",
                        fill: "none",
                        stroke: "var(--av-border)",
                        stroke_width: "22",
                    }
                    text {
                        x: "100",
                        y: "104",
                        text_anchor: "middle",
                        fill: "var(--av-text-muted)",
                        class: "av-chart__empty-text",
                        "No data"
                    }
                }
                div { class: "av-empty-state", "No chart data available." }
            }
        };
    }

    let radius = 68.0_f64;
    let circumference = 2.0 * std::f64::consts::PI * radius;
    let mut offset = 0.0_f64;
    let mut slice_offsets = Vec::with_capacity(data.len());
    for d in &data {
        let seg_len = (sanitize_non_negative(d.value) / total) * circumference;
        slice_offsets.push((seg_len, offset));
        offset += seg_len;
    }

    let center_text = active_idx
        .and_then(|idx| data.get(idx))
        .map(|d| format!("{}{}", format_number(d.value), unit))
        .or_else(|| center_label.clone().filter(|c| !c.trim().is_empty()))
        .unwrap_or_else(|| format!("{}{}", format_number(total), unit));

    let readout = active_idx
        .and_then(|idx| data.get(idx))
        .map(|d| {
            let val = sanitize_non_negative(d.value);
            let pct = (val / total) * 100.0;
            format!("{}: {}{} ({pct:.0}%)", d.label, format_number(val), unit)
        })
        .unwrap_or_else(|| format!("All segments: {center_text}"));

    let legend_entries: Vec<(String, String, String)> = data
        .iter()
        .enumerate()
        .map(|(i, d)| {
            let val = sanitize_non_negative(d.value);
            let pct = (val / total) * 100.0;
            (
                d.label.clone(),
                resolve_color(d.color.as_deref(), i),
                format!("{}{} ({pct:.0}%)", format_number(val), unit),
            )
        })
        .collect();

    rsx! {
        figure { class: "av-chart av-chart--donut",
            div { class: "av-chart__header",
                div { class: "av-chart__title-row",
                    h3 { class: "av-chart__title", "{title}" }
                    span { class: "av-chart__readout av-tabular", role: "status", "aria-live": "polite", "{readout}" }
                }
                p { class: "av-chart__desc", "{desc_text}" }
            }
            div { class: "av-chart__donut-layout",
                svg {
                    class: "av-chart__svg av-chart__svg--donut",
                    view_box: "0 0 200 200",
                    role: "group",
                    "aria-label": "{title}",
                    title { "{title}" }
                    desc { "{desc_text}" }
                    circle {
                        cx: "100",
                        cy: "100",
                        r: "68",
                        fill: "none",
                        stroke: "var(--av-surface-muted)",
                        stroke_width: "22",
                    }
                    for (i, datum) in data.iter().enumerate() {
                        {
                            let (seg_len, seg_offset) = slice_offsets[i];
                            let val = sanitize_non_negative(datum.value);
                            let pct = (val / total) * 100.0;
                            let fill = resolve_color(datum.color.as_deref(), i);
                            let is_selected = active_idx == Some(i);
                            let cls = if is_selected { "av-chart__slice is-selected" } else { "av-chart__slice" };
                            let sw = if is_selected { "26" } else { "22" };
                            let dash = format!("{seg_len:.2} {circumference:.2}");
                            let dash_off = if seg_offset.abs() < 1e-9 {
                                "0.00".to_string()
                            } else {
                                format!("{:.2}", -seg_offset)
                            };
                            let aria_lbl = format!("{}: {}{} ({pct:.0}%)", datum.label, format_number(val), unit);
                            rsx! {
                                circle {
                                    class: "{cls}",
                                    cx: "100",
                                    cy: "100",
                                    r: "68",
                                    fill: "none",
                                    stroke: "{fill}",
                                    stroke_width: "{sw}",
                                    stroke_dasharray: "{dash}",
                                    stroke_dashoffset: "{dash_off}",
                                    transform: "rotate(-90 100 100)",
                                    tabindex: "0",
                                    role: "button",
                                    "aria-label": "{aria_lbl}",
                                    "aria-pressed": "{is_selected}",
                                    onclick: move |_| toggle_selection(selected_idx, i),
                                    onkeydown: move |evt| toggle_on_key(evt, selected_idx, i),
                                    title { "{aria_lbl}" }
                                }
                            }
                        }
                    }
                    text {
                        x: "100",
                        y: "105",
                        text_anchor: "middle",
                        fill: "var(--av-text)",
                        class: "av-chart__center av-tabular",
                        "{center_text}"
                    }
                }
                {chart_legend(legend_entries, active_idx, selected_idx, true)}
            }
        }
    }
}
