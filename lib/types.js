// Shapes of the records this app reads and sends (type checking only; nothing here runs).
// Dates arrive in the browser as ISO strings, because records pass through plain().

/** @typedef {'rhr' | 'hrv' | 'sleep' | 'steps' | 'weight' | 'stress'} MetricKey */

/**
 * A wellness measure the app tracks, with its valid range and how to show it.
 * @typedef {object} Metric
 * @property {MetricKey} key
 * @property {string} label
 * @property {string} unit
 * @property {'up' | 'down' | 'none'} good which direction is better
 * @property {number} min
 * @property {number} max
 * @property {string} color
 * @property {number} d decimals shown
 */

/**
 * One day's readings for a twin; a measure not taken that day is null.
 * @typedef {{ id: number, day: string, note: string } & Record<MetricKey, number | null>} Reading
 */

/**
 * A digital twin (a person whose readings are tracked).
 * @typedef {object} Twin
 * @property {number} id
 * @property {string} name
 * @property {number | null} age
 * @property {'F' | 'M' | 'X' | ''} sex
 * @property {number | null} height_cm
 * @property {string} goal
 * @property {string} notes
 * @property {string} color
 * @property {string} created_at
 * @property {number} [n] number of readings (in the list)
 * @property {string | null} [last_day] the latest reading's day (in the list)
 */

/** @typedef {{ mean: number | null, sd: number, n: number }} Stat */
/** A twin's normal range per measure, over its last 28 readings. */
/** @typedef {Record<MetricKey, Stat>} Baseline */
/** @typedef {{ label: string, z: number, w: number }} ReadinessPart */
/** @typedef {{ score: number, parts: ReadinessPart[] }} Readiness */
/** @typedef {{ i: number, v: number, lo: number, hi: number }} ForecastPoint */
/** @typedef {{ sleep?: number, steps?: number }} WhatIf extra hours of sleep and steps a day */

/** @typedef {import('./econ.js').Inputs} Inputs */
/**
 * A saved unit-economics scenario.
 * @typedef {{ id: number, name: string, inputs: Inputs, notes: string, updated_at: string }} Model
 */

export {};
