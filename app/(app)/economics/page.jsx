import { requireUser } from '@pillar/core/auth';
import { db, plain } from '@/lib/db';
import Economics from '@/components/Economics';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const user = await requireUser(db);
  let models = await db.q('SELECT * FROM vp_models WHERE user_id = $1 ORDER BY id', [user.id]);
  if (!models.length)
    models = [
      await db.one(
        "INSERT INTO vp_models (user_id, name, inputs) VALUES ($1, 'My model', '{}') RETURNING *",
        [user.id],
      ),
    ];
  return <Economics models={plain(models)} />;
}
