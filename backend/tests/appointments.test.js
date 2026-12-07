import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { buildTestApp, futureWeekday, nextSunday, validBooking } from './helpers.js';

const { app, close } = buildTestApp();
afterAll(() => close());

describe('POST /api/appointments: success', () => {
  it('creates a booking and returns a reference like LH-8F3K2Q', async () => {
    const res = await request(app).post('/api/appointments').send(validBooking());
    expect(res.status).toBe(201);
    expect(res.body.reference).toMatch(/^LH-[A-HJ-NP-Z2-9]{6}$/);
  });

  it('accepts a booking without a specific doctor', async () => {
    const res = await request(app)
      .post('/api/appointments')
      .send(validBooking({ doctor: '', clinic: 'abuja', specialty: 'Paediatrics' }));
    expect(res.status).toBe(201);
  });

  it('can look the booking up again, without exposing email or phone', async () => {
    const created = await request(app).post('/api/appointments').send(validBooking());
    const res = await request(app).get(`/api/appointments/${created.body.reference}`);
    expect(res.status).toBe(200);
    expect(res.body.appointment).toMatchObject({
      reference: created.body.reference,
      firstName: 'Test',
      doctorName: 'Dr Tunde Bakare',
      clinicName: 'Lifeline Health Lagos',
    });
    expect(JSON.stringify(res.body)).not.toContain('example.com');
    expect(JSON.stringify(res.body)).not.toContain('1234');
  });
});

describe('POST /api/appointments: validation', () => {
  it('lists every missing field when the body is empty', async () => {
    const res = await request(app).post('/api/appointments').send({});
    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(
      expect.arrayContaining(['fullName', 'email', 'phone', 'clinic', 'specialty', 'consent']),
    );
  });

  it('rejects an invalid email address', async () => {
    const res = await request(app)
      .post('/api/appointments')
      .send(validBooking({ email: 'not-an-email' }));
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([{ field: 'email', message: expect.any(String) }]);
  });

  it('rejects a date in the past', async () => {
    const res = await request(app)
      .post('/api/appointments')
      .send(validBooking({ preferredDate: '2020-01-06' }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('preferredDate');
  });

  it('rejects a Sunday because the clinics are closed', async () => {
    const res = await request(app)
      .post('/api/appointments')
      .send(validBooking({ preferredDate: nextSunday() }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toMatch(/Sunday/);
  });

  it('rejects a doctor who does not work at the chosen clinic', async () => {
    const res = await request(app)
      .post('/api/appointments')
      .send(validBooking({ clinic: 'abuja', preferredDate: futureWeekday(3) }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('doctor');
  });

  it('rejects an unknown clinic', async () => {
    const res = await request(app)
      .post('/api/appointments')
      .send(validBooking({ clinic: 'kano', doctor: '' }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('clinic');
  });

  it('requires the consent box to be ticked', async () => {
    const res = await request(app)
      .post('/api/appointments')
      .send(validBooking({ consent: 'yes' }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('consent');
  });

  it('returns a JSON error for a broken JSON body', async () => {
    const res = await request(app)
      .post('/api/appointments')
      .set('Content-Type', 'application/json')
      .send('{"fullName": ');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('GET /api/appointments/:reference', () => {
  it('returns 404 for a reference that does not exist', async () => {
    const res = await request(app).get('/api/appointments/LH-ZZZZZZ');
    expect(res.status).toBe(404);
  });

  it('returns 400 for a badly formatted reference', async () => {
    const res = await request(app).get('/api/appointments/hello');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_REFERENCE');
  });
});

describe('rate limiting', () => {
  it('blocks a fourth booking attempt when the limit is three', async () => {
    const limited = buildTestApp({ rateLimitMax: 3 }, { redisUrl: '' });
    for (let i = 0; i < 3; i += 1) {
      await request(limited.app).post('/api/appointments').send({});
    }
    const res = await request(limited.app).post('/api/appointments').send({});
    await limited.close();
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('RATE_LIMITED');
  });
});
