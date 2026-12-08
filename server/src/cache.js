import Redis from 'ioredis';

// Redis is optional: without REDIS_URL (or if Redis is down) every call quietly becomes a cache miss.
const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1, enableOfflineQueue: false })
  : null;
redis?.on('error', () => {});

const TTL_SECONDS = 300;
// Each user has a version number. Bumping it makes all of that user's cached reports unreachable at once.
const versionKey = (uid) => `report-version:${uid}`;

export async function cacheGet(uid, date) {
  if (!redis) return null;
  try {
    const v = (await redis.get(versionKey(uid))) || '0';
    const hit = await redis.get(`report:${uid}:${v}:${date}`);
    return hit ? JSON.parse(hit) : null;
  } catch { return null; }
}

export async function cacheSet(uid, date, value) {
  if (!redis) return;
  try {
    const v = (await redis.get(versionKey(uid))) || '0';
    await redis.set(`report:${uid}:${v}:${date}`, JSON.stringify(value), 'EX', TTL_SECONDS);
  } catch { /* ignore */ }
}

/** Call whenever a reading is added, edited or deleted. */
export async function invalidate(uid) {
  if (!redis) return;
  try { await redis.incr(versionKey(uid)); } catch { /* ignore */ }
}