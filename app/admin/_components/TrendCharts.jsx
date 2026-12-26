"use client";

import { useState } from "react";
import { groupDays, niceMax } from "@/lib/chart-periods";
import { formatMoney } from "@/lib/money";
import styles from "./TrendCharts.module.css";

const count = new Intl.NumberFormat("en-NG");
const compact = new Intl.NumberFormat("en-NG", { notation: "compact" });

const CHARTS = [
  { key: "views", title: "Product views", format: count.format },
  { key: "orders", title: "Orders", format: count.format },
  {
    key: "revenueMinor",
    title: "Revenue",
    format: formatMoney,
    formatTick: (minor) => `₦${compact.format(minor / 100)}`,
  },
];

// Days have no time zone, so they are read and written as UTC.
function formatDate(day, options = { day: "numeric", month: "short" }) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", {
    ...options,
    timeZone: "UTC",
  });
}

function periodLabel({ start, end }, unit) {
  if (unit === "month") {
    return formatDate(start, { month: "short", year: "numeric" });
  }
  return start === end
    ? formatDate(start)
    : `${formatDate(start)} – ${formatDate(end)}`;
}

function Chart({ chart, periods, unit }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const { key, title, format, formatTick = format } = chart;
  const values = periods.map((period) => period[key]);
  const total = values.reduce((sum, value) => sum + value, 0);
  const top = niceMax(Math.max(...values));
  const active = periods[activeIndex];

  function handleKeyDown(event) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const from = activeIndex ?? (step > 0 ? -1 : periods.length);
    setActiveIndex(Math.min(periods.length - 1, Math.max(0, from + step)));
  }

  return (
    <figure className={styles.chart}>
      <figcaption className={styles.caption}>
        <span className={styles.title}>{title}</span>
        <span className={styles.readout} aria-live="polite">
          <strong>{format(active ? active[key] : total)}</strong>{" "}
          {active ? periodLabel(active, unit) : "in total"}
        </span>
      </figcaption>

      <div className={styles.scale} aria-hidden="true">
        {formatTick(top)}
      </div>
      <div
        className={styles.plot}
        role="group"
        aria-label={`${title} by ${unit}. Use the left and right arrow keys to read each one.`}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onBlur={() => setActiveIndex(null)}
        onPointerLeave={() => setActiveIndex(null)}
      >
        {values.map((value, index) => (
          <div
            key={periods[index].start}
            className={styles.slot}
            data-active={index === activeIndex || undefined}
            onPointerEnter={() => setActiveIndex(index)}
            onPointerDown={() => setActiveIndex(index)}
          >
            <div
              className={styles.bar}
              style={{ height: `${(value / top) * 100}%` }}
            />
          </div>
        ))}
      </div>
      <div className={styles.dates} aria-hidden="true">
        <span>{periodLabel(periods[0], unit)}</span>
        {periods.length > 1 ? (
          <span>{periodLabel(periods.at(-1), unit)}</span>
        ) : null}
      </div>
    </figure>
  );
}

export default function TrendCharts({ days }) {
  const { unit, periods } = groupDays(days);

  return (
    <section className={styles.section} aria-label="Over time">
      <div className={styles.charts}>
        {CHARTS.map((chart) => (
          <Chart key={chart.key} chart={chart} periods={periods} unit={unit} />
        ))}
      </div>

      <details className={styles.details}>
        <summary>Show these numbers as a table</summary>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{unit[0].toUpperCase() + unit.slice(1)}</th>
                {CHARTS.map(({ key, title }) => (
                  <th key={key} scope="col">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...periods].reverse().map((period) => (
                <tr key={period.start}>
                  <th scope="row">{periodLabel(period, unit)}</th>
                  {CHARTS.map(({ key, format }) => (
                    <td key={key}>{format(period[key])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
