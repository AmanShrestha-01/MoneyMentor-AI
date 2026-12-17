// Pure helpers that turn the fictional month into chart shapes. Display only: the
// authoritative arithmetic stays in calculators.ts (UI) and services/api (backend).

export type SpendItem = { amount: number; kind: string };

/**
 * Balance at the end of each day (index 0 = the day income arrives, before spending).
 * Rent is paid on day 1; everything else is spread over the month, a little heavier on
 * weekends. Works in whole cents so the last point is exactly income − total spending.
 */
export function balanceSeries(income: number, spending: SpendItem[], days = 30): number[] {
  const cents = (d: number) => Math.round(d * 100);
  const rent = spending.filter((s) => s.kind === "rent").reduce((t, s) => t + cents(s.amount), 0);
  const other = spending.filter((s) => s.kind !== "rent").reduce((t, s) => t + cents(s.amount), 0);
  const weights = Array.from({ length: days }, (_, i) => (i % 7 === 5 || i % 7 === 6 ? 2 : 1));
  const totalWeight = weights.reduce((t, w) => t + w, 0);

  const series = [cents(income)];
  let cumulative = 0;
  for (let day = 1; day <= days; day++) {
    cumulative += weights[day - 1];
    const spentOther = Math.round((other * cumulative) / totalWeight);
    series.push(cents(income) - rent - spentOther);
  }
  return series.map((c) => c / 100);
}

/** SVG path data for a line and the area under it, scaled into a width × height box. */
export function chartPaths(values: number[], width: number, height: number, pad = 6) {
  const min = Math.min(...values, 0);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => (i / Math.max(values.length - 1, 1)) * width;
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
  const line = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  return { line, area, lastX: x(values.length - 1), lastY: y(values[values.length - 1]) };
}

/** Donut segments (dash lengths and offsets) for an SVG circle of circumference `c`. */
export function donutSegments(amounts: number[], c: number, gap = 2) {
  const total = amounts.reduce((t, a) => t + a, 0) || 1;
  let offset = 0;
  return amounts.map((a) => {
    const length = Math.max((a / total) * c - gap, 0);
    const seg = { dash: `${length} ${c - length}`, offset: -offset };
    offset += (a / total) * c;
    return seg;
  });
}
