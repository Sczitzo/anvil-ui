import * as React from "react";
import { Button } from "./button";

export interface DatePickerProps {
  id?: string;
  label?: string;
  value?: string;
  defaultValue?: string;
  minDate?: string;
  maxDate?: string;
  disabledDates?: string[];
  onChange?: (isoDate: string) => void;
}

const WEEKDAY_LABELS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function parseIsoDate(
  iso: string | undefined
): { year: number; month: number; day: number } | null {
  if (!iso) {
    return null;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) {
    return null;
  }
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const d = new Date(Date.UTC(year, month, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function toIsoDate(year: number, monthZeroBased: number, day: number): string {
  const y = String(year).padStart(4, "0");
  const m = String(monthZeroBased + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function DatePicker({
  id = "rx-datepicker",
  label = "Target release date",
  value,
  defaultValue = "2026-12-15",
  minDate,
  maxDate,
  disabledDates,
  onChange,
}: DatePickerProps) {
  const [internalDate, setInternalDate] = React.useState(defaultValue);
  const selectedIso = value !== undefined ? value : internalDate;
  const parsed = parseIsoDate(selectedIso) ?? { year: 2026, month: 11, day: 15 };

  const [viewYear, setViewYear] = React.useState(parsed.year);
  const [viewMonth, setViewMonth] = React.useState(parsed.month);
  const [focusedDay, setFocusedDay] = React.useState(parsed.day);
  const dayRefs = React.useRef<Record<number, HTMLButtonElement | null>>({});
  const pendingFocusRef = React.useRef(false);

  React.useEffect(() => {
    const p = parseIsoDate(value);
    if (p) {
      setViewYear(p.year);
      setViewMonth(p.month);
      setFocusedDay(p.day);
    }
  }, [value]);

  const disabledSet = React.useMemo(
    () => new Set(disabledDates ?? []),
    [disabledDates]
  );

  const isDisabledIso = (iso: string): boolean => {
    if (minDate && iso < minDate) {
      return true;
    }
    if (maxDate && iso > maxDate) {
      return true;
    }
    return disabledSet.has(iso);
  };

  const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();

  const activeFocusableDay = React.useMemo(() => {
    const clamped = Math.max(1, Math.min(daysInMonth, focusedDay));
    if (!isDisabledIso(toIsoDate(viewYear, viewMonth, clamped))) {
      return clamped;
    }
    for (let offset = 1; offset < daysInMonth; offset++) {
      if (
        clamped + offset <= daysInMonth &&
        !isDisabledIso(toIsoDate(viewYear, viewMonth, clamped + offset))
      ) {
        return clamped + offset;
      }
      if (
        clamped - offset >= 1 &&
        !isDisabledIso(toIsoDate(viewYear, viewMonth, clamped - offset))
      ) {
        return clamped - offset;
      }
    }
    return null;
  }, [viewYear, viewMonth, daysInMonth, focusedDay, minDate, maxDate, disabledSet]);

  React.useEffect(() => {
    if (!pendingFocusRef.current) {
      return;
    }
    pendingFocusRef.current = false;
    if (activeFocusableDay !== null) {
      const btn = dayRefs.current[activeFocusableDay];
      if (btn && !btn.disabled) {
        btn.focus();
      }
    }
  }, [viewYear, viewMonth, activeFocusableDay]);

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(viewYear, viewMonth + delta, 1));
    setViewYear(next.getUTCFullYear());
    setViewMonth(next.getUTCMonth());
  };

  const selectDay = (day: number) => {
    const iso = toIsoDate(viewYear, viewMonth, day);
    if (isDisabledIso(iso)) {
      return;
    }
    if (value === undefined) {
      setInternalDate(iso);
    }
    setFocusedDay(day);
    onChange?.(iso);
  };

  const findNextEnabledDate = (
    startYear: number,
    startMonth: number,
    startDay: number,
    deltaDays: number
  ): { year: number; month: number; day: number } | null => {
    const dt = new Date(Date.UTC(startYear, startMonth, startDay));
    for (let i = 0; i < 366; i++) {
      dt.setUTCDate(dt.getUTCDate() + deltaDays);
      const y = dt.getUTCFullYear();
      const m = dt.getUTCMonth();
      const d = dt.getUTCDate();
      if (!isDisabledIso(toIsoDate(y, m, d))) {
        return { year: y, month: m, day: d };
      }
    }
    return null;
  };

  const findBoundaryEnabledDay = (fromEnd: boolean): number | null => {
    if (fromEnd) {
      for (let d = daysInMonth; d >= 1; d--) {
        if (!isDisabledIso(toIsoDate(viewYear, viewMonth, d))) {
          return d;
        }
      }
    } else {
      for (let d = 1; d <= daysInMonth; d++) {
        if (!isDisabledIso(toIsoDate(viewYear, viewMonth, d))) {
          return d;
        }
      }
    }
    return null;
  };

  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const rows: Array<Array<number | null>> = [];
  for (let i = 0; i < totalCells; i += 7) {
    const row: Array<number | null> = [];
    for (let j = 0; j < 7; j++) {
      const day = i + j - firstWeekday + 1;
      row.push(day >= 1 && day <= daysInMonth ? day : null);
    }
    rows.push(row);
  }

  const monthLabel = `${MONTH_NAMES[viewMonth]} ${viewYear}`;

  return (
    <section id={id} className="av-card av-datepicker" aria-label={label}>
      <div className="av-datepicker__header">
        <div>
          <span className="av-label">{label}</span>
          <div className="av-datepicker__title av-tabular" aria-live="polite">
            {monthLabel}
          </div>
        </div>
        <div className="av-datepicker__nav">
          <Button
            variant="outline"
            size="sm"
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
          >
            Prev
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
          >
            Next
          </Button>
        </div>
      </div>

      <div className="av-datepicker__weekdays" aria-hidden="true">
        {WEEKDAY_LABELS.map((wd) => (
          <span key={wd} className="av-datepicker__weekday">
            {wd}
          </span>
        ))}
      </div>

      <div className="av-datepicker__grid" role="grid" aria-label={monthLabel}>
        {rows.map((week, rowIdx) => (
          <div key={rowIdx} className="av-datepicker__row" role="row">
            {week.map((day, colIdx) => {
              if (day === null) {
                return (
                  <div
                    key={`pad-${rowIdx}-${colIdx}`}
                    className="av-datepicker__cell"
                    role="gridcell"
                    aria-disabled="true"
                  >
                    <span
                      className="av-datepicker__day av-datepicker__day--empty"
                      aria-hidden="true"
                    />
                  </div>
                );
              }
              const iso = toIsoDate(viewYear, viewMonth, day);
              const isSelected = iso === selectedIso;
              const disabled = isDisabledIso(iso);
              const isTabStop = !disabled && day === activeFocusableDay;

              return (
                <div
                  key={iso}
                  className="av-datepicker__cell"
                  role="gridcell"
                  aria-selected={isSelected}
                  aria-disabled={disabled ? true : undefined}
                >
                  <button
                    ref={(el) => {
                      dayRefs.current[day] = el;
                    }}
                    type="button"
                    className="av-datepicker__day av-tabular"
                    aria-label={`${MONTH_NAMES[viewMonth]} ${day}, ${viewYear}`}
                    aria-selected={isSelected}
                    disabled={disabled}
                    tabIndex={isTabStop ? 0 : -1}
                    onClick={() => selectDay(day)}
                    onKeyDown={(e) => {
                      let nextTarget: {
                        year: number;
                        month: number;
                        day: number;
                      } | null = null;
                      if (e.key === "ArrowRight") {
                        nextTarget = findNextEnabledDate(viewYear, viewMonth, day, 1);
                      } else if (e.key === "ArrowLeft") {
                        nextTarget = findNextEnabledDate(viewYear, viewMonth, day, -1);
                      } else if (e.key === "ArrowDown") {
                        nextTarget = findNextEnabledDate(viewYear, viewMonth, day, 7);
                      } else if (e.key === "ArrowUp") {
                        nextTarget = findNextEnabledDate(viewYear, viewMonth, day, -7);
                      } else if (e.key === "Home") {
                        const b = findBoundaryEnabledDay(false);
                        if (b !== null) {
                          nextTarget = { year: viewYear, month: viewMonth, day: b };
                        }
                      } else if (e.key === "End") {
                        const b = findBoundaryEnabledDay(true);
                        if (b !== null) {
                          nextTarget = { year: viewYear, month: viewMonth, day: b };
                        }
                      }
                      if (nextTarget !== null) {
                        e.preventDefault();
                        pendingFocusRef.current = true;
                        setViewYear(nextTarget.year);
                        setViewMonth(nextTarget.month);
                        setFocusedDay(nextTarget.day);
                      }
                    }}
                  >
                    {day}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="av-datepicker__footer">
        <span className="av-hint">Selected date</span>
        <strong className="av-tabular" role="status" aria-live="polite">
          {selectedIso}
        </strong>
      </div>
    </section>
  );
}
