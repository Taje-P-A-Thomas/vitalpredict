import { handler, int, str, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { READ_COLS } from '@/lib/db';
import { readingFields } from '@/lib/fields';
export const dynamic = 'force-dynamic';
const UPSERT = `INSERT INTO vp_readings (user_id, twin_id, day, rhr, hrv, sleep, steps, weight, stress, note) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
  ON CONFLICT (twin_id, day) DO UPDATE SET rhr=EXCLUDED.rhr, hrv=EXCLUDED.hrv, sleep=EXCLUDED.sleep,
  steps=EXCLUDED.steps, weight=EXCLUDED.weight, stress=EXCLUDED.stress, note=EXCLUDED.note RETURNING ${READ_COLS}`;
export const POST = handler(db, async ({ user, params, body }) => {
  const id = int(params.id);
  if (!(await db.one('SELECT id FROM vp_twins WHERE id = $1 AND user_id = $2', [id, user.id])))
    throw fail(404, 'Twin not found.');
  /** @type {Record<string, unknown>[]} */
  const list = Array.isArray(body.rows) ? body.rows : [body];
  if (!list.length) throw fail(400, 'Nothing to save.');
  if (list.length > 2000) throw fail(400, 'Paste up to 2,000 rows at a time.');
  const clean = list.map((r, i) => readingFields(r || {}, list.length > 1 ? `Row ${i + 1}: ` : ''));
  const { n } = await db.one('SELECT count(*)::int AS n FROM vp_readings WHERE twin_id = $1', [id]);
  if (n + clean.length > 5000) throw fail(400, 'A twin can hold up to 5,000 readings.');
  const saved = await db.tx(async (c) => {
    const out = [];
    for (const r of clean)
      out.push(
        (
          await c.query(UPSERT, [
            user.id,
            id,
            r.day,
            r.rhr,
            r.hrv,
            r.sleep,
            r.steps,
            r.weight,
            r.stress,
            r.note,
          ])
        ).rows[0],
      );
    return out;
  });
  return { saved: plain(saved) };
});
