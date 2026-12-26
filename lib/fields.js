import { str, num, date, fail } from '@pillar/core/route';
import { METRICS } from './twin.js';
export function twinFields(b, cur = {}) {
  const v = { ...cur, ...b };
  const name = str(v.name, 60);
  if (!name) throw fail(400, 'Give the twin a name.');
  const age =
    v.age === '' || v.age == null ? null : Math.round(Math.min(110, Math.max(13, num(v.age, 30))));
  const h =
    v.height_cm === '' || v.height_cm == null
      ? null
      : Math.min(250, Math.max(100, num(v.height_cm, 170)));
  return {
    name,
    age,
    sex: ['F', 'M', 'X', ''].includes(v.sex) ? v.sex : '',
    height_cm: h,
    goal: str(v.goal, 140),
    notes: str(v.notes, 1000),
    color: /^#[0-9a-f]{6}$/i.test(v.color || '') ? v.color : '#be123c',
  };
}
// Returns a cleaned reading or throws with a row-specific message.
export function readingFields(b, label = '') {
  const day = date(b.day);
  if (!day) throw fail(400, `${label}Date must be YYYY-MM-DD.`);
  if (day > new Date(Date.now() + 864e5).toISOString().slice(0, 10))
    throw fail(400, `${label}Date is in the future.`);
  const o = { day, note: str(b.note, 200) };
  let any = false;
  for (const m of METRICS) {
    const raw = b[m.key];
    if (raw === '' || raw == null) {
      o[m.key] = null;
      continue;
    }
    const x = Number(raw);
    if (!Number.isFinite(x) || x < m.min || x > m.max)
      throw fail(400, `${label}${m.label} should be between ${m.min} and ${m.max}.`);
    o[m.key] = x;
    any = true;
  }
  if (!any) throw fail(400, `${label}Enter at least one reading.`);
  return o;
}
