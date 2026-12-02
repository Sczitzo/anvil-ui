//! Accessible calendar date picker with WAI-ARIA 1.2 grid rows, min/max bounds, and keyboard navigation.

use super::{Button, ButtonSize, ButtonVariant};
use dioxus::prelude::*;
use std::rc::Rc;

fn dp_clamp_year(year: i32) -> i32 {
    year.clamp(1, 9999)
}

fn dp_is_leap_year(year: i32) -> bool {
    let y = dp_clamp_year(year);
    (y % 4 == 0 && y % 100 != 0) || (y % 400 == 0)
}

fn dp_days_in_month(year: i32, month: u8) -> u8 {
    let y = dp_clamp_year(year);
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if dp_is_leap_year(y) {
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
    let clamped_month = month.clamp(1, 12);
    let mut y = dp_clamp_year(year);
    if clamped_month < 3 {
        y -= 1;
    }
    let m = (clamped_month - 1) as usize;
    let d = day.clamp(1, 31) as i32;
    (y + y / 4 - y / 100 + y / 400 + T[m] + d).rem_euclid(7) as u8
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

fn dp_format_iso(year: i32, month: u8, day: u8) -> String {
    let y = dp_clamp_year(year);
    let m = month.clamp(1, 12);
    let d = day.clamp(1, dp_days_in_month(y, m));
    format!("{y:04}-{m:02}-{d:02}")
}

fn dp_is_valid_iso(s: &str) -> bool {
    let b = s.as_bytes();
    b.len() == 10
        && b[4] == b'-'
        && b[7] == b'-'
        && b[..4].iter().all(u8::is_ascii_digit)
        && b[5..7].iter().all(u8::is_ascii_digit)
        && b[8..10].iter().all(u8::is_ascii_digit)
}

fn dp_is_disabled(
    iso: &str,
    disabled_dates: &[String],
    min_date: Option<&str>,
    max_date: Option<&str>,
) -> bool {
    if disabled_dates.iter().any(|d| d.trim() == iso) {
        return true;
    }
    if let Some(min) = min_date.map(str::trim).filter(|s| dp_is_valid_iso(s)) {
        if iso < min {
            return true;
        }
    }
    if let Some(max) = max_date.map(str::trim).filter(|s| dp_is_valid_iso(s)) {
        if iso > max {
            return true;
        }
    }
    false
}

fn dp_step_days(mut year: i32, mut month: u8, mut day: u8, delta: i32) -> Option<(i32, u8, u8)> {
    year = dp_clamp_year(year);
    month = month.clamp(1, 12);
    day = day.clamp(1, dp_days_in_month(year, month));

    if delta > 0 {
        for _ in 0..delta {
            let dim = dp_days_in_month(year, month);
            if day < dim {
                day += 1;
            } else if month < 12 {
                month += 1;
                day = 1;
            } else if year < 9999 {
                year += 1;
                month = 1;
                day = 1;
            } else {
                return None;
            }
        }
    } else if delta < 0 {
        for _ in 0..(-delta) {
            if day > 1 {
                day -= 1;
            } else if month > 1 {
                month -= 1;
                day = dp_days_in_month(year, month);
            } else if year > 1 {
                year -= 1;
                month = 12;
                day = 31;
            } else {
                return None;
            }
        }
    }
    Some((year, month, day))
}

fn dp_find_next_enabled(
    year: i32,
    month: u8,
    day: u8,
    delta: i32,
    disabled_dates: &[String],
    min_date: Option<&str>,
    max_date: Option<&str>,
) -> Option<(i32, u8, u8)> {
    let (mut cy, mut cm, mut cd) = (year, month, day);
    for _ in 0..366 {
        let (ny, nm, nd) = dp_step_days(cy, cm, cd, delta)?;
        let iso = dp_format_iso(ny, nm, nd);
        if !dp_is_disabled(&iso, disabled_dates, min_date, max_date) {
            return Some((ny, nm, nd));
        }
        cy = ny;
        cm = nm;
        cd = nd;
    }
    None
}

fn dp_find_boundary_enabled(
    year: i32,
    month: u8,
    from_end: bool,
    disabled_dates: &[String],
    min_date: Option<&str>,
    max_date: Option<&str>,
) -> Option<u8> {
    let total = dp_days_in_month(year, month);
    if from_end {
        (1..=total).rev().find(|&d| {
            let iso = dp_format_iso(year, month, d);
            !dp_is_disabled(&iso, disabled_dates, min_date, max_date)
        })
    } else {
        (1..=total).find(|&d| {
            let iso = dp_format_iso(year, month, d);
            !dp_is_disabled(&iso, disabled_dates, min_date, max_date)
        })
    }
}

fn dp_ensure_enabled_focus(
    year: i32,
    month: u8,
    preferred: u8,
    disabled_dates: &[String],
    min_date: Option<&str>,
    max_date: Option<&str>,
) -> Option<u8> {
    let total = dp_days_in_month(year, month);
    let clamped = preferred.clamp(1, total);
    if !dp_is_disabled(
        &dp_format_iso(year, month, clamped),
        disabled_dates,
        min_date,
        max_date,
    ) {
        return Some(clamped);
    }
    for offset in 1..total {
        if clamped + offset <= total
            && !dp_is_disabled(
                &dp_format_iso(year, month, clamped + offset),
                disabled_dates,
                min_date,
                max_date,
            )
        {
            return Some(clamped + offset);
        }
        if clamped > offset
            && !dp_is_disabled(
                &dp_format_iso(year, month, clamped - offset),
                disabled_dates,
                min_date,
                max_date,
            )
        {
            return Some(clamped - offset);
        }
    }
    None
}

#[component]
pub fn DatePicker(
    #[props(default = "dx-datepicker".to_string())] id_prefix: String,
    #[props(default = "Target release date".to_string())] label: String,
    #[props(default = 2026i32)] initial_year: i32,
    #[props(default = 12u8)] initial_month: u8,
    #[props(default = Some("2026-12-15".to_string()))] initial_selected: Option<String>,
    #[props(default)] disabled_dates: Vec<String>,
    #[props(default)] min_date: Option<String>,
    #[props(default)] max_date: Option<String>,
    onselect: Option<EventHandler<String>>,
) -> Element {
    let mut year = use_signal(move || dp_clamp_year(initial_year));
    let mut month = use_signal(move || initial_month.clamp(1, 12));
    let mut selected = use_signal(move || initial_selected);
    let mut focused_day = use_signal(|| 1u8);
    let mut pending_focus = use_signal(|| false);
    let mut mounted_days = use_signal(|| vec![None::<Rc<MountedData>>; 31]);

    let cur_year = dp_clamp_year(year());
    let cur_month = month().clamp(1, 12);
    let m_name = dp_month_name(cur_month);
    let total_days = dp_days_in_month(cur_year, cur_month);
    let leading_blanks = dp_weekday_sunday0(cur_year, cur_month, 1);

    let active_focus = dp_ensure_enabled_focus(
        cur_year,
        cur_month,
        focused_day(),
        &disabled_dates,
        min_date.as_deref(),
        max_date.as_deref(),
    );
    let selected_readout = selected().unwrap_or_else(|| "None".to_string());

    let total_cells = (leading_blanks as usize + total_days as usize).div_ceil(7) * 7;
    let mut weeks: Vec<Vec<Option<u8>>> = Vec::with_capacity(total_cells / 7);
    let mut row: Vec<Option<u8>> = Vec::with_capacity(7);
    for idx in 0..total_cells {
        let day_num = idx as i32 - leading_blanks as i32 + 1;
        if day_num >= 1 && day_num <= total_days as i32 {
            row.push(Some(day_num as u8));
        } else {
            row.push(None);
        }
        if row.len() == 7 {
            weeks.push(std::mem::take(&mut row));
        }
    }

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
                        disabled: cur_year <= 1 && cur_month <= 1,
                        onclick: {
                            let disabled_nav = disabled_dates.clone();
                            let min_nav = min_date.clone();
                            let max_nav = max_date.clone();
                            move |_| {
                                let (ny, nm) = if cur_month == 1 {
                                    ((cur_year - 1).max(1), 12)
                                } else {
                                    (cur_year, cur_month - 1)
                                };
                                year.set(ny);
                                month.set(nm);
                                if let Some(next_day) = dp_ensure_enabled_focus(
                                    ny,
                                    nm,
                                    focused_day(),
                                    &disabled_nav,
                                    min_nav.as_deref(),
                                    max_nav.as_deref(),
                                ) {
                                    focused_day.set(next_day);
                                }
                            }
                        },
                        "Prev"
                    }
                    Button {
                        variant: ButtonVariant::Outline,
                        size: ButtonSize::Sm,
                        disabled: cur_year >= 9999 && cur_month >= 12,
                        onclick: {
                            let disabled_nav = disabled_dates.clone();
                            let min_nav = min_date.clone();
                            let max_nav = max_date.clone();
                            move |_| {
                                let (ny, nm) = if cur_month == 12 {
                                    ((cur_year + 1).min(9999), 1)
                                } else {
                                    (cur_year, cur_month + 1)
                                };
                                year.set(ny);
                                month.set(nm);
                                if let Some(next_day) = dp_ensure_enabled_focus(
                                    ny,
                                    nm,
                                    focused_day(),
                                    &disabled_nav,
                                    min_nav.as_deref(),
                                    max_nav.as_deref(),
                                ) {
                                    focused_day.set(next_day);
                                }
                            }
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
                for (w_idx, week) in weeks.into_iter().enumerate() {
                    div { key: "week-{cur_year}-{cur_month}-{w_idx}", class: "av-datepicker__row", role: "row",
                        for (c_idx, cell_day) in week.into_iter().enumerate() {
                            if let Some(day) = cell_day {
                                {
                                    let iso = dp_format_iso(cur_year, cur_month, day);
                                    let is_selected = selected().as_deref() == Some(iso.as_str());
                                    let is_disabled = dp_is_disabled(
                                        &iso,
                                        &disabled_dates,
                                        min_date.as_deref(),
                                        max_date.as_deref(),
                                    );
                                    let iso_click = iso.clone();
                                    let day_idx = (day - 1) as usize;
                                    let disabled_keys = disabled_dates.clone();
                                    let min_keys = min_date.clone();
                                    let max_keys = max_date.clone();
                                    let is_tab_stop = !is_disabled && active_focus == Some(day);
                                    rsx! {
                                        div {
                                            key: "{iso}",
                                            class: "av-datepicker__cell",
                                            role: "gridcell",
                                            "aria-selected": "{is_selected}",
                                            "aria-disabled": if is_disabled { "true" },
                                            button {
                                                r#type: "button",
                                                class: "av-datepicker__day av-tabular",
                                                "data-date": "{iso}",
                                                "aria-label": "{m_name} {day}, {cur_year}",
                                                "aria-selected": "{is_selected}",
                                                disabled: is_disabled,
                                                tabindex: if is_tab_stop { "0" } else { "-1" },
                                                onmounted: move |evt| {
                                                    let data = evt.data();
                                                    {
                                                        let mut list = mounted_days.write();
                                                        if list.len() > day_idx {
                                                            list[day_idx] = Some(data.clone());
                                                        }
                                                    }
                                                    if pending_focus() && is_tab_stop {
                                                        pending_focus.set(false);
                                                        spawn(async move {
                                                            let _ = data.set_focus(true).await;
                                                        });
                                                    }
                                                },
                                                onclick: move |_| {
                                                    if is_disabled {
                                                        return;
                                                    }
                                                    focused_day.set(day);
                                                    selected.set(Some(iso_click.clone()));
                                                    if let Some(cb) = &onselect {
                                                        cb.call(iso_click.clone());
                                                    }
                                                },
                                                onkeydown: move |evt: KeyboardEvent| {
                                                    let target = match evt.key() {
                                                        Key::ArrowRight => dp_find_next_enabled(
                                                            cur_year,
                                                            cur_month,
                                                            day,
                                                            1,
                                                            &disabled_keys,
                                                            min_keys.as_deref(),
                                                            max_keys.as_deref(),
                                                        ),
                                                        Key::ArrowLeft => dp_find_next_enabled(
                                                            cur_year,
                                                            cur_month,
                                                            day,
                                                            -1,
                                                            &disabled_keys,
                                                            min_keys.as_deref(),
                                                            max_keys.as_deref(),
                                                        ),
                                                        Key::ArrowDown => dp_find_next_enabled(
                                                            cur_year,
                                                            cur_month,
                                                            day,
                                                            7,
                                                            &disabled_keys,
                                                            min_keys.as_deref(),
                                                            max_keys.as_deref(),
                                                        ),
                                                        Key::ArrowUp => dp_find_next_enabled(
                                                            cur_year,
                                                            cur_month,
                                                            day,
                                                            -7,
                                                            &disabled_keys,
                                                            min_keys.as_deref(),
                                                            max_keys.as_deref(),
                                                        ),
                                                        Key::Home => dp_find_boundary_enabled(
                                                            cur_year,
                                                            cur_month,
                                                            false,
                                                            &disabled_keys,
                                                            min_keys.as_deref(),
                                                            max_keys.as_deref(),
                                                        )
                                                        .map(|d| (cur_year, cur_month, d)),
                                                        Key::End => dp_find_boundary_enabled(
                                                            cur_year,
                                                            cur_month,
                                                            true,
                                                            &disabled_keys,
                                                            min_keys.as_deref(),
                                                            max_keys.as_deref(),
                                                        )
                                                        .map(|d| (cur_year, cur_month, d)),
                                                        _ => None,
                                                    };
                                                    if let Some((ny, nm, nd)) = target {
                                                        evt.prevent_default();
                                                        focused_day.set(nd);
                                                        if ny != cur_year || nm != cur_month {
                                                            pending_focus.set(true);
                                                            year.set(ny);
                                                            month.set(nm);
                                                        } else if let Some(Some(el)) = mounted_days.read().get((nd - 1) as usize).cloned() {
                                                            spawn(async move {
                                                                let _ = el.set_focus(true).await;
                                                            });
                                                        }
                                                    } else if matches!(
                                                        evt.key(),
                                                        Key::ArrowRight
                                                            | Key::ArrowLeft
                                                            | Key::ArrowDown
                                                            | Key::ArrowUp
                                                            | Key::Home
                                                            | Key::End
                                                    ) {
                                                        evt.prevent_default();
                                                    }
                                                },
                                                "{day}"
                                            }
                                        }
                                    }
                                }
                            } else {
                                div {
                                    key: "blank-{cur_year}-{cur_month}-{w_idx}-{c_idx}",
                                    class: "av-datepicker__cell",
                                    role: "gridcell",
                                    "aria-disabled": "true",
                                    span { class: "av-datepicker__day av-datepicker__day--empty", "aria-hidden": "true" }
                                }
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
