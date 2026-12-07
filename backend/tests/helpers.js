// Shared test helpers.
import { loadConfig } from '../src/config.js';
import { createApp } from '../src/app.js';
import { createCache } from '../src/cache.js';
import { createPool } from '../src/db.js';
import { todayInLagos } from '../src/validation.js';

// Tests delete data, so they must only ever touch a database whose name ends in "_test".
export function testDatabaseUrl() {
  const url = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || '';
  const name = url ? new URL(url).pathname.slice(1) : '';
  if (!name.endsWith('_test')) {
    throw new Error(
      `Refusing to run tests against "${name || 'nothing'}". ` +
        'Set TEST_DATABASE_URL (or DATABASE_URL) to a database ending in _test.',
    );
  }
  return url;
}

export function testRedisUrl() {
  return process.env.TEST_REDIS_URL || process.env.REDIS_URL || '';
}

// Builds an app wired to the test database and the test Redis.
// "close" shuts both down at the end of a test file.
export function buildTestApp(overrides = {}, { redisUrl = testRedisUrl() } = {}) {
  const pool = createPool(testDatabaseUrl());
  const cache = createCache(redisUrl, { log: () => {} });
  const config = { ...loadConfig({}), rateLimitMax: 1000, ...overrides };
  const app = createApp({ pool, cache, config, logRequests: false });
  const close = async () => {
    await pool.end();
    await cache.close();
  };
  return { app, pool, cache, close };
}

// A date "days" from today in Lagos that is not a Sunday.
export function futureWeekday(days = 7) {
  const [y, m, d] = todayInLagos().split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  if (date.getUTCDay() === 0) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function nextSunday() {
  const [y, m, d] = todayInLagos().split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + 1));
  while (date.getUTCDay() !== 0) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function validBooking(extra = {}) {
  return {
    fullName: 'Test Patient',
    email: 'test.patient@example.com',
    phone: '+234 800 000 1234',
    clinic: 'lagos',
    specialty: 'Cardiology',
    doctor: 'tunde-bakare',
    preferredDate: futureWeekday(),
    preferredTime: 'morning',
    reason: 'Routine check-up',
    consent: true,
    ...extra,
  };
}
