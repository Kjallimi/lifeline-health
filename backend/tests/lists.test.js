import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { buildTestApp } from './helpers.js';

const { app, close } = buildTestApp();
afterAll(() => close());

describe('GET /api/clinics', () => {
  it('lists the three clinics with contact details', async () => {
    const res = await request(app).get('/api/clinics');
    expect(res.status).toBe(200);
    expect(res.body.clinics.map((c) => c.city)).toEqual(['Lagos', 'Abuja', 'Port Harcourt']);
    expect(res.body.clinics[0]).toHaveProperty('hoursWeekdays');
    expect(res.body.clinics[0]).toHaveProperty('phone');
  });
});

describe('GET /api/doctors', () => {
  it('lists all twelve doctors when no filter is given', async () => {
    const res = await request(app).get('/api/doctors');
    expect(res.status).toBe(200);
    expect(res.body.doctors).toHaveLength(12);
  });

  it('filters by clinic', async () => {
    const res = await request(app).get('/api/doctors?clinic=abuja');
    expect(res.status).toBe(200);
    expect(res.body.doctors).toHaveLength(4);
    expect(res.body.doctors.every((d) => d.clinic === 'abuja')).toBe(true);
  });

  it('filters by clinic and specialty together', async () => {
    const res = await request(app)
      .get('/api/doctors')
      .query({ clinic: 'port-harcourt', specialty: 'Cardiology' });
    expect(res.status).toBe(200);
    expect(res.body.doctors.map((d) => d.fullName)).toEqual(['Dr Kelechi Amadi']);
  });

  it('rejects an unknown specialty with a clear error', async () => {
    const res = await request(app).get('/api/doctors?specialty=Astrology');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('specialty');
  });

  it('treats a SQL injection attempt as plain text', async () => {
    const res = await request(app).get('/api/doctors').query({ clinic: "lagos' OR '1'='1" });
    expect(res.status).toBe(400);
  });
});

describe('unknown routes', () => {
  it('return a JSON 404', async () => {
    const res = await request(app).get('/api/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
