import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { clean, project, DEFAULT_INPUTS } from '../lib/econ.js';
import { mean, sd, ewma, trend, forecast, baseline, readiness, band } from '../lib/twin.js';

register('./helpers/next-resolve.mjs', import.meta.url);
const { readingFields, twinFields } = await import('../lib/fields.js');

/** @param {number | null | undefined} a @param {number} b @param {number} [eps] */
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(Number(a) - b) < eps, `${a} is not ${b}`);
// 30 days of readings with resting heart rate falling half a beat a day.
/** @type {import('../lib/types.js').Reading[]} */
const days = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1,
  day: new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10),
  rhr: 70 - 0.5 * i,
  hrv: 50,
  sleep: 8,
  steps: null,
  weight: null,
  stress: 5,
  note: '',
}));

test('basic statistics', () => {
  assert.equal(mean([2, 4, 6]), 4);
  assert.equal(mean([]), null);
  assert.equal(sd([2, 4, 4, 4, 5, 5, 7, 9]), Math.sqrt(32 / 7));
  assert.deepEqual(ewma([10, null, 20], 0.5), [10, 10, 15]);
});

test('trend fits a straight line through the last four weeks', () => {
  const t = trend(days, 'rhr');
  assert.ok(t);
  close(t.slope, -0.5);
  close(t.resid, 0);
  assert.equal(t.n, 28);
  assert.equal(trend(days.slice(0, 4), 'rhr'), null);
});

test('forecast damps the trend, applies what-if levers and stays in range', () => {
  const flat = forecast(days, 'hrv', 30);
  assert.ok(flat);
  assert.equal(flat.length, 30);
  close(flat[29].v, 50); // no trend, no levers: stays at 50
  const sleepMore = forecast(days, 'hrv', 30, { sleep: 1, steps: 0 });
  assert.ok(sleepMore);
  close(sleepMore[29].v, 50 + 3.5 * (1 - Math.exp(-30 / 7))); // +3.5 ms per extra hour, ramped in
  const falling = forecast(days, 'rhr', 30);
  assert.ok(falling);
  assert.ok(falling[29].v < falling[0].v);
  assert.ok(falling.every((p) => p.lo <= p.v && p.v <= p.hi && p.v >= 30));
});

test("readiness compares today with the twin's own baseline", () => {
  const b = baseline(days);
  close(b.hrv.mean, 50);
  close(b.rhr.mean, 62.25); // the last 28 days run from 69 down to 55.5
  // HRV has no spread so it is left out; everything else sits exactly on its normal.
  const r = readiness({ hrv: 50, rhr: 62.25, sleep: 8, stress: 5 }, b);
  assert.ok(r);
  assert.equal(r.score, 65);
  assert.equal(r.parts.length, 3);
  // Sleep 1.2 h over 8 (z = 1, weight 0.25) and stress 1 (z = 1.6, weight 0.15): 65 + 15 x 1.225
  assert.equal(readiness({ sleep: 9.2, stress: 1 }, b)?.score, 83);
  assert.deepEqual(band(80), ['ok', 'Ready']);
  assert.deepEqual(band(40), ['bad', 'Take it easy']);
  assert.equal(readiness(null, b), null);
});

test('unit economics: LTV, CAC payback and LTV to CAC', () => {
  const r = project({
    ...DEFAULT_INPUTS,
    b2c_price: 10,
    annual_mix: 0,
    cogs_pct: 10,
    payment_pct: 0,
    support_per_user: 1,
    b2c_churn: 5,
    b2c_cac: 40,
    device_share: 0,
  });
  close(r.unit.arpu, 10);
  close(r.unit.gm, 0.9);
  close(r.unit.b2cMargin, 8); // 10 x 90% - US$1 support
  close(r.unit.b2cLtv, 160); // 8 / 5% churn
  close(r.unit.b2cPayback, 5);
  close(r.unit.b2cRatio, 4);
  assert.equal(r.rows.length, 36);
  const sum = r.rows.reduce((s, x) => s + x.net, 0);
  close(r.end.cash, DEFAULT_INPUTS.start_cash + sum, 1e-3);
});

test('the first month adds new subscribers and licences', () => {
  const r = project({ ...DEFAULT_INPUTS, b2c_new: 100, b2b_new: 2, months: 6 });
  close(r.rows[0].subs, 100);
  close(r.rows[0].lic, 2);
  close(r.rows[0].users, 100 + 2 * DEFAULT_INPUTS.b2b_seats);
});

test('inputs and readings are cleaned', () => {
  const c = clean({ b2c_churn: 300, months: 2, b2c_growth: 90, b2c_price: -4 });
  assert.equal(c.b2c_churn, 100);
  assert.equal(c.months, 6);
  assert.equal(c.b2c_growth, 50);
  assert.equal(c.b2c_price, 0);
  const r = readingFields({ day: '2026-11-02', rhr: '58', sleep: '' });
  assert.equal(r.rhr, 58);
  assert.equal(r.sleep, null);
  assert.throws(() => readingFields({ day: '2026-11-02', rhr: 400 }), /between 30 and 130/);
  assert.throws(() => readingFields({ day: '2026-11-02' }), /at least one reading/);
  assert.equal(twinFields({ name: 'Ava', age: 5 }).age, 13);
});
