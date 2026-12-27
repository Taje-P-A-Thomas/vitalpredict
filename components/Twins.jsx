'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageHead, Card, Modal, Empty, Kpi } from '@pillar/core/ui';
import { api, F } from '@pillar/core/fmt';
import { MK, baseline, readiness, band, flags, forecast } from '@/lib/twin';
import TwinChart from './TwinChart';
import TwinForm from './TwinForm';
import { useDateFormat } from '@pillar/core/date-format';

/**
 * @param {{ twins: import('@/lib/types').Twin[], readings: Record<number, import('@/lib/types').Reading[]> }} props
 */
export default function Twins({ twins, readings }) {
  const df = useDateFormat();
  const router = useRouter();
  const [add, setAdd] = useState(false);
  const cards = twins.map((t) => {
    const rows = readings[t.id] || [];
    const b = baseline(rows);
    const r = readiness(rows[rows.length - 1], baseline(rows.slice(0, -1)));
    return { t, rows, b, r, fl: flags(rows), fc: forecast(rows, 'hrv', 30) };
  });
  // Cards with a readiness score.
  const scored = /** @type {(typeof cards[number] & { r: import('@/lib/types').Readiness })[]} */ (
    cards.filter((c) => c.r)
  );
  return (
    <>
      <PageHead
        title="Twins"
        sub="Each twin is a fictional person built from daily wellness readings."
      >
        <button className="btn" onClick={() => setAdd(true)}>
          New twin
        </button>
      </PageHead>
      {twins.length ? (
        <>
          <div className="grid g4" style={{ marginBottom: 16 }}>
            <Kpi label="Twins" value={twins.length} />
            <Kpi
              label="Readings stored"
              value={F.n(cards.reduce((s, c) => s + c.rows.length, 0))}
            />
            <Kpi
              label="Average readiness"
              value={
                scored.length
                  ? Math.round(scored.reduce((s, c) => s + c.r.score, 0) / scored.length)
                  : '—'
              }
              note="Latest reading vs each twin's own normal"
            />
            <Kpi
              label="Things to look at"
              value={cards.reduce((s, c) => s + c.fl.length, 0)}
              tone={cards.some((c) => c.fl.length) ? 'warn' : 'ok'}
            />
          </div>
          <div className="grid g3">
            {cards.map(({ t, rows, b, r, fl, fc }) => {
              const [tone, word] = band(r?.score);
              const last = rows[rows.length - 1];
              const h30 = fc?.[29]?.v;
              return (
                <Link
                  key={t.id}
                  href={`/twins/${t.id}`}
                  className="card twin-card"
                  style={{ borderTop: `4px solid ${t.color}` }}
                >
                  <div className="row">
                    <b style={{ fontSize: 16 }}>{t.name}</b>
                    <span className="sp" />
                    {r && (
                      <span className={'tag ' + tone}>
                        {r.score} · {word}
                      </span>
                    )}
                  </div>
                  <div className="note">
                    {[t.age && `${t.age}`, t.sex, t.goal].filter(Boolean).join(' · ')}
                  </div>
                  <TwinChart
                    rows={rows}
                    k="hrv"
                    metric={MK.hrv}
                    fc={fc}
                    days={45}
                    color={t.color}
                    spark
                  />
                  <div className="mini">
                    <span>
                      <b>{last?.rhr ?? '—'}</b> bpm
                    </span>
                    <span>
                      <b>{last?.hrv ?? '—'}</b> ms HRV
                    </span>
                    <span>
                      <b>{last?.sleep ?? '—'}</b> h sleep
                    </span>
                  </div>
                  <div className="note">
                    {rows.length} readings{t.last_day ? `, last ${F.d(t.last_day, df)}` : ''}
                    {h30 != null && b.hrv.mean
                      ? ` · HRV heading ${h30 > b.hrv.mean ? 'up' : 'down'} to about ${Math.round(h30)} ms in 30 days`
                      : ''}
                  </div>
                  {fl.length > 0 && (
                    <div className="flag">
                      {fl[0]}
                      {fl.length > 1 ? ` (+${fl.length - 1} more)` : ''}
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </>
      ) : (
        <Card>
          <Empty title="No twins yet">
            Create one and add daily readings, or paste a CSV from a wearable export.
          </Empty>
        </Card>
      )}
      <Modal open={add} onClose={() => setAdd(false)} title="New twin">
        <TwinForm
          onSave={async (v) => {
            const r = await api('/api/twins', { body: v });
            router.push(`/twins/${r.twin.id}`);
          }}
        />
      </Modal>
    </>
  );
}
