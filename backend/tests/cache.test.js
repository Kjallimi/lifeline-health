import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { waitForCache } from '../src/cache.js';
import { runSeed } from '../scripts/db-tools.js';
import { buildTestApp } from './helpers.js';

const { app, pool, cache, close } = buildTestApp();
beforeAll(async () => {
  await waitForCache(cache);
  await cache.clear();
});
afterAll(() => close());

describe('Redis cache (cache-aside)', () => {
  it('answers the first clinics request from PostgreSQL, the second from Redis', async () => {
    const first = await request(app).get('/api/clinics');
    const second = await request(app).get('/api/clinics');
    expect(first.headers['x-cache']).toBe('MISS');
    expect(second.headers['x-cache']).toBe('HIT');
    expect(second.body).toEqual(first.body);
  });

  it('keeps a separate cache entry for each doctor filter', async () => {
    const lagos = await request(app).get('/api/doctors?clinic=lagos');
    const abuja = await request(app).get('/api/doctors?clinic=abuja');
    const lagosAgain = await request(app).get('/api/doctors?clinic=lagos');
    expect(lagos.headers['x-cache']).toBe('MISS');
    expect(abuja.headers['x-cache']).toBe('MISS');
    expect(lagosAgain.headers['x-cache']).toBe('HIT');
    expect(lagosAgain.body.doctors.every((d) => d.clinic === 'lagos')).toBe(true);
  });

  it('never caches booking lookups, which hold patient data', async () => {
    const res = await request(app).get('/api/appointments/LH-ZZZZZZ');
    expect(res.headers['x-cache']).toBeUndefined();
  });

  it('is emptied by clear(), as the seed script does after changing data', async () => {
    await request(app).get('/api/clinics');
    await runSeed(pool, () => {});
    expect(await cache.clear()).toBeGreaterThan(0);
    const res = await request(app).get('/api/clinics');
    expect(res.headers['x-cache']).toBe('MISS');
  });

  it('still serves data from PostgreSQL when Redis is down', async () => {
    const down = buildTestApp({}, { redisUrl: 'redis://127.0.0.1:1' });
    const res = await request(down.app).get('/api/clinics');
    await down.close();
    expect(res.status).toBe(200);
    expect(res.body.clinics).toHaveLength(3);
    expect(res.headers['x-cache']).toBe('MISS');
  });

  it('marks responses BYPASS when caching is switched off', async () => {
    const off = buildTestApp({}, { redisUrl: '' });
    const res = await request(off.app).get('/api/clinics');
    await off.close();
    expect(res.headers['x-cache']).toBe('BYPASS');
  });
});
