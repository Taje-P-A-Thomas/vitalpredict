'use client';
// History dots, a smoothed line, and a dashed forecast with its uncertainty band.
import { ewma } from '@/lib/twin';
import { fix, F } from '@pillar/core/fmt';
import { axisTicks } from '@pillar/core/charts';
/**
 * @param {{ rows: import('@/lib/types').Reading[], k: import('@/lib/types').MetricKey,
 *   metric: import('@/lib/types').Metric, fc: import('@/lib/types').ForecastPoint[] | null,
 *   days?: number, color: string, h?: number, spark?: boolean, base?: import('@/lib/types').Stat }} props
 */
export default function TwinChart({
  rows,
  k,
  metric,
  fc,
  days = 60,
  color,
  h = 240,
  spark = false,
  base,
}) {
  const end = rows.length ? Date.parse(rows[rows.length - 1].day) : Date.now();
  const start = end - (days - 1) * 864e5;
  // Only readings that have this measure.
  const hist = /** @type {(import('@/lib/types').Reading & Record<typeof k, number>)[]} */ (
    rows.filter((r) => Date.parse(r.day) >= start && r[k] != null)
  );
  const sm = /** @type {number[]} */ (ewma(hist.map((r) => r[k])));
  const fut = fc || [];
  const all = [...hist.map((r) => r[k]), ...fut.flatMap((f) => [f.lo, f.hi])];
  if (!hist.length)
    return (
      <div className="note" style={{ padding: 20 }}>
        No {metric.label.toLowerCase()} readings in this window.
      </div>
    );
  let y0 = Math.min(...all),
    y1 = Math.max(...all);
  const pad = (y1 - y0) * 0.12 || Math.abs(y1) * 0.1 || 1;
  y0 -= pad;
  y1 += pad;
  const W = spark ? 260 : 680,
    P = spark ? { l: 2, r: 2, t: 4, b: 4 } : { l: 48, r: 14, t: 12, b: 26 },
    H = spark ? 60 : h;
  const span = (end - start) / 864e5 + (fut.length || 0);
  const X = (/** @type {number} */ t) =>
    P.l + ((t - start) / 864e5 / Math.max(1, span)) * (W - P.l - P.r);
  const Y = (/** @type {number} */ v) => P.t + (H - P.t - P.b) * (1 - (v - y0) / (y1 - y0));
  const fmt = (/** @type {number} */ v) => (metric.key === 'steps' ? F.n(v) : fix(v, metric.d));
  // Axis on even, nice steps (1/2/5 x 10^n) that cover the padded range.
  const ax = spark ? null : axisTicks(y0, y1, fmt, { zero: false });
  if (ax) {
    y0 = ax.y0;
    y1 = ax.y1;
  }
  let g = '';
  if (ax) {
    for (const v of ax.ticks) {
      g += `<line class="gl" x1="${P.l}" x2="${W - P.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax" x="${P.l - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
    }
    const ticks = 6;
    for (let i = 0; i <= ticks; i++) {
      const t = start + (span * 864e5 * i) / ticks;
      g += `<text class="ax" x="${X(t)}" y="${H - 8}" text-anchor="middle">${new Date(t).toISOString().slice(5, 10)}</text>`;
    }
    if (base?.mean != null)
      g +=
        `<line x1="${P.l}" x2="${X(end)}" y1="${Y(base.mean)}" y2="${Y(base.mean)}" stroke="#94a3b8" ` +
        `stroke-dasharray="3 4"/><text class="ax" x="${P.l + 4}" y="${Y(base.mean) - 4}">28-day avg</text>`;
  }
  if (fut.length) {
    const fx = (/** @type {import('@/lib/types').ForecastPoint} */ f) => X(end + f.i * 864e5);
    g += `<path d="M${X(end)},${Y(sm[sm.length - 1])}${fut.map((f) => `L${fx(f)},${Y(f.hi)}`).join('')}${fut
      .slice()
      .reverse()
      .map((f) => `L${fx(f)},${Y(f.lo)}`)
      .join('')}Z" fill="${color}" opacity=".12"/>`;
    g += `<path d="M${X(end)},${Y(sm[sm.length - 1])}${fut.map((f) => `L${fx(f)},${Y(f.v)}`).join('')}" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="6 5"/>`;
    if (!spark)
      g += `<line x1="${X(end)}" x2="${X(end)}" y1="${P.t}" y2="${H - P.b}" stroke="#cbd5e1"/><text class="ax" x="${X(end) + 4}" y="${P.t + 10}">forecast</text>`;
  }
  if (!spark)
    hist.forEach((r) => {
      g += `<circle cx="${X(Date.parse(r.day))}" cy="${Y(r[k])}" r="2.6" fill="${color}" opacity=".45"><title>${r.day}: ${fmt(r[k])} ${metric.unit}</title></circle>`;
    });
  g += `<path d="M${hist.map((r, i) => `${X(Date.parse(r.day))},${Y(sm[i])}`).join('L')}" fill="none" stroke="${color}" stroke-width="${spark ? 2 : 2.5}" stroke-linejoin="round"/>`;
  return (
    <div
      className="chart"
      dangerouslySetInnerHTML={{
        __html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${metric.label} trend">${g}</svg>`,
      }}
    />
  );
}
