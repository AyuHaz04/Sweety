import { level } from './api.js';

export default function Stat({ title, r }) {
  return (
    <div className="card stat">
      <h3>{title}</h3>
      <div className="muted small">{r.from === r.to ? r.from : `${r.from} → ${r.to}`}</div>
      {r.empty ? (
        <p className="muted">No readings yet — nothing to report for this period. 🌱</p>
      ) : (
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