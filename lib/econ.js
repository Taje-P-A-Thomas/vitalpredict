// Pure unit-economics model for a subscription + B2B licence venture. All money in USD.
/** @typedef {typeof DEFAULT_INPUTS} Inputs */
/** @typedef {keyof Inputs} InputKey */
export const DEFAULT_INPUTS = {
  b2c_price: 9.99,
  b2c_new: 400,
  b2c_growth: 5,
  b2c_churn: 5.5,
  b2c_cac: 28,
  annual_mix: 30,
  annual_discount: 20,
  b2b_price: 450,
  b2b_seats: 40,
  b2b_new: 2,
  b2b_churn: 1.5,
  b2b_cac: 2200,
  device_cost: 0,
  device_share: 0,
  cogs_pct: 14,
  payment_pct: 3.5,
  support_per_user: 0.6,
  fixed_monthly: 18000,
  start_cash: 250000,
  months: 36,
};
/** @type {Array<[string, Array<[InputKey, string, string, number]>]>} group, [field, label, unit, step] */
export const INPUT_META = [
  [
    'Consumer plan',
    [
      ['b2c_price', 'Price per month', 'US$', 0.5],
      ['b2c_new', 'New subscribers in month 1', '', 10],
      ['b2c_growth', 'Growth in new subscribers', '%/mo', 0.5],
      ['b2c_churn', 'Monthly churn', '%', 0.1],
      ['b2c_cac', 'Cost to acquire (CAC)', 'US$', 1],
      ['annual_mix', 'Share on annual plans', '%', 5],
      ['annual_discount', 'Annual plan discount', '%', 1],
    ],
  ],
  [
    'Clinics, gyms & employers',
    [
      ['b2b_price', 'Licence per month', 'US$', 10],
      ['b2b_seats', 'Members per licence', '', 5],
      ['b2b_new', 'New licences per month', '', 1],
      ['b2b_churn', 'Monthly licence churn', '%', 0.1],
      ['b2b_cac', 'Cost to win a licence', 'US$', 100],
    ],
  ],
  [
    'Costs',
    [
      ['cogs_pct', 'Cloud & data cost', '% of revenue', 0.5],
      ['payment_pct', 'Payment fees', '% of revenue', 0.1],
      ['support_per_user', 'Support per active user', 'US$/mo', 0.1],
      ['device_cost', 'Wearable subsidy per new user', 'US$', 1],
      ['device_share', 'New users getting a wearable', '%', 5],
      ['fixed_monthly', 'Team & fixed costs', 'US$/mo', 500],
      ['start_cash', 'Starting cash', 'US$', 5000],
      ['months', 'Months to project', '', 6],
    ],
  ],
];
/** @param {unknown} v @param {number} d */
const n = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
/**
 * Every input as a number within its allowed range; missing or bad values take the default.
 * @param {Record<string, unknown>} [inp]
 * @returns {Inputs}
 */
export function clean(inp = {}) {
  const o = /** @type {Inputs} */ ({});
  for (const [k, d] of Object.entries(DEFAULT_INPUTS))
    o[/** @type {InputKey} */ (k)] = Math.max(0, n(inp[k], d));
  for (const k of /** @type {InputKey[]} */ ([
    'b2c_churn',
    'b2b_churn',
    'annual_mix',
    'annual_discount',
    'cogs_pct',
    'payment_pct',
    'device_share',
  ]))
    o[k] = Math.min(100, o[k]);
  o.b2c_growth = Math.min(50, o.b2c_growth);
  o.months = Math.round(Math.min(60, Math.max(6, o.months)));
  return o;
}
/**
 * @typedef {Record<'arpu' | 'gm' | 'b2cMargin' | 'b2bMargin' | 'b2cCac' | 'b2cLife' | 'b2bLife'
 *   | 'b2cLtv' | 'b2bLtv' | 'b2cPayback' | 'b2bPayback' | 'b2cRatio' | 'b2bRatio', number>} UnitEcon
 */
/** @typedef {ReturnType<typeof project>} Projection */
/** @typedef {Projection['rows'][number]} MonthRow */
/**
 * Month-by-month projection plus unit economics.
 * @param {Record<string, unknown>} [raw] inputs as entered
 */
export function project(raw) {
  const p = clean(raw);
  const rows = [];
  let subs = 0,
    lic = 0,
    cash = p.start_cash,
    cumNet = 0;
  /** @type {number | null} */
  let breakEven = null;
  /** @type {number | null} */
  let zero = null;
  const arpu = p.b2c_price * (1 - (p.annual_mix / 100) * (p.annual_discount / 100));
  for (let m = 1; m <= p.months; m++) {
    const newSubs = p.b2c_new * (1 + p.b2c_growth / 100) ** (m - 1);
    const lost = subs * (p.b2c_churn / 100);
    subs = subs - lost + newSubs;
    const lostL = lic * (p.b2b_churn / 100);
    lic = lic - lostL + p.b2b_new;
    const revB2C = subs * arpu,
      revB2B = lic * p.b2b_price,
      rev = revB2C + revB2B;
    const users = subs + lic * p.b2b_seats;
    const varCost = (rev * (p.cogs_pct + p.payment_pct)) / 100 + users * p.support_per_user;
    const acq =
      newSubs * p.b2c_cac +
      p.b2b_new * p.b2b_cac +
      newSubs * (p.device_share / 100) * p.device_cost;
    const net = rev - varCost - acq - p.fixed_monthly;
    cash += net;
    cumNet += net;
    if (breakEven == null && rev - varCost - p.fixed_monthly - acq >= 0) breakEven = m;
    if (zero == null && cash < 0) zero = m;
    rows.push({
      m,
      subs,
      lic,
      users,
      revB2C,
      revB2B,
      rev,
      varCost,
      acq,
      fixed: p.fixed_monthly,
      net,
      cash,
      mrr: rev,
    });
  }
  const gm = 1 - (p.cogs_pct + p.payment_pct) / 100;
  const b2cMargin = arpu * gm - p.support_per_user,
    b2bMargin = p.b2b_price * gm - p.b2b_seats * p.support_per_user;
  const b2cCac = p.b2c_cac + (p.device_share / 100) * p.device_cost;
  const unit = /** @type {UnitEcon} */ ({
    arpu,
    gm,
    b2cMargin,
    b2bMargin,
    b2cCac,
    b2cLife: p.b2c_churn ? 100 / p.b2c_churn : Infinity,
    b2bLife: p.b2b_churn ? 100 / p.b2b_churn : Infinity,
    b2cLtv: p.b2c_churn ? b2cMargin / (p.b2c_churn / 100) : Infinity,
    b2bLtv: p.b2b_churn ? b2bMargin / (p.b2b_churn / 100) : Infinity,
    b2cPayback: b2cMargin > 0 ? b2cCac / b2cMargin : Infinity,
    b2bPayback: b2bMargin > 0 ? p.b2b_cac / b2bMargin : Infinity,
  });
  unit.b2cRatio = b2cCac ? unit.b2cLtv / b2cCac : Infinity;
  unit.b2bRatio = p.b2b_cac ? unit.b2bLtv / p.b2b_cac : Infinity;
  const minCash = Math.min(...rows.map((r) => r.cash));
  return { inputs: p, rows, unit, breakEven, zero, minCash, end: rows[rows.length - 1] };
}
/** @type {[string, string][]} block key and title */
export const CANVAS = [
  ['partners', 'Key partners'],
  ['activities', 'Key activities'],
  ['resources', 'Key resources'],
  ['value', 'Value propositions'],
  ['relationships', 'Customer relationships'],
  ['channels', 'Channels'],
  ['segments', 'Customer segments'],
  ['costs', 'Cost structure'],
  ['revenue', 'Revenue streams'],
];
