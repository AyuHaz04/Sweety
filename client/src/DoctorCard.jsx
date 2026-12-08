import { useState, useEffect } from 'react';
import { api } from './api.js';

// Lets a patient choose which doctor can see their reports.
export default function DoctorCard() {
  const [doctor, setDoctor] = useState(null);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState({ text: '', bad: false });

  useEffect(() => { api('/me').then((m) => setDoctor(m.doctor_name ? { name: m.doctor_name, email: m.doctor_email } : null)); }, []);

  async function save(e) {
    e.preventDefault();
    try {
      const d = await api('/me/doctor', { method: 'PUT', body: { email } });
      setDoctor(d.doctor_name ? { name: d.doctor_name, email: d.doctor_email } : null);
      setEmail('');
      setMsg({ text: d.doctor_name ? 'Doctor assigned.' : 'Doctor removed.', bad: false });
    } catch (err) { setMsg({ text: err.message, bad: true }); }
  }

  return (
    <section className="card">
      <h2>My doctor</h2>
      <p className="muted">
        {doctor ? `${doctor.name} (${doctor.email}) can view your reports.` : 'No doctor assigned. Your reports are private.'}
      </p>
      <form className="row" onSubmit={save}>
        <input type="email" placeholder="Doctor's email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Doctor email" />
        <button className="primary">Assign</button>
        {doctor && <button type="button" onClick={() => api('/me/doctor', { method: 'PUT', body: { email: '' } }).then(() => { setDoctor(null); setMsg({ text: 'Doctor removed.', bad: false }); })}>Remove</button>}
      </form>
      {msg.text && <div className={msg.bad ? 'error' : 'muted small'} role={msg.bad ? 'alert' : undefined}>{msg.text}</div>}
    </section>
  );
}