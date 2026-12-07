export const SLOTS = {
  morning: 'Morning (fasting)', after_breakfast: 'After breakfast',
  after_lunch: 'After lunch', after_dinner: 'After dinner',
};
export const todayStr = () => new Date().toISOString().slice(0, 10);

/** Pure validation. `existing` = the user's other readings on that date: [{slot}]. Returns an error string or null. */
export function validateReading({ date, slot, value }, existing = [], today = todayStr()) {
  if (value === undefined || value === null || value === '') return 'Please enter a glucose value.';
  const n = Number(value);
  if (!Number.isInteger(n) || n < 40 || n > 600) return 'Value must be between 40 and 600 mg/dl.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || Number.isNaN(Date.parse(date))) return 'Please choose a valid date.';
  if (date > today) return 'Date cannot be in the future.';
  if (!SLOTS[slot]) return 'Please choose a valid time slot.';
  if (existing.some((r) => r.slot === slot)) return `You already have an ${SLOTS[slot]} reading for this date.`;
  if (existing.length >= 4) return 'You can add only 4 readings per day.';
  return null;
}
