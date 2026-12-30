// The tables that hold each account's own records: used for "Download my data" and the
// owner view's record counts (see @pillar/core/account and @pillar/core/admin).
/** @type {import('@pillar/core/db').OwnedTable[]} */
export const OWNED = [
  { key: 'twins', label: 'Digital twins', table: 'vp_twins' },
  { key: 'readings', label: 'Daily readings', table: 'vp_readings' },
  { key: 'canvas', label: 'Venture canvas', table: 'vp_canvas', order: 'user_id' },
  { key: 'models', label: 'Economic models', table: 'vp_models' },
];
