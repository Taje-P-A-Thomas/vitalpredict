import { handler, int, fail } from '@pillar/core/route';
import { toCSV } from '@pillar/core/fmt';
import { db, getTwin } from '@/lib/db';
export const dynamic = 'force-dynamic';
export const GET = handler(db, async ({ user, params }) => {
  const d = await getTwin(user.id, int(params.id));
  if (!d) throw fail(404, 'Twin not found.');
  const csv = toCSV([
    ['date', 'resting_hr', 'hrv_ms', 'sleep_h', 'steps', 'weight_kg', 'stress_1_10', 'note'],
    ...d.readings.map((r) => [r.day, r.rhr, r.hrv, r.sleep, r.steps, r.weight, r.stress, r.note]),
  ]);
  return new Response(csv, {
    headers: {
      'content-type': 'text/csv',
      'content-disposition': `attachment; filename="twin-${d.twin.id}.csv"`,
    },
  });
});
