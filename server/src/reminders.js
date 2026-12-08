import { pool } from './db.js';

export const reminderMessage = (name, count) =>
  count === 0
    ? `${name}, you haven't logged any glucose readings today.`
    : `${name}, you have logged ${count} of 4 readings today.`;

/** Patients with fewer than 4 readings on the given date (0 readings included). */
export async function usersToRemind(date) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, COUNT(r.id)::int AS count
     FROM users u LEFT JOIN readings r ON r.user_id = u.id AND r.reading_date = $1
     WHERE u.role = 'patient'
     GROUP BY u.id HAVING COUNT(r.id) < 4 ORDER BY u.id`, [date]);
  return rows;
}