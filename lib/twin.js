// Pure, illustrative wellness maths. These are simple statistical trends, not clinical models.
export const METRICS = [
  {
    key: 'rhr',
    label: 'Resting heart rate',
    unit: 'bpm',
    good: 'down',
    min: 30,
    max: 130,
    color: '#be123c',
    d: 0,
  },
  { key: 'hrv', label: 'HRV', unit: 'ms', good: 'up', min: 5, max: 250, color: '#7c3aed', d: 0 },
  { key: 'sleep', label: 'Sleep', unit: 'h', good: 'up', min: 0, max: 16, color: '#2563eb', d: 1 },
  {
    key: 'steps',
    label: 'Steps',
    unit: '',
    good: 'up',
    min: 0,
    max: 80000,
    color: '#059669',
    d: 0,
  },
  {
    key: 'weight',
    label: 'Weight',
    unit: 'kg',
    good: 'none',
    min: 20,
    max: 300,
    color: '#d97706',
    d: 1,
  },
  {
    key: 'stress',
    label: 'Stress (self-rated)',
    unit: '/10',
    good: 'down',
    min: 1,
    max: 10,
    color: '#64748b',
    d: 0,
  },
];
export const MK = Object.fromEntries(METRICS.map((m) => [m.key, m]));
const vals = (rows, k) =>
  rows
    .map((r) => r[k])
    .filter((v) => v != null && Number.isFinite(+v))
    .map(Number);
export const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
export const sd = (a) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
};
export function ewma(series, alpha = 0.25) {
  let e = null;
  return series.map((v) => (v == null ? e : (e = e == null ? v : alpha * v + (1 - alpha) * e)));
}
// Least squares on (day index, value) for the last `window` readings.
export function trend(rows, k, window = 28) {
  const pts = rows
    .slice(-window)
    .map((r) => [Date.parse(r.day) / 864e5, r[k]])
    .filter(([, v]) => v != null);
  if (pts.length < 5) return null;
  const n = pts.length,
    mx = mean(pts.map((p) => p[0])),
    my = mean(pts.map((p) => p[1]));
  let sxy = 0,
    sxx = 0;
  for (const [x, y] of pts) {
    sxy += (x - mx) * (y - my);
    sxx += (x - mx) ** 2;
  }
  const slope = sxx ? sxy / sxx : 0,
    icept = my - slope * mx;
  const resid = sd(pts.map(([x, y]) => y - (icept + slope * x)));
  return { slope, icept, resid, n, lastX: pts[n - 1][0] };
}
// What-if: illustrative effect sizes per unit change, applied gradually over ~3 weeks.
export const LEVERS = {
  sleep: { rhr: -0.9, hrv: 3.5, stress: -0.5 },
  steps: { rhr: -0.35, hrv: 1.2, weight: -0.08, stress: -0.15 },
}; // per +1h sleep, per +1000 steps / day
export function forecast(rows, k, days = 30, whatIf = { sleep: 0, steps: 0 }) {
  const t = trend(rows, k);
  if (!t) return null;
  const m = MK[k];
  const out = [];
  // Damp the trend so it flattens instead of running away.
  const shift =
    (LEVERS.sleep[k] || 0) * (whatIf.sleep || 0) +
    (LEVERS.steps[k] || 0) * ((whatIf.steps || 0) / 1000);
  const direct = k === 'sleep' ? whatIf.sleep || 0 : k === 'steps' ? whatIf.steps || 0 : 0;
  const last = t.icept + t.slope * t.lastX;
  for (let i = 1; i <= days; i++) {
    const damp = (1 - Math.exp(-i / 21)) * 21;
    const ramp = 1 - Math.exp(-i / 7);
    const v = last + t.slope * damp + (shift + direct) * ramp;
    const band = t.resid * (1 + i / 30) * 1.28;
    out.push({ i, v: clamp(v, m), lo: clamp(v - band, m), hi: clamp(v + band, m) });
  }
  return out;
}
const clamp = (v, m) => Math.min(m.max, Math.max(m.min, v));
export function baseline(rows) {
  const b = {};
  for (const m of METRICS) {
    const a = vals(rows.slice(-28), m.key);
    b[m.key] = { mean: mean(a), sd: sd(a), n: a.length };
  }
  return b;
}
// Readiness 0–100 from HRV, resting HR, sleep and stress relative to the twin's own 28-day baseline.
export function readiness(r, b) {
  if (!r) return null;
  const parts = [];
  const z = (k, sign) => {
    const x = r[k],
      s = b[k];
    if (x == null || !s?.mean || !s.sd) return null;
    return Math.max(-2.5, Math.min(2.5, ((x - s.mean) / s.sd) * sign));
  };
  const add = (label, zv, w) => zv != null && parts.push({ label, z: zv, w });
  add('HRV vs your normal', z('hrv', 1), 0.35);
  add('Resting heart rate vs your normal', z('rhr', -1), 0.25);
  if (r.sleep != null)
    parts.push({
      label: 'Sleep vs 8 hours',
      z: Math.max(-2.5, Math.min(1, (r.sleep - 8) / 1.2)),
      w: 0.25,
    });
  if (r.stress != null)
    parts.push({ label: 'Self-rated stress', z: (5 - r.stress) / 2.5, w: 0.15 });
  if (!parts.length) return null;
  const W = parts.reduce((s, p) => s + p.w, 0);
  const zz = parts.reduce((s, p) => s + p.z * p.w, 0) / W;
  return { score: Math.round(Math.max(0, Math.min(100, 65 + zz * 15))), parts };
}
export const band = (s) =>
  s == null
    ? ['', '—']
    : s >= 75
      ? ['ok', 'Ready']
      : s >= 55
        ? ['warn', 'Steady']
        : ['bad', 'Take it easy'];
// Flags: simple, non-diagnostic signals worth a look.
export function flags(rows) {
  const out = [];
  if (rows.length < 7) return out;
  const b = baseline(rows.slice(0, -1));
  const r = rows[rows.length - 1];
  if (r.rhr != null && b.rhr.sd && r.rhr > b.rhr.mean + 2 * b.rhr.sd)
    out.push("Resting heart rate is well above this twin's usual range.");
  if (r.hrv != null && b.hrv.sd && r.hrv < b.hrv.mean - 2 * b.hrv.sd)
    out.push("HRV is well below this twin's usual range.");
  const s7 = mean(vals(rows.slice(-7), 'sleep'));
  if (s7 != null && s7 < 6.5)
    out.push(`Sleep has averaged ${s7.toFixed(1)} h over the last 7 readings.`);
  const gap = (Date.parse(new Date().toISOString().slice(0, 10)) - Date.parse(r.day)) / 864e5;
  if (gap > 3) out.push(`No reading for ${Math.round(gap)} days.`);
  return out;
}
