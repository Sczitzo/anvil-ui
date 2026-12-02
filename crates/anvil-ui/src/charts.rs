//! Accessible, zero-dependency SSR SVG chart renderers (`BarChart`, `LineChart`, `DonutChart`).
//!
//! All colors use `var(--av-*)` CSS custom properties so charts automatically adapt across
//! Forge, Vellum, and Obsidian themes in both light and dark modes. All text fields are escaped
//! via [`crate::escape::escape_html`].

use super::escape::escape_html;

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
    let clean = sanitize_value(v);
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
    match color {
        Some(c) if is_valid_css_color(c) => c.to_string(),
        _ => default_token(index).to_string(),
    }
}

fn render_empty_cartesian(kind: &str, title_esc: &str, desc_esc: &str) -> String {
    format!(
        "<figure class=\"av-chart av-chart--{kind}\"><div class=\"av-chart__header\"><h3 class=\"av-chart__title\">{title_esc}</h3><p class=\"av-chart__desc\">{desc_esc}</p></div><svg class=\"av-chart__svg av-chart__svg--empty\" viewBox=\"0 0 520 180\" role=\"img\" aria-label=\"{title_esc}: No data available\"><title>{title_esc}</title><desc>{desc_esc}</desc><rect x=\"1\" y=\"1\" width=\"518\" height=\"178\" rx=\"8\" fill=\"var(--av-surface-muted)\" stroke=\"var(--av-border)\" /><text x=\"260\" y=\"94\" text-anchor=\"middle\" fill=\"var(--av-text-muted)\" class=\"av-chart__empty-text\">No chart data available.</text></svg><div class=\"av-empty-state\">No chart data available.</div></figure>"
    )
}

fn render_cartesian_grid(
    width: f64,
    pad_left: f64,
    pad_right: f64,
    pad_top: f64,
    plot_h: f64,
    max_val: f64,
    unit_esc: &str,
) -> String {
    let mut grid_svg = String::new();
    for step in 0..=4 {
        let ratio = step as f64 / 4.0;
        let y = pad_top + plot_h * (1.0 - ratio);
        let tick_val = format_number(max_val * ratio);
        grid_svg.push_str(&format!(
            "<line x1=\"{pad_left:.1}\" y1=\"{y:.1}\" x2=\"{:.1}\" y2=\"{y:.1}\" stroke=\"var(--av-border)\" stroke-width=\"1\" />",
            width - pad_right
        ));
        grid_svg.push_str(&format!(
            "<text x=\"{:.1}\" y=\"{:.1}\" text-anchor=\"end\" fill=\"var(--av-text-muted)\" class=\"av-chart__axis av-tabular\">{tick_val}{unit_esc}</text>",
            pad_left - 8.0,
            y + 4.0
        ));
    }
    grid_svg
}

/// Single data point rendered by `BarChart`, `LineChart`, and `DonutChart`.
#[derive(Debug, Clone, PartialEq)]
pub struct ChartDatum {
    pub label: String,
    pub value: f64,
    pub color: Option<String>,
}

impl ChartDatum {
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

/// Accessible vertical bar chart rendered as themed inline SVG.
#[derive(Debug, Clone)]
pub struct BarChart {
    pub title: String,
    pub description: String,
    pub data: Vec<ChartDatum>,
    pub unit: String,
}

impl BarChart {
    pub fn new(title: impl Into<String>, data: Vec<ChartDatum>) -> Self {
        Self {
            title: title.into(),
            description: String::new(),
            data,
            unit: String::new(),
        }
    }

    pub fn description(mut self, description: impl Into<String>) -> Self {
        self.description = description.into();
        self
    }

    pub fn unit(mut self, unit: impl Into<String>) -> Self {
        self.unit = unit.into();
        self
    }

    pub fn render(&self) -> String {
        let title_esc = escape_html(&self.title);
        let desc_text = if self.description.trim().is_empty() {
            format!("Bar chart showing {}", self.title)
        } else {
            self.description.clone()
        };
        let desc_esc = escape_html(&desc_text);
        let unit_esc = escape_html(&self.unit);

        if self.data.is_empty() {
            return render_empty_cartesian("bar", &title_esc, &desc_esc);
        }

        let width = 520.0_f64;
        let height = 240.0_f64;
        let pad_left = 48.0_f64;
        let pad_right = 18.0_f64;
        let pad_top = 18.0_f64;
        let pad_bottom = 42.0_f64;
        let plot_w = width - pad_left - pad_right;
        let plot_h = height - pad_top - pad_bottom;

        let max_val = self
            .data
            .iter()
            .map(|d| sanitize_non_negative(d.value))
            .fold(0.0_f64, f64::max)
            .max(1.0);

        let grid_svg = render_cartesian_grid(
            width, pad_left, pad_right, pad_top, plot_h, max_val, &unit_esc,
        );

        let count = self.data.len() as f64;
        let slot_w = plot_w / count;
        let bar_w = (slot_w * 0.58).clamp(12.0, 56.0);
        let mut bars_svg = String::new();
        let mut legend_items = String::new();

        for (i, datum) in self.data.iter().enumerate() {
            let val = sanitize_non_negative(datum.value);
            let bar_h = (val / max_val) * plot_h;
            let x = pad_left + slot_w * (i as f64) + (slot_w - bar_w) / 2.0;
            let y = pad_top + plot_h - bar_h;
            let cx = x + bar_w / 2.0;
            let label_esc = escape_html(&datum.label);
            let val_str = format_number(val);
            let fill = resolve_color(datum.color.as_deref(), i);

            bars_svg.push_str(&format!(
                "<g class=\"av-chart__item\"><rect class=\"av-chart__bar\" x=\"{x:.1}\" y=\"{y:.1}\" width=\"{bar_w:.1}\" height=\"{bar_h:.1}\" rx=\"4\" fill=\"{fill}\"><title>{label_esc}: {val_str}{unit_esc}</title></rect><text x=\"{cx:.1}\" y=\"{:.1}\" text-anchor=\"middle\" fill=\"var(--av-text)\" class=\"av-chart__val av-tabular\">{val_str}{unit_esc}</text><text x=\"{cx:.1}\" y=\"{:.1}\" text-anchor=\"middle\" fill=\"var(--av-text-muted)\" class=\"av-chart__axis\">{label_esc}</text></g>",
                (y - 6.0).max(12.0),
                height - 14.0
            ));

            legend_items.push_str(&format!(
                "<li class=\"av-chart__legend-item\"><span class=\"av-chart__swatch\" style=\"background-color: {fill};\" aria-hidden=\"true\"></span><span class=\"av-chart__legend-label\">{label_esc}</span><span class=\"av-chart__legend-val av-tabular\">{val_str}{unit_esc}</span></li>"
            ));
        }

        format!(
            "<figure class=\"av-chart av-chart--bar\"><div class=\"av-chart__header\"><h3 class=\"av-chart__title\">{title_esc}</h3><p class=\"av-chart__desc\">{desc_esc}</p></div><svg class=\"av-chart__svg\" viewBox=\"0 0 520 240\" role=\"img\" aria-label=\"{title_esc}\"><title>{title_esc}</title><desc>{desc_esc}</desc>{grid_svg}{bars_svg}</svg><ul class=\"av-chart__legend\">{legend_items}</ul></figure>"
        )
    }
}

/// Accessible line chart rendered as themed inline SVG.
#[derive(Debug, Clone)]
pub struct LineChart {
    pub title: String,
    pub description: String,
    pub data: Vec<ChartDatum>,
    pub unit: String,
    pub stroke_token: Option<String>,
}

impl LineChart {
    pub fn new(title: impl Into<String>, data: Vec<ChartDatum>) -> Self {
        Self {
            title: title.into(),
            description: String::new(),
            data,
            unit: String::new(),
            stroke_token: None,
        }
    }

    pub fn description(mut self, description: impl Into<String>) -> Self {
        self.description = description.into();
        self
    }

    pub fn unit(mut self, unit: impl Into<String>) -> Self {
        self.unit = unit.into();
        self
    }

    pub fn stroke_token(mut self, token: impl Into<String>) -> Self {
        self.stroke_token = Some(token.into());
        self
    }

    pub fn render(&self) -> String {
        let title_esc = escape_html(&self.title);
        let desc_text = if self.description.trim().is_empty() {
            format!("Line chart showing {}", self.title)
        } else {
            self.description.clone()
        };
        let desc_esc = escape_html(&desc_text);
        let unit_esc = escape_html(&self.unit);

        if self.data.is_empty() {
            return render_empty_cartesian("line", &title_esc, &desc_esc);
        }

        let width = 520.0_f64;
        let height = 240.0_f64;
        let pad_left = 48.0_f64;
        let pad_right = 24.0_f64;
        let pad_top = 20.0_f64;
        let pad_bottom = 42.0_f64;
        let plot_w = width - pad_left - pad_right;
        let plot_h = height - pad_top - pad_bottom;

        let max_val = self
            .data
            .iter()
            .map(|d| sanitize_non_negative(d.value))
            .fold(0.0_f64, f64::max)
            .max(1.0);

        let grid_svg = render_cartesian_grid(
            width, pad_left, pad_right, pad_top, plot_h, max_val, &unit_esc,
        );

        let stroke = resolve_color(self.stroke_token.as_deref(), 0);
        let n = self.data.len();
        let mut points_attr = String::new();
        let mut dots_svg = String::new();
        let mut legend_items = String::new();

        for (i, datum) in self.data.iter().enumerate() {
            let val = sanitize_non_negative(datum.value);
            let x = if n == 1 {
                pad_left + plot_w / 2.0
            } else {
                pad_left + plot_w * (i as f64) / ((n - 1) as f64)
            };
            let y = pad_top + plot_h - (val / max_val) * plot_h;
            if !points_attr.is_empty() {
                points_attr.push(' ');
            }
            points_attr.push_str(&format!("{x:.1},{y:.1}"));

            let label_esc = escape_html(&datum.label);
            let val_str = format_number(val);
            let dot_color = resolve_color(datum.color.as_deref(), 0);

            dots_svg.push_str(&format!(
                "<g class=\"av-chart__item\"><circle class=\"av-chart__point\" cx=\"{x:.1}\" cy=\"{y:.1}\" r=\"4.5\" fill=\"var(--av-surface)\" stroke=\"{dot_color}\" stroke-width=\"2.5\"><title>{label_esc}: {val_str}{unit_esc}</title></circle><text x=\"{x:.1}\" y=\"{:.1}\" text-anchor=\"middle\" fill=\"var(--av-text-muted)\" class=\"av-chart__axis\">{label_esc}</text></g>",
                height - 14.0
            ));

            legend_items.push_str(&format!(
                "<li class=\"av-chart__legend-item\"><span class=\"av-chart__swatch\" style=\"background-color: {dot_color};\" aria-hidden=\"true\"></span><span class=\"av-chart__legend-label\">{label_esc}</span><span class=\"av-chart__legend-val av-tabular\">{val_str}{unit_esc}</span></li>"
            ));
        }

        let polyline_svg = if n > 1 {
            format!(
                "<polyline fill=\"none\" stroke=\"{stroke}\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" points=\"{points_attr}\" />"
            )
        } else {
            String::new()
        };

        format!(
            "<figure class=\"av-chart av-chart--line\"><div class=\"av-chart__header\"><h3 class=\"av-chart__title\">{title_esc}</h3><p class=\"av-chart__desc\">{desc_esc}</p></div><svg class=\"av-chart__svg\" viewBox=\"0 0 520 240\" role=\"img\" aria-label=\"{title_esc}\"><title>{title_esc}</title><desc>{desc_esc}</desc>{grid_svg}{polyline_svg}{dots_svg}</svg><ul class=\"av-chart__legend\">{legend_items}</ul></figure>"
        )
    }
}

/// Accessible donut chart rendered with SVG stroke-dasharray segments and legend.
#[derive(Debug, Clone)]
pub struct DonutChart {
    pub title: String,
    pub description: String,
    pub data: Vec<ChartDatum>,
    pub center_label: Option<String>,
    pub unit: String,
}

impl DonutChart {
    pub fn new(title: impl Into<String>, data: Vec<ChartDatum>) -> Self {
        Self {
            title: title.into(),
            description: String::new(),
            data,
            center_label: None,
            unit: String::new(),
        }
    }

    pub fn description(mut self, description: impl Into<String>) -> Self {
        self.description = description.into();
        self
    }

    pub fn center_label(mut self, label: impl Into<String>) -> Self {
        self.center_label = Some(label.into());
        self
    }

    pub fn unit(mut self, unit: impl Into<String>) -> Self {
        self.unit = unit.into();
        self
    }

    pub fn render(&self) -> String {
        let title_esc = escape_html(&self.title);
        let desc_text = if self.description.trim().is_empty() {
            format!("Donut chart showing {}", self.title)
        } else {
            self.description.clone()
        };
        let desc_esc = escape_html(&desc_text);
        let unit_esc = escape_html(&self.unit);

        let total: f64 = self
            .data
            .iter()
            .map(|d| sanitize_non_negative(d.value))
            .sum();

        if self.data.is_empty() || total <= 0.0 {
            return format!(
                "<figure class=\"av-chart av-chart--donut\"><div class=\"av-chart__header\"><h3 class=\"av-chart__title\">{title_esc}</h3><p class=\"av-chart__desc\">{desc_esc}</p></div><svg class=\"av-chart__svg av-chart__svg--empty\" viewBox=\"0 0 200 200\" role=\"img\" aria-label=\"{title_esc}: No data available\"><title>{title_esc}</title><desc>{desc_esc}</desc><circle cx=\"100\" cy=\"100\" r=\"68\" fill=\"none\" stroke=\"var(--av-border)\" stroke-width=\"22\" /><text x=\"100\" y=\"104\" text-anchor=\"middle\" fill=\"var(--av-text-muted)\" class=\"av-chart__empty-text\">No data</text></svg><div class=\"av-empty-state\">No chart data available.</div></figure>"
            );
        }

        let radius = 68.0_f64;
        let circumference = 2.0 * std::f64::consts::PI * radius;
        let mut offset = 0.0_f64;
        let mut slices_svg = String::new();
        let mut legend_items = String::new();

        for (i, datum) in self.data.iter().enumerate() {
            let val = sanitize_non_negative(datum.value);
            let frac = val / total;
            let seg_len = frac * circumference;
            let pct = frac * 100.0;
            let fill = resolve_color(datum.color.as_deref(), i);
            let label_esc = escape_html(&datum.label);
            let val_str = format_number(val);
            let pct_str = format!("{pct:.0}%");
            let dash_offset = if offset == 0.0 { 0.0 } else { -offset };

            slices_svg.push_str(&format!(
                "<circle class=\"av-chart__slice\" cx=\"100\" cy=\"100\" r=\"{radius:.1}\" fill=\"none\" stroke=\"{fill}\" stroke-width=\"22\" stroke-dasharray=\"{seg_len:.2} {circumference:.2}\" stroke-dashoffset=\"{dash_offset:.2}\" transform=\"rotate(-90 100 100)\"><title>{label_esc}: {val_str}{unit_esc} ({pct_str})</title></circle>",
            ));
            offset += seg_len;

            legend_items.push_str(&format!(
                "<li class=\"av-chart__legend-item\"><span class=\"av-chart__swatch\" style=\"background-color: {fill};\" aria-hidden=\"true\"></span><span class=\"av-chart__legend-label\">{label_esc}</span><span class=\"av-chart__legend-val av-tabular\">{val_str}{unit_esc} ({pct_str})</span></li>"
            ));
        }

        let center_text = match &self.center_label {
            Some(c) if !c.trim().is_empty() => escape_html(c),
            _ => format!("{}{unit_esc}", format_number(total)),
        };

        format!(
            "<figure class=\"av-chart av-chart--donut\"><div class=\"av-chart__header\"><h3 class=\"av-chart__title\">{title_esc}</h3><p class=\"av-chart__desc\">{desc_esc}</p></div><div class=\"av-chart__donut-layout\"><svg class=\"av-chart__svg av-chart__svg--donut\" viewBox=\"0 0 200 200\" role=\"img\" aria-label=\"{title_esc}\"><title>{title_esc}</title><desc>{desc_esc}</desc><circle cx=\"100\" cy=\"100\" r=\"{radius:.1}\" fill=\"none\" stroke=\"var(--av-surface-muted)\" stroke-width=\"22\" />{slices_svg}<text x=\"100\" y=\"105\" text-anchor=\"middle\" fill=\"var(--av-text)\" class=\"av-chart__center av-tabular\">{center_text}</text></svg><ul class=\"av-chart__legend\">{legend_items}</ul></div></figure>"
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn renders_bar_line_donut_with_tokens_and_aria() {
        let sample = vec![
            ChartDatum::new("Forge", 42.0),
            ChartDatum::new("Vellum", 28.0).color("var(--av-accent)"),
            ChartDatum::new("Obsidian", 30.0),
        ];

        let bar = BarChart::new("Theme Usage", sample.clone())
            .description("Preset distribution")
            .unit("%")
            .render();
        assert!(bar.contains("role=\"img\""));
        assert!(bar.contains("<title>Theme Usage</title>"));
        assert!(bar.contains("<desc>Preset distribution</desc>"));
        assert!(bar.contains("var(--av-primary)"));
        assert!(bar.contains("var(--av-accent)"));
        assert!(bar.contains("av-tabular"));
        assert!(!bar.contains('#'));

        let line = LineChart::new("Build Latency", sample.clone())
            .description("Milliseconds per check")
            .unit("ms")
            .render();
        assert!(line.contains("<polyline"));
        assert!(line.contains("<circle"));
        assert!(line.contains("role=\"img\""));
        assert!(line.contains("<title>Build Latency</title>"));
        assert!(!line.contains('#'));

        let donut = DonutChart::new("Bundle Share", sample)
            .description("Asset weight")
            .center_label("100%")
            .render();
        assert!(donut.contains("stroke-dasharray"));
        assert!(donut.contains("100%"));
        assert!(donut.contains("role=\"img\""));
        assert!(!donut.contains('#'));
    }

    #[test]
    fn escapes_xss_in_all_chart_fields() {
        let malicious = vec![
            ChartDatum::new("<script>alert(1)</script>", 10.0)
                .color("var(--av-primary)\" onload=\"alert(1)"),
        ];

        let bar = BarChart::new("<b>Title</b>", malicious.clone())
            .description("<img src=x onerror=alert(1)>")
            .unit("<svg>")
            .render();
        assert!(!bar.contains("<script>"));
        assert!(!bar.contains("<b>Title</b>"));
        assert!(!bar.contains("<img src=x"));
        assert!(bar.contains("&lt;script&gt;alert(1)&lt;/script&gt;"));
        assert!(!bar.contains("onload="));
        assert!(!bar.contains("&quot;"));
        assert!(bar.contains("fill=\"var(--av-primary)\""));

        let line = LineChart::new("<script>x</script>", malicious.clone())
            .description("<svg/onload=alert(1)>")
            .stroke_token("red; behavior: url(x)")
            .render();
        assert!(!line.contains("<script>"));
        assert!(!line.contains("<svg/onload"));
        assert!(!line.contains("behavior:"));
        assert!(!line.contains("&quot; onload="));
        assert!(line.contains("stroke=\"var(--av-primary)\""));

        let donut = DonutChart::new("<script>d</script>", malicious)
            .description("<iframe src=x>")
            .center_label("<em>sum</em>")
            .render();
        assert!(!donut.contains("<script>"));
        assert!(!donut.contains("<iframe"));
        assert!(!donut.contains("<em>sum</em>"));
        assert!(!donut.contains("&quot; onload="));
        assert!(donut.contains("&lt;em&gt;sum&lt;/em&gt;"));
    }

    #[test]
    fn neutralizes_css_injection_and_allows_safe_colors() {
        let payload = "red; background-image: url(https://evil.example/leak)";
        let bar = BarChart::new(
            "Injection Test",
            vec![
                ChartDatum::new("Evil", 10.0).color(payload),
                ChartDatum::new("Var", 20.0).color("var(--av-success)"),
                ChartDatum::new("Hex3", 30.0).color("#0af"),
                ChartDatum::new("Hex8", 40.0).color("#112233cc"),
                ChartDatum::new("Named", 50.0).color("rebeccapurple"),
                ChartDatum::new("BadVar", 60.0).color("var(--av-)"),
                ChartDatum::new("BadFn", 70.0).color("rgb(1, 2, 3)"),
                ChartDatum::new("BadSpace", 80.0).color(" red "),
            ],
        )
        .render();

        assert!(!bar.contains("evil.example"));
        assert!(!bar.contains("background-image"));
        assert!(!bar.contains("rgb("));
        assert!(bar.contains("style=\"background-color: var(--av-primary);\""));
        assert!(bar.contains("style=\"background-color: var(--av-success);\""));
        assert!(bar.contains("style=\"background-color: #0af;\""));
        assert!(bar.contains("style=\"background-color: #112233cc;\""));
        assert!(bar.contains("style=\"background-color: rebeccapurple;\""));
        // BadVar (index 5 -> slot 0), BadFn (index 6 -> slot 1), BadSpace (index 7 -> slot 2)
        assert!(bar.contains("style=\"background-color: var(--av-accent);\""));

        let line = LineChart::new(
            "Line Injection",
            vec![ChartDatum::new("Evil", 10.0).color(payload)],
        )
        .stroke_token(payload)
        .render();
        assert!(!line.contains("evil.example"));
        assert!(!line.contains("background-image"));
        assert!(line.contains("style=\"background-color: var(--av-primary);\""));

        let donut = DonutChart::new(
            "Donut Injection",
            vec![ChartDatum::new("Evil", 10.0).color(payload)],
        )
        .render();
        assert!(!donut.contains("evil.example"));
        assert!(!donut.contains("background-image"));
        assert!(donut.contains("style=\"background-color: var(--av-primary);\""));
    }

    #[test]
    fn clamps_negative_values_consistently_across_geometry_and_labels() {
        let data = vec![
            ChartDatum::new("Neg", -25.0),
            ChartDatum::new("NegZero", -0.0),
            ChartDatum::new("Pos", 50.0),
        ];

        let bar = BarChart::new("Signed Bar", data.clone()).render();
        assert!(bar.contains("height=\"0.0\""));
        assert!(bar.contains("<title>Neg: 0</title>"));
        assert!(bar.contains("<title>NegZero: 0</title>"));
        assert!(bar.contains("<title>Pos: 50</title>"));
        assert!(!bar.contains("-25"));
        assert!(!bar.contains("-0"));

        let line = LineChart::new("Signed Line", data.clone()).render();
        assert!(line.contains("<title>Neg: 0</title>"));
        assert!(line.contains("<title>Pos: 50</title>"));
        assert!(!line.contains("-25"));
        assert!(!line.contains("-0"));

        let donut = DonutChart::new("Signed Donut", data).render();
        assert!(donut.contains("<title>Neg: 0 (0%)</title>"));
        assert!(donut.contains("<title>Pos: 50 (100%)</title>"));
        assert!(!donut.contains("-25"));
        assert!(!donut.contains("-0"));
    }

    #[test]
    fn handles_empty_and_single_and_non_finite_data_cleanly() {
        let bar_empty = BarChart::new("Empty Bar", vec![]).render();
        assert!(bar_empty.contains("av-empty-state"));
        assert!(bar_empty.contains("No chart data available."));
        assert!(!bar_empty.contains("NaN"));

        let line_empty = LineChart::new("Empty Line", vec![]).render();
        assert!(line_empty.contains("av-empty-state"));
        assert!(!line_empty.contains("NaN"));

        let line_one = LineChart::new("Single Point", vec![ChartDatum::new("Only", 12.0)]).render();
        assert!(line_one.contains("<circle"));
        assert!(!line_one.contains("NaN"));

        let donut_empty = DonutChart::new("Empty Donut", vec![]).render();
        assert!(donut_empty.contains("av-empty-state"));
        assert!(!donut_empty.contains("NaN"));

        let donut_zero = DonutChart::new(
            "Zero Donut",
            vec![
                ChartDatum::new("Zero", 0.0),
                ChartDatum::new("Bad", f64::NAN),
            ],
        )
        .render();
        assert!(donut_zero.contains("av-empty-state"));
        assert!(!donut_zero.contains("NaN"));
    }
}
