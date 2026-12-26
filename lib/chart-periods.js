// Groups daily totals for the analytics charts. `day` is "YYYY-MM-DD".
const METRICS = ["views", "orders", "revenueMinor"];

function sumDays(days) {
  const totals = Object.fromEntries(
    METRICS.map((key) => [key, days.reduce((sum, day) => sum + day[key], 0)])
  );
  return { start: days[0].day, end: days.at(-1).day, ...totals };
}

// Up to a month stays daily, up to half a year becomes weeks, and anything
// longer becomes calendar months, so the bars never get too thin to read.
export function groupDays(days) {
  if (days.length <= 31)
    return { unit: "day", periods: days.map((day) => sumDays([day])) };

  if (days.length <= 183) {
    const periods = [];
    // Counted back from today, so the latest week is always a full one.
    for (let end = days.length; end > 0; end -= 7) {
      periods.unshift(sumDays(days.slice(Math.max(0, end - 7), end)));
    }
    return { unit: "week", periods };
  }

  const months = new Map();
  for (const day of days) {
    const month = day.day.slice(0, 7);
    if (!months.has(month)) months.set(month, []);
    months.get(month).push(day);
  }
  return { unit: "month", periods: [...months.values()].map(sumDays) };
}

// The next round number up, for the top of a chart's scale.
export function niceMax(value) {
  if (value <= 1) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].find((step) => step * power >= value) * power;
}
