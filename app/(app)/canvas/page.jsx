import { requireUser } from '@pillar/core/auth';
import { db } from '@/lib/db';
import Canvas from '@/components/Canvas';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const user = await requireUser(db);
  const r = await db.one('SELECT blocks FROM vp_canvas WHERE user_id = $1', [user.id]);
  return <Canvas initial={r?.blocks || {}} />;
}
