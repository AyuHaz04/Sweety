const iso = (d) => d.toISOString().slice(0, 10);
/** Date ranges for the three reports, relative to the selected date. */
export function reportRanges(date) {
  const [y, m] = date.split('-').map(Number);
  return {
    daily: { from: date, to: date },
    mtd: { from: `${date.slice(0, 7)}-01`, to: date },
    monthly: { from: iso(new Date(Date.UTC(y, m - 2, 1))), to: iso(new Date(Date.UTC(y, m - 1, 0))) },
  };
}
