import { handler, int, str, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { twinFields } from '@/lib/fields';
export const dynamic = 'force-dynamic';
export const PATCH = handler(db, async ({ user, params, body }) => {
  const id = int(params.id);
  const cur = await db.one('SELECT * FROM vp_twins WHERE id = $1 AND user_id = $2', [id, user.id]);
  if (!cur) throw fail(404, 'Twin not found.');
  const t = twinFields(body, cur);
  return {
    twin: plain(
      await db.one(
        'UPDATE vp_twins SET name=$1, age=$2, sex=$3, height_cm=$4, goal=$5, notes=$6, color=$7 WHERE id=$8 RETURNING *',
        [t.name, t.age, t.sex, t.height_cm, t.goal, t.notes, t.color, id],
      ),
    ),
  };
});
export const DELETE = handler(db, async ({ user, params }) => {
  const r = await db.q('DELETE FROM vp_twins WHERE id = $1 AND user_id = $2 RETURNING id', [
    int(params.id),
    user.id,
  ]);
  if (!r.length) throw fail(404, 'Twin not found.');
  return { ok: true };
});
