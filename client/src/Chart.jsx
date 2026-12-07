import { useState, useEffect } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceArea } from 'recharts';
import { api, SLOTS } from './api.js';

const COLORS = { morning: '#e2455a', after_breakfast: '#f59e0b', after_lunch: '#2563eb', after_dinner: '#7c3aed' };

export default function MonthChart({ date, refresh }) {
  const month = date.slice(0, 7);
  const [series, setSeries] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api(`/readings/series?month=${month}`)
      .then((d) => !cancelled && (setSeries(d), setError('')))
      .catch((e) => !cancelled && setError(e.message));
    return () => { cancelled = true; };
  }, [month, refresh]);

  if (error) return <div className="error">{error}</div>;
  if (!series) return null;

  // One row per calendar day; one key per slot, so each slot becomes its own line.
  const rows = Array.from({ length: series.daysInMonth }, (_, i) => ({ day: i + 1 }));
  series.data.forEach((r) => { rows[Number(r.date.slice(8)) - 1][r.slot] = r.value; });

  return (
    <section className="card">
      <h2>Glucose trend – {new Date(`${month}-01T00:00:00Z`).toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h2>
      {series.data.length === 0 ? (
        <p className="muted">No readings this month yet, so there's no trend to draw. 📈</p>
      ) : (
        <div className="chart">
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e3e7ef" />
              <ReferenceArea y1={70} y2={180} fill="#1f9d63" fillOpacity={0.08} />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis domain={[40, 'dataMax + 20']} unit="" tick={{ fontSize: 12 }} />
              <Tooltip labelFormatter={(d) => `Day ${d}`} formatter={(v, k) => [`${v} mg/dl`, SLOTS[k]]} />
              <Legend formatter={(k) => SLOTS[k]} />
              {Object.keys(SLOTS).map((slot) => (
                <Line key={slot} type="monotone" dataKey={slot} stroke={COLORS[slot]}
                  strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
          <p className="muted small">Shaded band = 70–180 mg/dl, a general reference range. Change the date above to view another month.</p>
        </div>
      )}
    </section>
  );
}