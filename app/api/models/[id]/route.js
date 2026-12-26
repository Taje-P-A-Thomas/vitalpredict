import { handler, int, str, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { clean } from '@/lib/econ';
export const dynamic = 'force-dynamic';
export const PATCH = handler(db, async ({ user, params, body }) => {
  const id = int(params.id);
  const cur = await db.one('SELECT * FROM vp_models WHERE id = $1 AND user_id = $2', [id, user.id]);
  if (!cur) throw fail(404, 'Model not found.');
  const name = body.name !== undefined ? str(body.name, 60) : cur.name;
  if (!name) throw fail(400, 'Name the model.');
  const inputs = body.inputs ? clean({ ...cur.inputs, ...body.inputs }) : cur.inputs;
  return {
    model: plain(
      await db.one(
        'UPDATE vp_models SET name=$1, inputs=$2, notes=$3, updated_at=now() WHERE id=$4 RETURNING *',
        [name, inputs, body.notes !== undefined ? str(body.notes, 500) : cur.notes, id],
      ),
    ),
  };
});
export const DELETE = handler(db, async ({ user, params }) => {
  const r = await db.q('DELETE FROM vp_models WHERE id = $1 AND user_id = $2 RETURNING id', [
    int(params.id),
    user.id,
  ]);
  if (!r.length) throw fail(404, 'Model not found.');
  return { ok: true };
});
