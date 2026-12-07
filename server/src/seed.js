import bcrypt from 'bcryptjs';
import { pool } from './db.js';
const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
const hash = await bcrypt.hash('demo1234', 10);
await pool.query('DELETE FROM users WHERE email=$1', ['demo@sweety.app']);
const { rows } = await pool.query(
  'INSERT INTO users (name,email,password_hash) VALUES ($1,$2,$3) RETURNING id', ['Demo User', 'demo@sweety.app', hash]);
for (let d = 0; d < 45; d++) {
  const day = new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  const n = d % 5 === 4 ? 2 : 4; // some days have fewer readings
  for (const slot of slots.slice(0, n)) {
    const base = slot === 'morning' ? 100 : 145;
    await pool.query('INSERT INTO readings (user_id,reading_date,slot,value) VALUES ($1,$2,$3,$4)',
      [rows[0].id, day, slot, base + Math.floor(Math.random() * 50)]);
  }
}
console.log('Seeded demo user: demo@sweety.app / demo1234');
await pool.end();
