import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { validateReading, todayStr } from './validation.js';
import { reportRanges } from './dates.js';

const SECRET = process.env.JWT_SECRET || 'dev-secret';
const COLS = `id, to_char(reading_date,'YYYY-MM-DD') AS date, slot, value`;
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    req.userId = jwt.verify(token, SECRET).id;
    next();
  } catch { res.status(401).json({ error: 'Please log in.' }); }
}

export const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/auth/register', wrap(async (req, res) => {
  const { name = '', email = '', password = '' } = req.body;
  if (!name.trim()) return res.status(400).json({ error: 'Name is required.' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  const hash = await bcrypt.hash(password, 10);
  try {
    const { rows } = await pool.query(
      'INSERT INTO users (name,email,password_hash) VALUES ($1,$2,$3) RETURNING id,name',
      [name.trim(), email.toLowerCase(), hash]);
    res.status(201).json({ token: jwt.sign({ id: rows[0].id }, SECRET, { expiresIn: '7d' }), user: rows[0] });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' });
    throw e;
  }
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const { email = '', password = '' } = req.body;
  const { rows } = await pool.query('SELECT * FROM users WHERE email=$1', [email.toLowerCase()]);
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password, u.password_hash)))
    return res.status(401).json({ error: 'Incorrect email or password.' });
  res.json({ token: jwt.sign({ id: u.id }, SECRET, { expiresIn: '7d' }), user: { id: u.id, name: u.name } });
}));

app.get('/api/readings/series', auth, wrap(async (req, res) => {
  const month = req.query.month || todayStr().slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return res.status(400).json({ error: 'Month must look like 2026-10.' });
  const [y, m] = month.split('-').map(Number);
  const from = `${month}-01`;
  const to = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); // last day of month
  const { rows } = await pool.query(
    `SELECT ${COLS} FROM readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3 ORDER BY reading_date`,
    [req.userId, from, to]);
  res.json({ month, daysInMonth: Number(to.slice(8)), data: rows });
}));

app.get('/api/readings', auth, wrap(async (req, res) => {
  const { date } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const where = date ? 'user_id=$1 AND reading_date=$2' : 'user_id=$1';
  const args = date ? [req.userId, date] : [req.userId];
  const total = (await pool.query(`SELECT COUNT(*)::int c FROM readings WHERE ${where}`, args)).rows[0].c;
  const { rows } = await pool.query(
    `SELECT ${COLS} FROM readings WHERE ${where} ORDER BY reading_date DESC, id LIMIT ${limit} OFFSET ${(page - 1) * limit}`, args);
  res.json({ data: rows, page, limit, total });
}));

async function sameDay(userId, date, exceptId = 0) {
  const { rows } = await pool.query(
    'SELECT slot FROM readings WHERE user_id=$1 AND reading_date=$2 AND id<>$3', [userId, date, exceptId]);
  return rows;
}

app.post('/api/readings', auth, wrap(async (req, res) => {
  const { date, slot, value } = req.body;
  const err = validateReading(req.body, await sameDay(req.userId, date), todayStr());
  if (err) return res.status(400).json({ error: err });
  const { rows } = await pool.query(
    `INSERT INTO readings (user_id,reading_date,slot,value) VALUES ($1,$2,$3,$4) RETURNING ${COLS}`,
    [req.userId, date, slot, Number(value)]);
  res.status(201).json(rows[0]);
}));

app.put('/api/readings/:id', auth, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const { date, slot, value } = req.body;
  const own = await pool.query('SELECT id FROM readings WHERE id=$1 AND user_id=$2', [id, req.userId]);
  if (!own.rowCount) return res.status(404).json({ error: 'Reading not found.' });
  const err = validateReading(req.body, await sameDay(req.userId, date, id), todayStr());
  if (err) return res.status(400).json({ error: err });
  const { rows } = await pool.query(
    `UPDATE readings SET reading_date=$1, slot=$2, value=$3 WHERE id=$4 RETURNING ${COLS}`,
    [date, slot, Number(value), id]);
  res.json(rows[0]);
}));

app.delete('/api/readings/:id', auth, wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM readings WHERE id=$1 AND user_id=$2', [Number(req.params.id), req.userId]);
  if (!r.rowCount) return res.status(404).json({ error: 'Reading not found.' });
  res.status(204).end();
}));

app.get('/api/reports', auth, wrap(async (req, res) => {
  const date = req.query.date || todayStr();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'Please choose a valid date.' });
  const ranges = reportRanges(date);
  const out = {};
  for (const [key, { from, to }] of Object.entries(ranges)) {
    const { rows } = await pool.query(
      `SELECT MAX(value) highest, MIN(value) lowest, ROUND(AVG(value),1)::float average, COUNT(*)::int count
       FROM readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3`, [req.userId, from, to]);
    out[key] = { from, to, ...rows[0], empty: rows[0].count === 0 };
  }
  out.daily.readings = (await pool.query(
    `SELECT ${COLS} FROM readings WHERE user_id=$1 AND reading_date=$2
     ORDER BY array_position(ARRAY['morning','after_breakfast','after_lunch','after_dinner'], slot)`,
    [req.userId, date])).rows;
  res.json(out);
}));

app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Something went wrong.' }); });
