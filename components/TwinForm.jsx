'use client';
import { useState } from 'react';
const COLORS = ['#be123c', '#7c3aed', '#059669', '#2563eb', '#d97706', '#0891b2', '#475569'];
/** @param {{ initial?: any, onSave: (v: any) => any, onDelete?: () => any }} props */
export default function TwinForm({ initial = {}, onSave, onDelete }) {
  const [v, setV] = useState({
    name: '',
    age: '',
    sex: '',
    height_cm: '',
    goal: '',
    notes: '',
    color: '#be123c',
    ...initial,
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await onSave(v);
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  }
  return (
    <form className="stack" onSubmit={submit}>
      <label className="f">Name</label>
      <input
        value={v.name}
        onChange={set('name')}
        maxLength={60}
        required
        autoFocus
        placeholder="Use a made-up name"
      />
      <div className="grid g3">
        <div className="stack">
          <label className="f">Age</label>
          <input type="number" min="13" max="110" value={v.age ?? ''} onChange={set('age')} />
        </div>
        <div className="stack">
          <label className="f">Sex</label>
          <select value={v.sex} onChange={set('sex')}>
            <option value="">Not set</option>
            <option value="F">F</option>
            <option value="M">M</option>
            <option value="X">X</option>
          </select>
        </div>
        <div className="stack">
          <label className="f">Height (cm)</label>
          <input
            type="number"
            min="100"
            max="250"
            value={v.height_cm ?? ''}
            onChange={set('height_cm')}
          />
        </div>
      </div>
      <label className="f">Goal</label>
      <input value={v.goal} onChange={set('goal')} maxLength={140} />
      <label className="f">Notes</label>
      <textarea rows={2} value={v.notes} onChange={set('notes')} maxLength={1000} />
      <label className="f">Colour</label>
      <div className="row" style={{ gap: 6 }}>
        {COLORS.map((c) => (
          <button
            type="button"
            key={c}
            onClick={() => setV({ ...v, color: c })}
            className={'swatch' + (v.color === c ? ' on' : '')}
            style={{ background: c }}
            aria-label={c}
          />
        ))}
      </div>
      <p className="note">
        Please don't enter a real person's health data here. This is a modelling sandbox.
      </p>
      {err && <div className="err">{err}</div>}
      <div className="row">
        {onDelete && (
          <button type="button" className="btn ghost" onClick={onDelete}>
            Delete twin
          </button>
        )}
        <span className="sp" />
        <button className="btn" disabled={busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  );
}
