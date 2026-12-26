import { handler, int, fail } from '@pillar/core/route';
import { db } from '@/lib/db';
import { project } from '@/lib/econ';
export const dynamic = 'force-dynamic';
export const GET = handler(db, async ({ user, params }) => {
  const m = await db.one('SELECT * FROM vp_models WHERE id = $1 AND user_id = $2', [
    int(params.id),
    user.id,
  ]);
  if (!m) throw fail(404, 'Model not found.');
  const p = project(m.inputs);
  return {
    name: m.name,
    unit: p.unit,
    breakEven: p.breakEven,
    zero: p.zero,
    minCash: p.minCash,
    end: p.end,
  };
});
