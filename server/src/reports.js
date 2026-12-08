import { pool } from './db.js';
import { reportRanges } from './dates.js';
import { cacheGet, cacheSet, invalidate } from './cache.js';

export { invalidate };

const COLS = `id, to_char(reading_date,'YYYY-MM-DD') AS date, slot, value`;

async function buildReport(userId, date) {
  const out = {};
  for (const [key, { from, to }] of Object.entries(reportRanges(date))) {
    const { rows } = await pool.query(
      `SELECT MAX(value) highest, MIN(value) lowest, ROUND(AVG(value),1)::float average, COUNT(*)::int count
       FROM readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3`, [userId, from, to]);
    out[key] = { from, to, ...rows[0], empty: rows[0].count === 0 };
  }
  out.daily.readings = (await pool.query(
    `SELECT ${COLS} FROM readings WHERE user_id=$1 AND reading_date=$2
     ORDER BY array_position(ARRAY['morning','after_breakfast','after_lunch','after_dinner'], slot)`,
    [userId, date])).rows;
  return out;
}

/** Returns { report, cached }. Reads Redis first; falls back to the database. */
export async function getReport(userId, date) {
  const hit = await cacheGet(userId, date);
  if (hit) return { report: hit, cached: true };
  const report = await buildReport(userId, date);
  await cacheSet(userId, date, report);
  return { report, cached: false };
}