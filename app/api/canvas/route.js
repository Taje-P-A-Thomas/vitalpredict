import { handler, int, str, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { CANVAS } from '@/lib/econ';
export const dynamic = 'force-dynamic';
export const GET = handler(db, async ({ user }) => ({
  blocks:
    (await db.one('SELECT blocks FROM vp_canvas WHERE user_id = $1', [user.id]))?.blocks || {},
}));
export const PUT = handler(db, async ({ user, body }) => {
  /** @type {Record<string, string>} */
  const blocks = {};
  for (const [k] of CANVAS) blocks[k] = str(body?.blocks?.[k], 3000);
  const r = await db.one(
    'INSERT INTO vp_canvas (user_id, blocks, updated_at) VALUES ($1,$2,now()) ON CONFLICT (user_id) DO UPDATE SET blocks = EXCLUDED.blocks, updated_at = now() RETURNING blocks, updated_at',
    [user.id, blocks],
  );
  return plain(r);
});
