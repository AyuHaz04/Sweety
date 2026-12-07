import { useState } from 'react';
import { api, SLOTS } from './api.js';

export default function ReadingForm({ date, editing, onDone, onCancel }) {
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