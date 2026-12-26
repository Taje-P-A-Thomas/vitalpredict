import { handler, int, str, fail } from '@pillar/core/route';
import { db, plain } from '@/lib/db';
import { listTwins } from '@/lib/db';
import { twinFields } from '@/lib/fields';
export const dynamic = 'force-dynamic';
export const GET = handler(db, async ({ user }) => ({ twins: await listTwins(user.id) }));
export const POST = handler(db, async ({ user, body }) => {
  const t = twinFields(body);
  const { n } = await db.one('SELECT count(*)::int AS n FROM vp_twins WHERE user_id = $1', [
    user.id,
  ]);
  if (n >= 20) throw fail(400, 'You can keep up to 20 twins.');
  return {
    twin: plain(
      await db.one(
        'INSERT INTO vp_twins (user_id, name, age, sex, height_cm, goal, notes, color) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
        [user.id, t.name, t.age, t.sex, t.height_cm, t.goal, t.notes, t.color],
      ),
    ),
  };
});
