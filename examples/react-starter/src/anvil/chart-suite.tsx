import * as React from "react";

export interface ChartDatum {
  label: string;
  value: number;
  color?: string;
}

const SERIES_TOKENS = [
  "var(--av-primary)",
  "var(--av-accent)",
  "var(--av-success)",
  "var(--av-warning)",
  "var(--av-danger)",
] as const;

function defaultToken(index: number): string {
  return SERIES_TOKENS[index % SERIES_TOKENS.length];
}

function sanitizeNonNegative(v: number): number {
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function formatNumber(v: number): string {
  const clean = sanitizeNonNegative(v);
  if (Math.abs(clean - Math.round(clean)) < 1e-9) {
    return clean === 0 ? "0" : clean.toFixed(0);
  }
  const formatted = clean.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return formatted === "-0" ? "0" : formatted;
}

function resolveColor(color: string | undefined, index: number): string {
  return color && color.trim().length > 0 ? color.trim() : defaultToken(index);
}

function selectOnKey(
  e: React.KeyboardEvent<SVGElement>,
  onSelect: () => void
) {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    onSelect();
  }
}

interface EmptyCartesianChartProps {
  title: string;
  descText: string;
}

function EmptyCartesianChart({ title, descText }: EmptyCartesianChartProps) {
  return (
    <figure className="av-chart">
      <div className="av-chart__header">
        <h3 className="av-chart__title">{title}</h3>
        <p className="av-chart__desc">{descText}</p>
      </div>
      <svg
        className="av-chart__svg"
        viewBox="0 0 520 180"
        role="img"
        aria-label={`${title}: No data available`}
      >
        <title>{title}</title>
        <desc>{descText}</desc>
        <rect
          x="1"
          y="1"
          width="518"
          height="178"
          rx="8"
          fill="var(--av-surface-muted)"
          stroke="var(--av-border)"
        />
        <text
          x="260"
          y="94"
          textAnchor="middle"
          fill="var(--av-text-muted)"
          className="av-chart__empty-text"
        >
          No chart data available.
        </text>
      </svg>
      <div className="av-empty-state">No chart data available.</div>
    </figure>
  );
}

interface CartesianGridLinesProps {
  width: number;
  padLeft: number;
  padRight: number;
  padTop: number;
  plotH: number;
  maxVal: number;
  unit: string;
}

function CartesianGridLines({
  width,
  padLeft,
  padRight,
  padTop,
  plotH,
  maxVal,
  unit,
}: CartesianGridLinesProps) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((step) => {
        const ratio = step / 4;
        const y = padTop + plotH * (1 - ratio);
        const tickVal = `${formatNumber(maxVal * ratio)}${unit}`;
        return (
          <React.Fragment key={step}>
            <line
              x1={padLeft.toFixed(1)}
              y1={y.toFixed(1)}
              x2={(width - padRight).toFixed(1)}
              y2={y.toFixed(1)}
              stroke="var(--av-border)"
              strokeWidth="1"
            />
            <text
              x={(padLeft - 8).toFixed(1)}
              y={(y + 4).toFixed(1)}
              textAnchor="end"
              fill="var(--av-text-muted)"
              className="av-chart__axis av-tabular"
            >
              {tickVal}
            </text>
          </React.Fragment>
        );
      })}
    </>
  );
}

interface LegendEntry {
  label: string;
  fill: string;
  valStr: string;
}

interface ChartLegendProps {
  entries: LegendEntry[];
  activeIdx: number | null;
  onSelect: (index: number) => void;
  selectOnFocus?: boolean;
}

function ChartLegend({
  entries,
  activeIdx,
  onSelect,
  selectOnFocus = true,
}: ChartLegendProps) {
  return (
    <ul className="av-chart__legend">
      {entries.map((entry, i) => {
        const isSelected = activeIdx === i;
        return (
          <li key={`${entry.label}-${i}`} className="av-chart__legend-item">
            <button
              type="button"
              className={`av-chart__legend-btn${isSelected ? " is-selected" : ""}`}
              aria-pressed={isSelected}
              onClick={() => onSelect(i)}
              onFocus={selectOnFocus ? () => onSelect(i) : undefined}
            >
              <span
                className="av-chart__swatch"
                style={{ backgroundColor: entry.fill }}
                aria-hidden="true"
              />
              <span className="av-chart__legend-label">{entry.label}</span>
              <span className="av-chart__legend-val av-tabular">{entry.valStr}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export interface BarChartProps {
  title: string;
  description?: string;
  data: ChartDatum[];
  unit?: string;
}

export function BarChart({
  title,
  description = "",
  data,
  unit = "",
}: BarChartProps) {
  const [selectedIdx, setSelectedIdx] = React.useState<number | null>(
    data.length > 0 ? 0 : null
  );
  const activeIdx =
    selectedIdx !== null && selectedIdx < data.length ? selectedIdx : null;

  const descText =
    description.trim().length > 0 ? description : `Bar chart showing ${title}`;

  if (data.length === 0) {
    return <EmptyCartesianChart title={title} descText={descText} />;
  }

  const width = 520;
  const height = 240;
  const padLeft = 48;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    1,
    ...data.map((d) => sanitizeNonNegative(d.value))
  );
  const slotW = plotW / data.length;
  const barW = Math.min(56, Math.max(12, slotW * 0.58));

  const activeDatum = activeIdx !== null ? data[activeIdx] : undefined;
  const readout = activeDatum
    ? `${activeDatum.label}: ${formatNumber(activeDatum.value)}${unit}`
    : "Select or focus a bar to inspect its value.";

  const legendEntries: LegendEntry[] = data.map((d, i) => ({
    label: d.label,
    fill: resolveColor(d.color, i),
    valStr: `${formatNumber(d.value)}${unit}`,
  }));

  return (
    <figure className="av-chart">
      <div className="av-chart__header">
        <div className="av-chart__title-row">
          <h3 className="av-chart__title">{title}</h3>
          <span className="av-chart__readout av-tabular" role="status" aria-live="polite">
            {readout}
          </span>
        </div>
        <p className="av-chart__desc">{descText}</p>
      </div>
      <svg
        className="av-chart__svg"
        viewBox="0 0 520 240"
        role="group"
        aria-label={title}
      >
        <title>{title}</title>
        <desc>{descText}</desc>
        <CartesianGridLines
          width={width}
          padLeft={padLeft}
          padRight={padRight}
          padTop={padTop}
          plotH={plotH}
          maxVal={maxVal}
          unit={unit}
        />
        {data.map((datum, i) => {
          const val = sanitizeNonNegative(datum.value);
          const barH = (val / maxVal) * plotH;
          const x = padLeft + slotW * i + (slotW - barW) / 2;
          const y = padTop + plotH - barH;
          const cx = x + barW / 2;
          const valStr = `${formatNumber(val)}${unit}`;
          const fill = resolveColor(datum.color, i);
          const isSelected = activeIdx === i;
          const ariaLabel = `${datum.label}: ${valStr}`;
          const valY = Math.max(12, y - 6);

          return (
            <g key={`${datum.label}-${i}`}>
              <rect
                className={`av-chart__bar${isSelected ? " is-selected" : ""}`}
                x={x.toFixed(1)}
                y={y.toFixed(1)}
                width={barW.toFixed(1)}
                height={barH.toFixed(1)}
                rx="4"
                fill={fill}
                tabIndex={0}
                role="button"
                aria-label={ariaLabel}
                aria-pressed={isSelected}
                onClick={() => setSelectedIdx(i)}
                onFocus={() => setSelectedIdx(i)}
                onKeyDown={(e) => selectOnKey(e, () => setSelectedIdx(i))}
              >
                <title>{ariaLabel}</title>
              </rect>
              <text
                x={cx.toFixed(1)}
                y={valY.toFixed(1)}
                textAnchor="middle"
                fill="var(--av-text)"
                className="av-chart__val av-tabular"
              >
                {valStr}
              </text>
              <text
                x={cx.toFixed(1)}
                y={(height - 14).toFixed(1)}
                textAnchor="middle"
                fill="var(--av-text-muted)"
                className="av-chart__axis"
              >
                {datum.label}
              </text>
            </g>
          );
        })}
      </svg>
      <ChartLegend
        entries={legendEntries}
        activeIdx={activeIdx}
        onSelect={setSelectedIdx}
      />
    </figure>
  );
}

export interface LineChartProps {
  title: string;
  description?: string;
  data: ChartDatum[];
  unit?: string;
  strokeToken?: string;
}

export function LineChart({
  title,
  description = "",
  data,
  unit = "",
  strokeToken,
}: LineChartProps) {
  const [selectedIdx, setSelectedIdx] = React.useState<number | null>(
    data.length > 0 ? 0 : null
  );
  const activeIdx =
    selectedIdx !== null && selectedIdx < data.length ? selectedIdx : null;

  const descText =
    description.trim().length > 0 ? description : `Line chart showing ${title}`;

  if (data.length === 0) {
    return <EmptyCartesianChart title={title} descText={descText} />;
  }

  const width = 520;
  const height = 240;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    1,
    ...data.map((d) => sanitizeNonNegative(d.value))
  );

  const n = data.length;
  const points = data.map((d, i) => {
    const val = sanitizeNonNegative(d.value);
    const x =
      n === 1 ? padLeft + plotW / 2 : padLeft + (plotW * i) / (n - 1);
    const y = padTop + plotH - (val / maxVal) * plotH;
    return { x, y };
  });

  const pointsAttr = points
    .map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");

  const lineStroke = resolveColor(strokeToken, 0);
  const activeDatum = activeIdx !== null ? data[activeIdx] : undefined;
  const readout = activeDatum
    ? `${activeDatum.label}: ${formatNumber(activeDatum.value)}${unit}`
    : "Select or focus a point to inspect its value.";

  const legendEntries: LegendEntry[] = data.map((d) => ({
    label: d.label,
    fill: resolveColor(d.color, 0),
    valStr: `${formatNumber(d.value)}${unit}`,
  }));

  return (
    <figure className="av-chart">
      <div className="av-chart__header">
        <div className="av-chart__title-row">
          <h3 className="av-chart__title">{title}</h3>
          <span className="av-chart__readout av-tabular" role="status" aria-live="polite">
            {readout}
          </span>
        </div>
        <p className="av-chart__desc">{descText}</p>
      </div>
      <svg
        className="av-chart__svg"
        viewBox="0 0 520 240"
        role="group"
        aria-label={title}
      >
        <title>{title}</title>
        <desc>{descText}</desc>
        <CartesianGridLines
          width={width}
          padLeft={padLeft}
          padRight={padRight}
          padTop={padTop}
          plotH={plotH}
          maxVal={maxVal}
          unit={unit}
        />
        {n > 1 ? (
          <polyline
            fill="none"
            stroke={lineStroke}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={pointsAttr}
          />
        ) : null}
        {data.map((datum, i) => {
          const { x, y } = points[i];
          const dotColor = resolveColor(datum.color, 0);
          const valStr = `${formatNumber(datum.value)}${unit}`;
          const isSelected = activeIdx === i;
          const ariaLabel = `${datum.label}: ${valStr}`;

          return (
            <g key={`${datum.label}-${i}`}>
              <circle
                className={`av-chart__point${isSelected ? " is-selected" : ""}`}
                cx={x.toFixed(1)}
                cy={y.toFixed(1)}
                r={isSelected ? "6" : "4.5"}
                fill="var(--av-surface)"
                stroke={dotColor}
                strokeWidth="2.5"
                tabIndex={0}
                role="button"
                aria-label={ariaLabel}
                aria-pressed={isSelected}
                onClick={() => setSelectedIdx(i)}
                onFocus={() => setSelectedIdx(i)}
                onKeyDown={(e) => selectOnKey(e, () => setSelectedIdx(i))}
              >
                <title>{ariaLabel}</title>
              </circle>
              <text
                x={x.toFixed(1)}
                y={(height - 14).toFixed(1)}
                textAnchor="middle"
                fill="var(--av-text-muted)"
                className="av-chart__axis"
              >
                {datum.label}
              </text>
            </g>
          );
        })}
      </svg>
      <ChartLegend
        entries={legendEntries}
        activeIdx={activeIdx}
        onSelect={setSelectedIdx}
      />
    </figure>
  );
}

export interface DonutChartProps {
  title: string;
  description?: string;
  data: ChartDatum[];
  centerLabel?: string;
  unit?: string;
}

export function DonutChart({
  title,
  description = "",
  data,
  centerLabel,
  unit = "",
}: DonutChartProps) {
  const [selectedIdx, setSelectedIdx] = React.useState<number | null>(null);
  const activeIdx =
    selectedIdx !== null && selectedIdx < data.length ? selectedIdx : null;

  const descText =
    description.trim().length > 0 ? description : `Donut chart showing ${title}`;

  const total = data.reduce(
    (sum, d) => sum + sanitizeNonNegative(d.value),
    0
  );

  const toggleSlice = (index: number) => {
    setSelectedIdx((prev) => (prev === index ? null : index));
  };

  if (data.length === 0 || total <= 0) {
    return (
      <figure className="av-chart">
        <div className="av-chart__header">
          <h3 className="av-chart__title">{title}</h3>
          <p className="av-chart__desc">{descText}</p>
        </div>
        <svg
          className="av-chart__svg av-chart__svg--donut"
          viewBox="0 0 200 200"
          role="img"
          aria-label={`${title}: No data available`}
        >
          <title>{title}</title>
          <desc>{descText}</desc>
          <circle
            cx="100"
            cy="100"
            r="68"
            fill="none"
            stroke="var(--av-border)"
            strokeWidth="22"
          />
          <text
            x="100"
            y="104"
            textAnchor="middle"
            fill="var(--av-text-muted)"
            className="av-chart__empty-text"
          >
            No data
          </text>
        </svg>
        <div className="av-empty-state">No chart data available.</div>
      </figure>
    );
  }

  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const slices = data.map((d) => {
    const segLen = (sanitizeNonNegative(d.value) / total) * circumference;
    const segOffset = offset;
    offset += segLen;
    return { segLen, segOffset };
  });

  const activeDatum = activeIdx !== null ? data[activeIdx] : undefined;
  const centerText = activeDatum
    ? `${formatNumber(activeDatum.value)}${unit}`
    : centerLabel && centerLabel.trim().length > 0
      ? centerLabel
      : `${formatNumber(total)}${unit}`;

  const readout = activeDatum
    ? `${activeDatum.label}: ${formatNumber(activeDatum.value)}${unit} (${(
        (sanitizeNonNegative(activeDatum.value) / total) *
        100
      ).toFixed(0)}%)`
    : centerLabel && centerLabel.trim().length > 0
      ? `All segments: ${centerLabel}`
      : "Select a segment to inspect its value.";

  const legendEntries: LegendEntry[] = data.map((d, i) => {
    const val = sanitizeNonNegative(d.value);
    const pct = (val / total) * 100;
    return {
      label: d.label,
      fill: resolveColor(d.color, i),
      valStr: `${formatNumber(val)}${unit} (${pct.toFixed(0)}%)`,
    };
  });

  return (
    <figure className="av-chart">
      <div className="av-chart__header">
        <div className="av-chart__title-row">
          <h3 className="av-chart__title">{title}</h3>
          <span className="av-chart__readout av-tabular" role="status" aria-live="polite">
            {readout}
          </span>
        </div>
        <p className="av-chart__desc">{descText}</p>
      </div>
      <div className="av-chart__donut-layout">
        <svg
          className="av-chart__svg av-chart__svg--donut"
          viewBox="0 0 200 200"
          role="group"
          aria-label={title}
        >
          <title>{title}</title>
          <desc>{descText}</desc>
          <circle
            cx="100"
            cy="100"
            r="68"
            fill="none"
            stroke="var(--av-surface-muted)"
            strokeWidth="22"
          />
          {data.map((datum, i) => {
            const { segLen, segOffset } = slices[i];
            const val = sanitizeNonNegative(datum.value);
            const pct = (val / total) * 100;
            const fill = resolveColor(datum.color, i);
            const isSelected = activeIdx === i;
            const dashOffset = segOffset === 0 ? "0.00" : (-segOffset).toFixed(2);
            const ariaLabel = `${datum.label}: ${formatNumber(val)}${unit} (${pct.toFixed(0)}%)`;

            return (
              <circle
                key={`${datum.label}-${i}`}
                className={`av-chart__slice${isSelected ? " is-selected" : ""}`}
                cx="100"
                cy="100"
                r="68"
                fill="none"
                stroke={fill}
                strokeWidth={isSelected ? "26" : "22"}
                strokeDasharray={`${segLen.toFixed(2)} ${circumference.toFixed(2)}`}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 100 100)"
                tabIndex={0}
                role="button"
                aria-label={ariaLabel}
                aria-pressed={isSelected}
                onClick={() => toggleSlice(i)}
                onKeyDown={(e) => selectOnKey(e, () => toggleSlice(i))}
              >
                <title>{ariaLabel}</title>
              </circle>
            );
          })}
          <text
            x="100"
            y="105"
            textAnchor="middle"
            fill="var(--av-text)"
            className="av-chart__center av-tabular"
          >
            {centerText}
          </text>
        </svg>
        <ChartLegend
          entries={legendEntries}
          activeIdx={activeIdx}
          onSelect={toggleSlice}
          selectOnFocus={false}
        />
      </div>
    </figure>
  );
}
