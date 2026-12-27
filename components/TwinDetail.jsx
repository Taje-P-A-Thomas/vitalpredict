'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PageHead, Card, Kpi, Tabs, Range, Modal } from '@pillar/core/ui';
import { api, F, fix } from '@pillar/core/fmt';
import { METRICS, MK, baseline, readiness, band, flags, forecast, trend } from '@/lib/twin';
import TwinChart from './TwinChart';
import TwinForm from './TwinForm';

const today = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
const blankReading = () => ({
  day: today(),
  rhr: '',
  hrv: '',
  sleep: '',
  steps: '',
  weight: '',
  stress: '',
  note: '',
});
/** @typedef {import('@/lib/types').Metric} Metric */
/** @typedef {import('@/lib/types').Reading} Reading */
/** @typedef {import('@/lib/types').MetricKey} MetricKey */
/** @param {Metric} m @param {number | null | undefined} v */
const fmtM = (m, v) => (v == null ? '—' : m.key === 'steps' ? F.n(v) : fix(v, m.d));
// The weekly change rounded the way it is shown, so a change that rounds to 0 reads 0 with no colour.
/** @param {Metric} m @param {number | null} v @returns {number | null} */
const wkR = (m, v) => (v == null ? null : m.key === 'steps' ? Math.round(v) || 0 : +fix(v, m.d));

/** @param {{ data: { twin: import('@/lib/types').Twin, readings: Reading[] } }} props */
export default function TwinDetail({ data }) {
  const router = useRouter();
  const [twin, setTwin] = useState(data.twin);
  const [rows, setRows] = useState(data.readings);
  const [k, setK] = useState(/** @type {MetricKey} */ ('hrv'));
  const [days, setDays] = useState(60);
  const [wi, setWi] = useState({ sleep: 0, steps: 0 });
  const [form, setForm] = useState(blankReading());
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState(false);
  const [paste, setPaste] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [pasteErr, setPasteErr] = useState('');
  const m = MK[k];
  const b = useMemo(() => baseline(rows), [rows]);
  const r = useMemo(() => readiness(rows[rows.length - 1], baseline(rows.slice(0, -1))), [rows]);
  const fl = useMemo(() => flags(rows), [rows]);
  const fc = useMemo(() => forecast(rows, k, 30, wi), [rows, k, wi]);
  const fc0 = useMemo(() => forecast(rows, k, 30), [rows, k]);
  const [tone, word] = band(r?.score);
  const merge = (/** @type {Reading[]} */ saved) =>
    setRows((xs) => {
      const map = new Map(xs.map((x) => [x.day, x]));
      saved.forEach((s) => map.set(s.day, s));
      return [...map.values()].sort((a, b) => a.day.localeCompare(b.day));
    });
  /** @param {import('react').FormEvent} e */
  async function addReading(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const res = await api(`/api/twins/${twin.id}/readings`, { body: form });
      merge(res.saved);
      setForm({ ...blankReading(), day: form.day });
    } catch (x) {
      setErr(/** @type {Error} */ (x).message);
    } finally {
      setBusy(false);
    }
  }
  /** @param {number} id */
  async function del(id) {
    try {
      await api(`/api/readings/${id}`, { method: 'DELETE', body: {} });
      setRows((xs) => xs.filter((x) => x.id !== id));
    } catch (x) {
      setErr(/** @type {Error} */ (x).message);
    }
  }
  async function doPaste() {
    setPasteErr('');
    const lines = pasteText.trim().split(/\r?\n/).filter(Boolean);
    if (!lines.length) return setPasteErr('Paste some rows first.');
    const head = lines[0].toLowerCase();
    const hasHead = /date|day/.test(head);
    const cols = hasHead
      ? head.split(/[,\t;]/).map((c) => c.trim())
      : ['date', 'rhr', 'hrv', 'sleep', 'steps', 'weight', 'stress'];
    const pick = (/** @type {string} */ name) => cols.findIndex((c) => c.includes(name));
    const idx = {
      day: pick('dat') >= 0 ? pick('dat') : pick('day'),
      rhr: pick('rest') >= 0 ? pick('rest') : pick('rhr'),
      hrv: pick('hrv'),
      sleep: pick('sleep'),
      steps: pick('step'),
      weight: pick('weight'),
      stress: pick('stress'),
    };
    const body = (hasHead ? lines.slice(1) : lines).map((l) => {
      const c = l.split(/[,\t;]/).map((x) => x.trim());
      /** @type {Record<string, string>} */
      const o = {};
      for (const [key, i] of Object.entries(idx)) o[key] = i >= 0 ? (c[i] ?? '') : '';
      return o;
    });
    try {
      const res = await api(`/api/twins/${twin.id}/readings`, { body: { rows: body } });
      merge(res.saved);
      setPaste(false);
      setPasteText('');
    } catch (x) {
      setPasteErr(/** @type {Error} */ (x).message);
    }
  }
  const summary = METRICS.map((mm) => {
    const f0 = forecast(rows, mm.key, 30),
      f1 = forecast(rows, mm.key, 30, wi),
      t = trend(rows, mm.key);
    return {
      m: mm,
      avg: b[mm.key].mean,
      wk: t ? t.slope * 7 : null,
      f0: f0?.[29]?.v,
      f1: f1?.[29]?.v,
    };
  });
  const whatIfOn = wi.sleep !== 0 || wi.steps !== 0;
  // What-if sliders start at the twin's own 28-day averages (a typical value when there are no readings yet),
  // so they read "7.25 h" and "8,400 steps", and the change from today drives the forecast.
  const sleepNow = Math.round((b.sleep.mean ?? 7) * 4) / 4,
    stepsNow = Math.round((b.steps.mean ?? 7000) / 100) * 100;
  const sleepMin = sleepNow - 0.25 * Math.min(8, Math.max(0, Math.floor((sleepNow - 3) / 0.25)));
  const stepsMin = stepsNow - 500 * Math.min(10, Math.floor(stepsNow / 500));
  /** @param {number} d @param {(d: number) => string} f */
  const vsNow = (d, f) =>
    Math.abs(d) < 1e-9 ? ' (your average)' : ` (${d > 0 ? '+' : '−'}${f(d)} vs average)`;
  return (
    <>
      <div className="note">
        <Link href="/">← All twins</Link>
      </div>
      <PageHead
        title={twin.name}
        sub={[
          twin.age && `${twin.age} years`,
          twin.sex,
          twin.height_cm && `${twin.height_cm} cm`,
          twin.goal,
        ]
          .filter(Boolean)
          .join(' · ')}
      >
        <a className="btn ghost" href={`/api/twins/${twin.id}/export`}>
          Download CSV
        </a>
        <button className="btn ghost" onClick={() => setPaste(true)}>
          Paste readings
        </button>
        <button className="btn ghost" onClick={() => setEdit(true)}>
          Edit
        </button>
      </PageHead>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Kpi
          label="Readiness today"
          value={r ? `${r.score}` : '—'}
          note={r ? word : 'Needs a week of readings'}
          tone={tone}
        />
        <Kpi label="Resting HR (28-day avg)" value={fmtM(MK.rhr, b.rhr.mean)} note="bpm" />
        <Kpi label="HRV (28-day avg)" value={fmtM(MK.hrv, b.hrv.mean)} note="ms" />
        <Kpi label="Sleep (28-day avg)" value={fmtM(MK.sleep, b.sleep.mean)} note="hours" />
      </div>
      {fl.length > 0 && (
        <div className="callout warn-c" style={{ marginBottom: 16 }}>
          <b>Worth a look:</b> {fl.join(' ')} These are pattern notes, not a diagnosis.
        </div>
      )}
      <div className="grid twin-grid">
        <Card
          title="Trend and 30-day forecast"
          right={
            <select
              value={days}
              onChange={(e) => setDays(+e.target.value)}
              style={{ width: 'auto' }}
            >
              <option value={30}>30 days</option>
              <option value={60}>60 days</option>
              <option value={90}>90 days</option>
              <option value={365}>1 year</option>
            </select>
          }
        >
          <Tabs
            tabs={METRICS.map((x) => [x.key, x.label.replace(' (self-rated)', '')])}
            value={k}
            onChange={setK}
          />
          <TwinChart
            rows={rows}
            k={k}
            metric={m}
            fc={fc}
            days={days}
            color={twin.color}
            base={b[k]}
          />
          <p className="note">
            Dots are readings, the solid line is a smoothed average, and the shaded band is the
            likely range if recent patterns continue{whatIfOn ? ' with your what-if changes' : ''}.
            {fc0 && fc && whatIfOn
              ? ` In 30 days: ${fmtM(m, fc0[29].v)} without changes, ${fmtM(m, fc[29].v)} with them.`
              : ''}
          </p>
        </Card>
        <div className="stack">
          <Card
            title="What if…"
            sub="Illustrative effect sizes, not a prediction for any real person."
          >
            <Range
              label="Sleep per night"
              value={+(sleepNow + wi.sleep).toFixed(2)}
              min={sleepMin}
              max={sleepNow + 2}
              step={0.25}
              onChange={(v) => setWi({ ...wi, sleep: +(v - sleepNow).toFixed(2) })}
              fmt={(v) =>
                `${fix(v, 2).replace(/\.?0+$/, '')} h${vsNow(v - sleepNow, (d) => `${fix(Math.abs(d), 2).replace(/\.?0+$/, '')} h`)}`
              }
            />
            <Range
              label="Steps per day"
              value={stepsNow + wi.steps}
              min={stepsMin}
              max={stepsNow + 8000}
              step={500}
              onChange={(v) => setWi({ ...wi, steps: Math.round(v - stepsNow) })}
              fmt={(v) => `${F.n(v)} steps${vsNow(v - stepsNow, (d) => F.n(Math.abs(d)))}`}
            />
            <p className="note" style={{ margin: '6px 0 0' }}>
              Both start at this twin's 28-day average
              {b.sleep.mean == null || b.steps.mean == null
                ? ' (or a typical value where there are no readings yet)'
                : ''}
              . Move them to see the effect.
            </p>
            {whatIfOn && (
              <button className="btn sm ghost" onClick={() => setWi({ sleep: 0, steps: 0 })}>
                Reset
              </button>
            )}
          </Card>
          {r && (
            <Card title="Why this readiness score">
              {r.parts.map((p) => (
                <div key={p.label} className="part">
                  <span>{p.label}</span>
                  <span className="bar">
                    <i
                      style={{
                        left: p.z < 0 ? `${50 + (p.z / 2.5) * 50}%` : '50%',
                        width: `${(Math.abs(p.z) / 2.5) * 50}%`,
                        background: p.z < 0 ? '#dc2626' : '#16a34a',
                      }}
                    />
                  </span>
                </div>
              ))}
              <p className="note">
                Bars show how far the latest reading sits from this twin's own normal.
              </p>
            </Card>
          )}
        </div>
      </div>
      <Card title="All measures" style={{ marginTop: 16 }}>
        <div className="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Measure</th>
                <th>28-day average</th>
                <th>Change per week</th>
                <th>In 30 days</th>
                {whatIfOn && <th>In 30 days with what-if</th>}
              </tr>
            </thead>
            <tbody>
              {summary.map(({ m: mm, avg, wk, f0, f1 }) => (
                <tr key={mm.key} onClick={() => setK(mm.key)} className="clickable">
                  <td>{mm.label}</td>
                  <td>
                    {fmtM(mm, avg)} {mm.unit}
                  </td>
                  <td
                    className={
                      wk == null || mm.good === 'none' || !wkR(mm, wk)
                        ? ''
                        : wk > 0 === (mm.good === 'up')
                          ? 'good'
                          : 'badc'
                    }
                  >
                    {wk == null
                      ? '—'
                      : `${Number(wkR(mm, wk)) > 0 ? '+' : ''}${fmtM(mm, wkR(mm, wk))}`}
                  </td>
                  <td>{fmtM(mm, f0)}</td>
                  {whatIfOn && (
                    <td>
                      <b>{fmtM(mm, f1)}</b>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid g2" style={{ marginTop: 16 }}>
        <Card
          title="Add or update a day"
          sub="Saving a date that already has a reading replaces it."
        >
          <form onSubmit={addReading} className="stack">
            <label className="f">Date</label>
            <input
              type="date"
              value={form.day}
              max={today()}
              onChange={(e) => setForm({ ...form, day: e.target.value })}
              required
            />
            <div className="grid g3">
              {METRICS.map((mm) => (
                <div key={mm.key} className="stack">
                  <label className="f">
                    {mm.label} {mm.unit && <span className="note">({mm.unit})</span>}
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={mm.min}
                    max={mm.max}
                    value={form[mm.key]}
                    onChange={(e) => setForm({ ...form, [mm.key]: e.target.value })}
                  />
                </div>
              ))}
            </div>
            <label className="f">Note</label>
            <input
              value={form.note}
              maxLength={200}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Optional, e.g. late flight"
            />
            {err && <div className="err">{err}</div>}
            <div className="row">
              <span className="sp" />
              <button className="btn" disabled={busy}>
                {busy ? 'Saving…' : 'Save reading'}
              </button>
            </div>
          </form>
        </Card>
        <Card title="Recent readings" sub={`${rows.length} in total`}>
          <div className="tbl-wrap" style={{ maxHeight: 430 }}>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>RHR</th>
                  <th>HRV</th>
                  <th>Sleep</th>
                  <th>Steps</th>
                  <th>Wt</th>
                  <th>Stress</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows
                  .slice(-60)
                  .reverse()
                  .map((x) => (
                    <tr key={x.id} title={x.note}>
                      <td>{x.day}</td>
                      <td>{x.rhr ?? ''}</td>
                      <td>{x.hrv ?? ''}</td>
                      <td>{x.sleep ?? ''}</td>
                      <td>{x.steps != null ? Math.round(x.steps).toLocaleString() : ''}</td>
                      <td>{x.weight ?? ''}</td>
                      <td>{x.stress ?? ''}</td>
                      <td>
                        <button
                          className="btn sm ghost"
                          onClick={() => del(x.id)}
                          aria-label={`Delete ${x.day}`}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      <Modal open={edit} onClose={() => setEdit(false)} title={`Edit ${twin.name}`}>
        <TwinForm
          initial={twin}
          onSave={async (v) => {
            const res = await api(`/api/twins/${twin.id}`, { method: 'PATCH', body: v });
            setTwin(res.twin);
            setEdit(false);
            router.refresh();
          }}
          onDelete={async () => {
            if (!confirm(`Delete ${twin.name} and all ${rows.length} readings?`)) return;
            await api(`/api/twins/${twin.id}`, { method: 'DELETE', body: {} });
            router.push('/');
            router.refresh();
          }}
        />
      </Modal>
      <Modal open={paste} onClose={() => setPaste(false)} title="Paste readings" wide>
        <p className="note">
          Paste CSV or rows copied from a spreadsheet. With a header row, columns are matched by
          name (date, resting HR, HRV, sleep, steps, weight, stress). Without one, use that order.
          Existing dates are replaced.
        </p>
        <textarea
          rows={10}
          className="mono"
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder={'date,rhr,hrv,sleep,steps,weight,stress\n2026-12-01,62,51,7.2,8400,70.5,4'}
        />
        {pasteErr && <div className="err">{pasteErr}</div>}
        <div className="row" style={{ marginTop: 10 }}>
          <span className="sp" />
          <button className="btn" onClick={doPaste}>
            Import
          </button>
        </div>
      </Modal>
    </>
  );
}
