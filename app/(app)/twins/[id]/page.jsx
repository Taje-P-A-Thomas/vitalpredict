import { notFound } from 'next/navigation';
import { requireUser } from '@pillar/core/auth';
import { db, getTwin } from '@/lib/db';
import TwinDetail from '@/components/TwinDetail';
export const dynamic = 'force-dynamic';
/** @param {Pick<import('@pillar/core/meta').PageProps, 'params'>} props */
export default async function Page({ params }) {
  const user = await requireUser(db);
  const id = Number.parseInt((await params).id, 10);
  const data = Number.isFinite(id) ? await getTwin(user.id, id) : null;
  if (!data) notFound();
  return <TwinDetail key={id} data={data} />;
}
