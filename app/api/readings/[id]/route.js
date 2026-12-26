import { handler, int, str, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const DELETE = handler(db, async ({ user, params }) => {
  const r = await db.q('DELETE FROM vp_readings WHERE id = $1 AND user_id = $2 RETURNING id', [
    int(params.id),
    user.id,
  ]);
  if (!r.length) throw fail(404, 'Reading not found.');
  return { ok: true };
});
