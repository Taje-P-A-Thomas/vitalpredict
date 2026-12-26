import { handler, int, str, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { clean } from '@/lib/econ';
export const dynamic = 'force-dynamic';
export const GET = handler(db, async ({ user }) => ({
  models: plain(await db.q('SELECT * FROM vp_models WHERE user_id = $1 ORDER BY id', [user.id])),
}));
export const POST = handler(db, async ({ user, body }) => {
  const name = str(body.name, 60);
  if (!name) throw fail(400, 'Name the model.');
  const { n } = await db.one('SELECT count(*)::int AS n FROM vp_models WHERE user_id = $1', [
    user.id,
  ]);
  if (n >= 30) throw fail(400, 'You can keep up to 30 models.');
  let inputs = body.inputs;
  if (body.copy_from != null) {
    const src = await db.one('SELECT inputs FROM vp_models WHERE id = $1 AND user_id = $2', [
      int(body.copy_from),
      user.id,
    ]);
    if (!src) throw fail(404, 'Model to copy not found.');
    inputs = { ...src.inputs, ...(body.inputs || {}) };
  }
  return {
    model: plain(
      await db.one(
        'INSERT INTO vp_models (user_id, name, inputs, notes) VALUES ($1,$2,$3,$4) RETURNING *',
        [user.id, name, clean(inputs), str(body.notes, 500)],
      ),
    ),
  };
});
