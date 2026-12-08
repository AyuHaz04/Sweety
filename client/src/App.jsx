import { useState, useEffect, useCallback } from 'react';
import { api, SLOTS, today, level } from './api.js';
import MonthChart from './Chart.jsx';
import ReadingForm from './ReadingForm.jsx';
import Stat from './Stat.jsx';
import DoctorCard from './DoctorCard.jsx';
import DoctorApp from './DoctorApp.jsx';

function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'patient' });
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setError('');
    try {
      const d = await api(`/auth/${mode}`, { method: 'POST', body: f });
      localStorage.setItem('token', d.token); onAuth(d.user);
    } catch (err) { setError(err.message); }
  }
  return (
    <form className="card auth" onSubmit={submit}>
      <h1>🩸 Sweety</h1>
      <p className="muted">{mode === 'login' ? 'Log in to track your glucose' : 'Create your account'}</p>
      {mode === 'register' && <input placeholder="Name" value={f.name} onChange={set('name')} />}
      {mode === 'register' && (
        <select value={f.role} onChange={set('role')} aria-label="Account type">
          <option value="patient">I'm a patient</option>
          <option value="doctor">I'm a doctor</option>
        </select>
      )}
      <input placeholder="Email" type="email" value={f.email} onChange={set('email')} />
      <input placeholder="Password" type="password" value={f.password} onChange={set('password')} />
      {error && <div className="error" role="alert">{error}</div>}
      <button className="primary">{mode === 'login' ? 'Log in' : 'Sign up'}</button>
      <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
        {mode === 'login' ? 'New here? Sign up' : 'Have an account? Log in'}
      </button>
    </form>
  );
}

function PatientApp({ onLogout }) {
  const [date, setDate] = useState(today());
  const [report, setReport] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try { setReport(await api(`/reports?date=${date}`)); setError(''); }
    catch (err) { if (err.message === 'Please log in.') onLogout(); else setError(err.message); }
  }, [date]);

  useEffect(() => { load(); }, [load]);

  async function remove(id) {
    if (!confirm('Delete this reading?')) return;
    try { await api(`/readings/${id}`, { method: 'DELETE' }); load(); } catch (err) { setError(err.message); }
  }

  return (
    <main>
      <header>
        <h1>🩸 Sweety</h1>
        <div className="row">
          <input type="date" max={today()} value={date} onChange={(e) => { setDate(e.target.value); setEditing(null); }} aria-label="Select date" />
          <button onClick={onLogout}>Log out</button>
        </div>
      </header>
      {error && <div className="error" role="alert">{error}</div>}
      <section className="card">
        <h2>{editing ? 'Edit reading' : `Add a reading for ${date}`}</h2>
        <ReadingForm key={editing?.id || 'new'} date={date} editing={editing}
          onDone={() => { setEditing(null); load(); }} onCancel={() => setEditing(null)} />
      </section>
      <section className="card">
        <h2>Readings on {date}</h2>
        {!report ? <p className="muted">Loading…</p> : report.daily.readings.length === 0
          ? <p className="muted">No readings for this day yet. Add your first one above.</p>
          : <ul className="list">{report.daily.readings.map((r) => (
              <li key={r.id}>
                <span>{SLOTS[r.slot]}</span>
                <strong className={level(r.value)}>{r.value} <small>mg/dl</small></strong>
                <span className="actions"><button onClick={() => setEditing(r)}>Edit</button><button className="danger" onClick={() => remove(r.id)}>Delete</button></span>
              </li>))}</ul>}
      </section>
      {report && <div className="grid">
        <Stat title="Daily report" r={report.daily} />
        <Stat title="Month-to-date" r={report.mtd} />
        <Stat title="Last month" r={report.monthly} />
      </div>}
      {report && <MonthChart date={date} refresh={report} />}
      <DoctorCard />
    </main>
  );
}

export default function App() {
  const [me, setMe] = useState(null);
  const [checking, setChecking] = useState(!!localStorage.getItem('token'));

  useEffect(() => {
    if (!checking) return;
    api('/me').then(setMe).catch(() => localStorage.removeItem('token')).finally(() => setChecking(false));
  }, []);

  const logout = () => { localStorage.removeItem('token'); setMe(null); };

  if (checking) return null;
  if (!me) return <Auth onAuth={setMe} />;
  return me.role === 'doctor' ? <DoctorApp onLogout={logout} /> : <PatientApp onLogout={logout} />;
}