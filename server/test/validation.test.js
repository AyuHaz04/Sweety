import test from 'node:test';
import assert from 'node:assert/strict';
import { validateReading } from '../src/validation.js';
import { reportRanges } from '../src/dates.js';

const today = '2026-10-15';
const ok = { date: '2026-10-15', slot: 'morning', value: 110 };

test('accepts a valid reading', () => assert.equal(validateReading(ok, [], today), null));
test('requires a value', () => assert.equal(validateReading({ ...ok, value: '' }, [], today), 'Please enter a glucose value.'));
test('rejects out-of-range and non-integer values', () => {
  for (const v of [39, 601, 100.5, 'abc'])
    assert.equal(validateReading({ ...ok, value: v }, [], today), 'Value must be between 40 and 600 mg/dl.');
  assert.equal(validateReading({ ...ok, value: 40 }, [], today), null);
  assert.equal(validateReading({ ...ok, value: 600 }, [], today), null);
});
test('rejects future dates', () =>
  assert.equal(validateReading({ ...ok, date: '2026-10-16' }, [], today), 'Date cannot be in the future.'));
test('rejects duplicate slot per day', () =>
  assert.equal(validateReading({ ...ok, slot: 'after_lunch' }, [{ slot: 'after_lunch' }], today),
    'You already have an After lunch reading for this date.'));
test('rejects a 5th reading in a day', () =>
  assert.equal(validateReading(ok, [1, 2, 3, 4].map(() => ({ slot: 'x' })), today), 'You can add only 4 readings per day.'));

test('report ranges match the spec example', () => {
  assert.deepEqual(reportRanges('2026-10-15'), {
    daily: { from: '2026-10-15', to: '2026-10-15' },
    mtd: { from: '2026-10-01', to: '2026-10-15' },
    monthly: { from: '2026-09-01', to: '2026-09-30' } });
});
test('monthly report crosses year boundary', () =>
  assert.deepEqual(reportRanges('2026-01-10').monthly, { from: '2025-12-01', to: '2025-12-31' }));
