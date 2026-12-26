import { requireUser } from '@pillar/core/auth';
import { db, listTwins, twinReadings } from '@/lib/db';
import Twins from '@/components/Twins';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const user = await requireUser(db);
  const twins = await listTwins(user.id);
  return (
    <Twins
      twins={twins}
      readings={await twinReadings(
        user.id,
        twins.map((t) => t.id),
      )}
    />
  );
}
