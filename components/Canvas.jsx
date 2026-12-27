'use client';
import { useState } from 'react';
import { PageHead, useAutosave, SaveState } from '@pillar/core/ui';
import { api, download } from '@pillar/core/fmt';
import { CANVAS } from '@/lib/econ';
/** @type {Record<string, string>} */
const HINT = {
  partners: 'Who helps you deliver?',
  activities: 'What must you do well?',
  resources: 'What do you need to own or have?',
  value: 'Why do people choose you?',
  relationships: 'How do you keep them?',
  channels: 'How do you reach them?',
  segments: 'Who is it for?',
  costs: 'Biggest costs',
  revenue: 'How money comes in',
};
/** @param {{ initial: Record<string, string> }} props */
export default function Canvas({ initial }) {
  const [b, setB] = useState(
    /** @returns {Record<string, string>} */ () =>
      Object.fromEntries(CANVAS.map(([k]) => [k, initial[k] || ''])),
  );
  const state = useAutosave(b, (v) => api('/api/canvas', { method: 'PUT', body: { blocks: v } }));
  const md = () =>
    CANVAS.map(
      ([k, l]) =>
        `## ${l}\n${
          (b[k] || '')
            .split('\n')
            .filter(Boolean)
            .map((x) => `- ${x}`)
            .join('\n') || '-'
        }`,
    ).join('\n\n');
  const box = (/** @type {string} */ k) => {
    const l = /** @type {[string, string]} */ (CANVAS.find((c) => c[0] === k))[1];
    return (
      <div className={'bmc-box ' + k} key={k}>
        <label>{l}</label>
        <span className="note">{HINT[k]}</span>
        <textarea
          value={b[k]}
          maxLength={3000}
          onChange={(e) => setB({ ...b, [k]: e.target.value })}
          placeholder="One idea per line"
        />
      </div>
    );
  };
  return (
    <>
      <PageHead
        title="Business Model Canvas"
        sub="The venture behind the twin. Edits save as you type."
      >
        <SaveState state={state} />
        <button
          className="btn ghost"
          onClick={() =>
            download(
              'business-model-canvas.md',
              `# VitalPredict business model canvas\n\n${md()}\n`,
              'text/markdown',
            )
          }
        >
          Download
        </button>
      </PageHead>
      <div className="bmc">
        {[
          'partners',
          'activities',
          'resources',
          'value',
          'relationships',
          'channels',
          'segments',
          'costs',
          'revenue',
        ].map(box)}
      </div>
      <p className="note" style={{ marginTop: 10 }}>
        Concept only. Partner names and segments are examples, not agreements.
      </p>
    </>
  );
}
