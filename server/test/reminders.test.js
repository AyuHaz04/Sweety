import test from 'node:test';
import assert from 'node:assert/strict';
import { reminderMessage } from '../src/reminders.js';

test('reminder for a user with no readings', () =>
  assert.equal(reminderMessage('Asha', 0), "Asha, you haven't logged any glucose readings today."));
test('reminder shows progress when some readings exist', () =>
  assert.equal(reminderMessage('Asha', 2), 'Asha, you have logged 2 of 4 readings today.'));