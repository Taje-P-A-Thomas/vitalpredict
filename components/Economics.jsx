'use client';
import { useMemo, useState } from 'react';
import {
  PageHead,
  Card,
  Kpi,
  Chart,
  Num,
  Modal,
  Tabs,
  useAutosave,
  SaveState,
} from '@pillar/core/ui';
import { api, F, toCSV, download } from '@pillar/core/fmt';
import { INPUT_META, project, clean } from '@/lib/econ';

/** @param {number} v */
const usd = (v) => (Number.isFinite(v) ? F.m(v, 'USD', 0) : '∞');
/** @param {number} v */
const mo = (v) => (Number.isFinite(v) ? `${v.toFixed(1)} months` : 'never');
/** @param {number} v */
const x = (v) => (Number.isFinite(v) ? `${v.toFixed(1)}×` : '∞');
/** @typedef {import('@/lib/types').Model} Model */
/** @typedef {import('@/lib/econ').InputKey} InputKey */
/** @param {{ models: Model[] }} props */
export default function Economics({ models: initial }) {
  const [models, setModels] = useState(initial);
  const [id, setId] = useState(initial[0]?.id);
  const cur = models.find((m) => m.id === id);
  const [inp, setInp] = useState(cur ? clean(cur.inputs) : clean({}));
  const [view, setView] = useState('cash');
  const [save, setSave] = useState(/** @type {{ name: string, notes: string } | null} */ (null));
  const [err, setErr] = useState('');
  const state = useAutosave(
    inp,
    (v) =>
      cur &&
      api(`/api/models/${cur.id}`, { method: 'PATCH', body: { inputs: v } }).then((r) =>
        setModels((ms) => ms.map((m) => (m.id === r.model.id ? r.model : m))),
      ),
    [id],
  );
  const P = useMemo(() => project(inp), [inp]);
  const all = useMemo(
    () => models.map((m) => ({ m, p: project(m.id === id ? inp : m.inputs) })),
    [models, inp, id],
  );
  const pick = (/** @type {number} */ mid) => {
    const m = /** @type {Model} */ (models.find((z) => z.id === mid));
    setId(mid);
    setInp(clean(m.inputs));
  };
  const set = (/** @type {InputKey} */ k) => (/** @type {number} */ v) =>
    setInp((s) => ({ ...s, [k]: v }));
  const labels = P.rows.map((r) => `M${r.m}`);
  const u = P.unit;
  /** @param {import('react').FormEvent} e */
  async function saveAs(e) {
    e.preventDefault();
    setErr('');
    // The form is only on screen while save is set.
    const draft = /** @type {{ name: string, notes: string }} */ (save);
    try {
      const r = await api('/api/models', {
        body: { name: draft.name, inputs: inp, notes: draft.notes },
      });
      setModels((ms) => [...ms, r.model]);
      setId(r.model.id);
      setSave(null);
    } catch (x) {
      setErr(/** @type {Error} */ (x).message);
    }
  }
  async function delModel() {
    // The delete button belongs to the selected model.
    const model = /** @type {Model} */ (cur);
    if (models.length < 2 || !confirm(`Delete "${model.name}"?`)) return;
    await api(`/api/models/${model.id}`, { method: 'DELETE', body: {} });
    const rest = models.filter((m) => m.id !== model.id);
    setModels(rest);
    pick(rest[0].id);
  }
  const chart =
    view === 'cash' ? (
      <Chart
        kind="line"
        labels={labels}
        series={[
          { name: 'Cash balance', color: '#be185d', data: P.rows.map((r) => r.cash), area: true },
        ]}
        refLines={[{ v: 0, label: 'Out of cash', color: '#dc2626' }]}
        yFmt={(v) => F.k(v, 'USD')}
      />
    ) : view === 'rev' ? (
      <Chart
        kind="bar"
        labels={labels}
        stacks={[
          { name: 'Consumer', color: '#be185d', data: P.rows.map((r) => r.revB2C) },
          { name: 'Licences', color: '#7c3aed', data: P.rows.map((r) => r.revB2B) },
        ]}
        yFmt={(v) => F.k(v, 'USD')}
      />
    ) : view === 'users' ? (
      <Chart
        kind="line"
        labels={labels}
        series={[
          { name: 'Paying subscribers', color: '#be185d', data: P.rows.map((r) => r.subs) },
          {
            name: 'Users via licences',
            color: '#7c3aed',
            data: P.rows.map((r) => r.lic * inp.b2b_seats),
          },
        ]}
        yFmt={(v) => F.k(v)}
      />
    ) : (
      <Chart
        kind="line"
        labels={labels}
        series={[
          { name: 'Revenue', color: '#059669', data: P.rows.map((r) => r.rev) },
          {
            name: 'All costs',
            color: '#dc2626',
            data: P.rows.map((r) => r.varCost + r.acq + r.fixed),
          },
        ]}
        yFmt={(v) => F.k(v, 'USD')}
      />
    );
  return (
    <>
      <PageHead
        title="Unit economics"
        sub="Subscription plus licence model. All figures in US dollars, from your assumptions."
      >
        <select value={id} onChange={(e) => pick(+e.target.value)} style={{ width: 'auto' }}>
          {models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <SaveState state={state} />
        <button
          className="btn ghost"
          onClick={() => setSave({ name: `${cur?.name || 'Model'} copy`, notes: '' })}
        >
          Save as new
        </button>
        <button
          className="btn ghost"
          onClick={() =>
            download(
              `${cur?.name || 'model'}.csv`,
              toCSV([
                [
                  'month',
                  'subscribers',
                  'licences',
                  'revenue_usd',
                  'variable_costs',
                  'acquisition',
                  'fixed',
                  'net',
                  'cash',
                ],
                ...P.rows.map((r) => [
                  r.m,
                  r.subs.toFixed(0),
                  r.lic.toFixed(1),
                  r.rev.toFixed(2),
                  r.varCost.toFixed(2),
                  r.acq.toFixed(2),
                  r.fixed,
                  r.net.toFixed(2),
                  r.cash.toFixed(2),
                ]),
              ]),
              'text/csv',
            )
          }
        >
          CSV
        </button>
      </PageHead>
      <div className="grid g4" style={{ marginBottom: 16 }}>
        <Kpi
          label="Consumer LTV : CAC"
          value={x(u.b2cRatio)}
          note={`LTV ${usd(u.b2cLtv)} vs CAC ${usd(u.b2cCac)}`}
          tone={u.b2cRatio >= 3 ? 'ok' : u.b2cRatio >= 1 ? 'warn' : 'bad'}
        />
        <Kpi
          label="Consumer CAC payback"
          value={mo(u.b2cPayback)}
          note={`${usd(u.b2cMargin)} margin per subscriber per month`}
          tone={u.b2cPayback <= 12 ? 'ok' : u.b2cPayback <= 24 ? 'warn' : 'bad'}
        />
        <Kpi
          label="Licence LTV : CAC"
          value={x(u.b2bRatio)}
          note={`Payback ${mo(u.b2bPayback)}`}
          tone={u.b2bRatio >= 3 ? 'ok' : u.b2bRatio >= 1 ? 'warn' : 'bad'}
        />
        <Kpi
          label={P.zero ? 'Runs out of cash' : 'Lowest cash point'}
          value={P.zero ? `Month ${P.zero}` : usd(P.minCash)}
          note={
            P.breakEven
              ? `Monthly break-even in month ${P.breakEven}`
              : `No break-even within ${inp.months} months`
          }
          tone={P.zero ? 'bad' : 'ok'}
        />
      </div>
      <div className="grid econ-grid">
        <div className="stack">
          {INPUT_META.map(([title, fields]) => (
            <Card key={title} title={title}>
              <div className="grid g2">
                {fields.map(([k, l, suf, step]) => (
                  <div key={k} className="stack">
                    <Num
                      label={l}
                      suffix={suf}
                      value={inp[k]}
                      step={step}
                      min={0}
                      onChange={set(k)}
                    />
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
        <div className="stack">
          <Card
            title="Projection"
            right={
              <span className="note">
                Month {inp.months}: {usd(P.end.rev)} revenue / month, {F.n(P.end.subs, 0)}{' '}
                subscribers
              </span>
            }
          >
            <Tabs
              tabs={[
                ['cash', 'Cash'],
                ['rev', 'Revenue'],
                ['users', 'Users'],
                ['pl', 'Revenue vs costs'],
              ]}
              value={view}
              onChange={setView}
            />
            {chart}
          </Card>
          <Card title="Compare saved models">
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>LTV:CAC (consumer)</th>
                    <th>Payback</th>
                    <th>Break-even</th>
                    <th>Lowest cash</th>
                    <th>Revenue at end / mo</th>
                  </tr>
                </thead>
                <tbody>
                  {all.map(({ m, p }) => (
                    <tr
                      key={m.id}
                      className={m.id === id ? 'sel' : 'clickable'}
                      onClick={() => pick(m.id)}
                    >
                      <td>
                        <b>{m.name}</b>
                        <div className="note">{m.notes}</div>
                      </td>
                      <td>{x(p.unit.b2cRatio)}</td>
                      <td>{mo(p.unit.b2cPayback)}</td>
                      <td>{p.breakEven ? `Month ${p.breakEven}` : '—'}</td>
                      <td className={p.minCash < 0 ? 'badc' : ''}>{usd(p.minCash)}</td>
                      <td>{usd(p.end.rev)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {models.length > 1 && (
              <div className="row" style={{ marginTop: 8 }}>
                <span className="sp" />
                <button className="btn sm ghost" onClick={delModel}>
                  Delete this model
                </button>
              </div>
            )}
          </Card>
        </div>
      </div>
      <Modal open={!!save} onClose={() => setSave(null)} title="Save as a new model">
        {save && (
          <form className="stack" onSubmit={saveAs}>
            <label className="f">Name</label>
            <input
              value={save.name}
              maxLength={60}
              onChange={(e) => setSave({ ...save, name: e.target.value })}
              required
              autoFocus
            />
            <label className="f">Notes</label>
            <input
              value={save.notes}
              maxLength={500}
              onChange={(e) => setSave({ ...save, notes: e.target.value })}
            />
            {err && <div className="err">{err}</div>}
            <div className="row">
              <span className="sp" />
              <button className="btn">Save</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
