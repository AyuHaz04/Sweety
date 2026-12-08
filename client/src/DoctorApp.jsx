import { useState, useEffect } from 'react';
import { api, SLOTS, today, level } from './api.js';
import Stat from './Stat.jsx';

export default function DoctorApp({ onLogout }) {
  const [patients, setPatients] = useState(null);
  const [selected, setSelected] = useState(null);
  const [date, setDate] = useState(today());
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/doctor/patients').then(setPatients).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!selected) return;
    setReport(null);
    api(`/doctor/patients/${selected.id}/reports?date=${date}`)
      .then((r) => { setReport(r); setError(''); })
      .catch((e) => setError(e.message));
  }, [selected, date]);

  return (
    <main>
      <header>
        <h1>🩺 Sweety · Doctor</h1>
        <div className="row">
          <input type="date" max={today()} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Select date" />
          <button onClick={onLogout}>Log out</button>
        </div>
      </header>
      {error && <div className="error" role="alert">{error}</div>}

      <section className="card">
        <h2>Your patients</h2>
        {!patients ? <p className="muted">Loading…</p> : patients.length === 0 ? (
          <p className="muted">No patients yet. Ask patients to add your email under "My doctor".</p>
        ) : (
          <div className="row">
            {patients.map((p) => (
              <button key={p.id} className={`pill ${selected?.id === p.id ? 'active' : ''}`} onClick={() => setSelected(p)}>
                {p.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {selected && report && (
        <>
          <section className="card">
            <h2>{selected.name}: readings on {date}</h2>
            {report.daily.readings.length === 0 ? <p className="muted">No readings for this day.</p> : (
              <ul className="list doctor-list">
                {report.daily.readings.map((r) => (
                  <li key={r.id}>
                    <span>{SLOTS[r.slot]}</span>
                    <strong className={level(r.value)}>{r.value} <small>mg/dl</small></strong>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <div className="grid">
            <Stat title="Daily report" r={report.daily} />
            <Stat title="Month-to-date" r={report.mtd} />
            <Stat title="Last month" r={report.monthly} />
          </div>
        </>
      )}
    </main>
  );
}