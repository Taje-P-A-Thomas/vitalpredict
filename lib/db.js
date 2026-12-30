import { createDb } from '@pillar/core/db';
import { OWNED } from './owned.js';
import { rng } from '@pillar/core/fmt';
import { DEFAULT_INPUTS } from './econ.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS vp_twins (
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES vp_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, age INT, sex TEXT NOT NULL DEFAULT '', height_cm REAL, goal TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#be185d', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS vp_readings (
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES vp_users(id) ON DELETE CASCADE,
  twin_id INT NOT NULL REFERENCES vp_twins(id) ON DELETE CASCADE, day DATE NOT NULL,
  rhr REAL, hrv REAL, sleep REAL, steps REAL, weight REAL, stress REAL, note TEXT NOT NULL DEFAULT '',
  UNIQUE (twin_id, day)
);
CREATE INDEX IF NOT EXISTS vp_readings_twin ON vp_readings (twin_id, day);
CREATE TABLE IF NOT EXISTS vp_canvas (
  user_id INT PRIMARY KEY REFERENCES vp_users(id) ON DELETE CASCADE, blocks JSONB NOT NULL DEFAULT '{}', updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS vp_models (
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES vp_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, inputs JSONB NOT NULL DEFAULT '{}', notes TEXT NOT NULL DEFAULT '', updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;
/**
 * @typedef {{ rhr: number, hrv: number, sleep: number, steps: number, weight: number, stress: number }} Vitals
 * @type {Array<[string, number, string, number, string, string, Vitals, Vitals, number]>}
 */
const TWINS = [
  // name, age, sex, height, goal, color, base {rhr,hrv,sleep,steps,weight,stress}, drift per day, gapRate
  [
    'Alex (sample)',
    34,
    'F',
    168,
    'Train for a 10K in March',
    '#be185d',
    { rhr: 64, hrv: 48, sleep: 6.8, steps: 7200, weight: 71, stress: 5 },
    { rhr: -0.06, hrv: 0.12, sleep: 0.006, steps: 25, weight: -0.03, stress: -0.015 },
    0.04,
  ],
  [
    'Jordan (sample)',
    46,
    'M',
    179,
    'Cut stress, sleep better',
    '#7c3aed',
    { rhr: 71, hrv: 34, sleep: 6.1, steps: 5200, weight: 92, stress: 7 },
    { rhr: 0.03, hrv: -0.05, sleep: -0.004, steps: -8, weight: 0.01, stress: 0.01 },
    0.08,
  ],
  [
    'Sam (sample)',
    27,
    'M',
    175,
    'Keep a steady routine',
    '#059669',
    { rhr: 58, hrv: 72, sleep: 7.6, steps: 10400, weight: 74, stress: 3 },
    { rhr: 0, hrv: 0, sleep: 0, steps: 0, weight: 0, stress: 0 },
    0.18,
  ],
];
const BLOCKS = {
  segments:
    'People who wear a fitness tracker and want to understand the numbers\nSmall gyms and physio clinics in Kingston and Montego Bay\nEmployers running staff wellness programmes',
  value:
    'One readiness score from data people already collect\nA personal "twin" that shows where habits are heading\nPlain-language nudges, no diagnosis\nClinic and coach dashboards across members',
  channels:
    'App stores\nGym and clinic partners onboarding members\nEmployer HR wellness budgets\nSocial content on sleep and training',
  relationships:
    'Self-serve app with weekly check-ins\nCoach-assisted plans through partners\nAccount manager for employer licences',
  revenue:
    'Consumer subscription (monthly or annual)\nPer-licence fee for gyms, clinics and employers\nOptional wearable bundle at a small margin',
  resources:
    'Data pipeline and twin model\nWearable integrations\nPrivacy and security programme (DPA 2020)\nSmall product and data team',
  activities:
    'Model development and validation of trends\nPartner onboarding\nPrivacy, consent and data protection\nContent and coaching library',
  partners:
    'Wearable makers\nGyms and physio clinics\nEmployers and insurers (wellness only)\nCloud and payment providers',
  costs:
    'Team salaries\nCloud and data storage\nCustomer acquisition\nWearable subsidies\nCompliance and security reviews',
};
/** @type {import('@pillar/core/db').SeedUser} */
export async function seedUser(c, uid) {
  const R = rng(uid * 977 + 13);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (const [name, age, sex, h, goal, color, b, d, gap] of TWINS) {
    const t = (
      await c.query(
        'INSERT INTO vp_twins (user_id, name, age, sex, height_cm, goal, color) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id',
        [uid, name, age, sex, h, goal, color],
      )
    ).rows[0].id;
    const rows = [];
    for (let i = 89; i >= 0; i--) {
      if (i > 0 && R() < gap) continue;
      const day = new Date(today.getTime() - i * 864e5);
      const x = 89 - i;
      const weekend = [0, 6].includes(day.getUTCDay());
      const sleep = b.sleep + d.sleep * x + (weekend ? 0.6 : 0) + (R() - 0.5) * 1.4;
      const stress = b.stress + d.stress * x + (weekend ? -1 : 0) + (R() - 0.5) * 2.2;
      const hrv =
        b.hrv + d.hrv * x + (sleep - b.sleep) * 2.5 - (stress - b.stress) * 1.5 + (R() - 0.5) * 9;
      const rhr =
        b.rhr + d.rhr * x - (sleep - b.sleep) * 0.8 + (stress - b.stress) * 0.6 + (R() - 0.5) * 3.5;
      const steps = b.steps + d.steps * x + (weekend ? -1500 : 0) + (R() - 0.5) * 4200;
      const weight = b.weight + d.weight * x + (R() - 0.5) * 0.7;
      rows.push([
        day.toISOString().slice(0, 10),
        +rhr.toFixed(0),
        +hrv.toFixed(0),
        +Math.max(3, sleep).toFixed(1),
        Math.max(500, Math.round(steps / 10) * 10),
        +weight.toFixed(1),
        Math.round(Math.min(10, Math.max(1, stress))),
      ]);
    }
    /** @type {string[]} */
    const vals = [];
    /** @type {(string | number)[]} */
    const ps = [];
    rows.forEach((r, i) => {
      vals.push(
        `($1,$2,$${i * 7 + 3},$${i * 7 + 4},$${i * 7 + 5},$${i * 7 + 6},$${i * 7 + 7},$${i * 7 + 8},$${i * 7 + 9})`,
      );
      ps.push(...r);
    });
    await c.query(
      `INSERT INTO vp_readings (user_id, twin_id, day, rhr, hrv, sleep, steps, weight, stress) VALUES ${vals.join(',')}`,
      [uid, t, ...ps],
    );
  }
  await c.query(
    'INSERT INTO vp_canvas (user_id, blocks) VALUES ($1,$2) ON CONFLICT (user_id) DO NOTHING',
    [uid, BLOCKS],
  );
  await c.query(
    'INSERT INTO vp_models (user_id, name, inputs, notes) VALUES ($1,$2,$3,$4),($1,$5,$6,$7)',
    [
      uid,
      'Base case',
      DEFAULT_INPUTS,
      'Consumer-led launch with a few gym partners.',
      'Partner-first',
      {
        ...DEFAULT_INPUTS,
        b2c_new: 150,
        b2c_cac: 18,
        b2b_new: 5,
        b2b_price: 520,
        b2b_cac: 1800,
        fixed_monthly: 20000,
      },
      'Win gyms and employers first; consumers arrive through them.',
    ],
  );
}
export const db = createDb({
  app: 'vitalpredict',
  prefix: 'vp_',
  schema: SCHEMA,
  seedUser,
  owned: OWNED,
});
/** @template T @param {T} x @returns {T} */
export const plain = (x) => JSON.parse(JSON.stringify(x));
export const READ_COLS =
  "id, to_char(day, 'YYYY-MM-DD') AS day, rhr, hrv, sleep, steps, weight, stress, note";
/** @typedef {import('./types.js').Twin} Twin */
/** @typedef {import('./types.js').Reading} Reading */
/** @param {number} uid @returns {Promise<Twin[]>} */
export async function listTwins(uid) {
  return plain(
    await db.q(
      `SELECT t.*, (SELECT count(*)::int FROM vp_readings r WHERE r.twin_id = t.id) AS n,
    (SELECT to_char(max(day), 'YYYY-MM-DD') FROM vp_readings r WHERE r.twin_id = t.id) AS last_day FROM vp_twins t WHERE t.user_id = $1 ORDER BY t.id`,
      [uid],
    ),
  );
}
/**
 * Each twin's readings, oldest first.
 * @param {number} uid
 * @param {number[]} ids
 * @returns {Promise<Record<number, Reading[]>>}
 */
export async function twinReadings(uid, ids) {
  if (!ids.length) return {};
  const rows = await db.q(
    `SELECT twin_id, ${READ_COLS} FROM vp_readings WHERE user_id = $1 AND twin_id = ANY($2) ORDER BY day`,
    [uid, ids],
  );
  /** @type {Record<number, Reading[]>} */
  const out = {};
  for (const r of plain(rows)) (out[r.twin_id] ||= []).push(r);
  return out;
}
/**
 * @param {number} uid
 * @param {number} id
 * @returns {Promise<{ twin: Twin, readings: Reading[] } | null>}
 */
export async function getTwin(uid, id) {
  const t = await db.one('SELECT * FROM vp_twins WHERE id = $1 AND user_id = $2', [id, uid]);
  if (!t) return null;
  const readings = await db.q(
    `SELECT ${READ_COLS} FROM vp_readings WHERE twin_id = $1 ORDER BY day`,
    [id],
  );
  return plain({ twin: t, readings });
}
