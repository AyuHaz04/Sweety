import { useState, useEffect, useCallback } from 'react';
import { api, SLOTS, today, level } from './api.js';
import MonthChart from './Chart.jsx';
import ReadingForm from './ReadingForm.jsx';

function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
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

function ReadingForm({ date, editing, onDone, onCancel }) {
  const [slot, setSlot] = useState(editing?.slot || 'morning');
  const [value, setValue] = useState(editing?.value ?? '');
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault(); setError('');
    try {
      const body = { date, slot, value: value === '' ? '' : Number(value) };
      editing ? await api(`/readings/${editing.id}`, { method: 'PUT', body }) : await api('/readings', { method: 'POST', body });
      setValue(''); onDone();
    } catch (err) { setError(err.message); }
  }
  return (
    <form className="row" onSubmit={submit}>
      <select value={slot} onChange={(e) => setSlot(e.target.value)}>
        {Object.entries(SLOTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
      <input type="number" placeholder="mg/dl" value={value} onChange={(e) => setValue(e.target.value)} aria-label="Glucose value" />
      <button className="primary">{editing ? 'Save' : 'Add reading'}</button>
      {editing && <button type="button" onClick={onCancel}>Cancel</button>}
      {error && <div className="error full" role="alert">{error}</div>}
    </form>
  );
}

function Stat({ title, r }) {
  return (
    <div className="card stat">
      <h3>{title}</h3>
      <div className="muted small">{r.from === r.to ? r.from : `${r.from} → ${r.to}`}</div>
      {r.empty ? <p className="muted">No readings yet — nothing to report for this period. 🌱</p> : (
        <dl>
          <div><dt>Highest</dt><dd className={level(r.highest)}>{r.highest}</dd></div>
          <div><dt>Lowest</dt><dd className={level(r.lowest)}>{r.lowest}</dd></div>
          <div><dt>Average</dt><dd>{r.average.toFixed(1)}</dd></div>
          <div><dt>Readings</dt><dd>{r.count}</dd></div>
        </dl>
      )}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [date, setDate] = useState(today());
  const [report, setReport] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try { setReport(await api(`/reports?date=${date}`)); setError(''); }
    catch (err) { if (err.message === 'Please log in.') logout(); else setError(err.message); }
  }, [date]);

  useEffect(() => { if (localStorage.getItem('token')) setUser({}); }, []);
  useEffect(() => { if (user) load(); }, [user, load]);

  const logout = () => { localStorage.removeItem('token'); setUser(null); setReport(null); };
  async function remove(id) {
    if (!confirm('Delete this reading?')) return;
    try { await api(`/readings/${id}`, { method: 'DELETE' }); load(); } catch (err) { setError(err.message); }
  }

  if (!user) return <Auth onAuth={setUser} />;
  return (
    <main>
      <header>
        <h1>🩸 Sweety</h1>
        <div className="row">
          <input type="date" max={today()} value={date} onChange={(e) => { setDate(e.target.value); setEditing(null); }} aria-label="Select date" />
          <button onClick={logout}>Log out</button>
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
    </main>
  );
}
