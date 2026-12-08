import 'dotenv/config';
import Redis from 'ioredis';
import { Queue, Worker } from 'bullmq';
import { todayStr } from './validation.js';
import { usersToRemind, reminderMessage } from './reminders.js';

const connection = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', { maxRetriesPerRequest: null });
const queue = new Queue('reminders', { connection });

// Repeats every day at 20:00 (server time). Safe to run on every start: the scheduler is upserted.
await queue.upsertJobScheduler('daily-reminder', { pattern: '0 20 * * *' }, { name: 'send-reminders' });

new Worker('reminders', async () => {
  const users = await usersToRemind(todayStr());
  users.forEach((u) => console.log(`[reminder] ${reminderMessage(u.name, u.count)} <${u.email}>`));
  return { reminded: users.length };
}, { connection });

console.log('Reminder worker running (daily at 20:00).');
if (process.argv.includes('--now')) await queue.add('send-reminders-now', {}); // run once immediately, for demos