import bcrypt from 'bcryptjs';
import { pool } from './db.js';

const slots = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];
const make = async (name, email, password, role, doctorId = null) => {
  await pool.query('DELETE FROM users WHERE email=$1', [email]);
  const { rows } = await pool.query(
    'INSERT INTO users (name,email,password_hash,role,doctor_id) VALUES ($1,$2,$3,$4,$5) RETURNING id',
    [name, email, await bcrypt.hash(password, 10), role, doctorId]);
  return rows[0].id;
};

const doctorId = await make('Dr. Demo', 'doctor@sweety.app', 'doctor1234', 'doctor');
const patientId = await make('Demo User', 'demo@sweety.app', 'demo1234', 'patient', doctorId);

for (let d = 0; d < 45; d++) {
  const day = new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  const n = d % 5 === 4 ? 2 : 4; // some days have fewer readings
  for (const slot of slots.slice(0, n)) {
    const base = slot === 'morning' ? 100 : 145;
    await pool.query('INSERT INTO readings (user_id,reading_date,slot,value) VALUES ($1,$2,$3,$4)',
      [patientId, day, slot, base + Math.floor(Math.random() * 50)]);
  }
}
console.log('Seeded patient demo@sweety.app / demo1234 and doctor doctor@sweety.app / doctor1234');
await pool.end();