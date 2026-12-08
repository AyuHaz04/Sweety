import { pool } from './db.js';
import { getReport } from './reports.js';
import { todayStr } from './validation.js';

export function doctorRoutes(app, auth, wrap) {
  const onlyDoctor = (req, res, next) =>
    req.role === 'doctor' ? next() : res.status(403).json({ error: 'Doctor accounts only.' });

  app.get('/api/me', auth, wrap(async (req, res) => {
    const { rows } = await pool.query(
      `SELECT u.id, u.name, u.role, d.name AS doctor_name, d.email AS doctor_email
       FROM users u LEFT JOIN users d ON d.id = u.doctor_id WHERE u.id=$1`, [req.userId]);
    if (!rows[0]) return res.status(401).json({ error: 'Please log in.' });
    res.json(rows[0]);
  }));

  // A patient assigns themselves to a doctor by the doctor's email (empty email = remove).
  app.put('/api/me/doctor', auth, wrap(async (req, res) => {
    if (req.role !== 'patient') return res.status(403).json({ error: 'Only patients can choose a doctor.' });
    const email = (req.body.email || '').trim().toLowerCase();
    if (!email) {
      await pool.query('UPDATE users SET doctor_id=NULL WHERE id=$1', [req.userId]);
      return res.json({ doctor_name: null, doctor_email: null });
    }
    const d = await pool.query("SELECT id, name, email FROM users WHERE email=$1 AND role='doctor'", [email]);
    if (!d.rowCount) return res.status(404).json({ error: 'No doctor account found with that email.' });
    await pool.query('UPDATE users SET doctor_id=$1 WHERE id=$2', [d.rows[0].id, req.userId]);
    res.json({ doctor_name: d.rows[0].name, doctor_email: d.rows[0].email });
  }));

  app.get('/api/doctor/patients', auth, onlyDoctor, wrap(async (req, res) => {
    const { rows } = await pool.query('SELECT id, name, email FROM users WHERE doctor_id=$1 ORDER BY name', [req.userId]);
    res.json(rows);
  }));

  // A doctor may only read reports of patients assigned to them.
  app.get('/api/doctor/patients/:id/reports', auth, onlyDoctor, wrap(async (req, res) => {
    const id = Number(req.params.id);
    const own = await pool.query('SELECT 1 FROM users WHERE id=$1 AND doctor_id=$2', [id, req.userId]);
    if (!own.rowCount) return res.status(404).json({ error: 'Patient not found.' });
    const date = req.query.date || todayStr();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'Please choose a valid date.' });
    res.json((await getReport(id, date)).report);
  }));
}