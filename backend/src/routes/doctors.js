// GET /api/doctors?clinic=lagos&specialty=Cardiology
// Both filters are optional. Values go into the query as parameters
// ($1, $2), never glued into the SQL text, which blocks SQL injection.
import { Router } from 'express';
import { ApiError } from '../errors.js';
import { SPECIALTIES } from '../validation.js';

const SLUG_PATTERN = /^[a-z0-9-]{1,50}$/;

export function doctorsRouter({ pool, cache }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const clinic = typeof req.query.clinic === 'string' ? req.query.clinic.trim() : '';
    const specialty = typeof req.query.specialty === 'string' ? req.query.specialty.trim() : '';

    const details = [];
    if (clinic && !SLUG_PATTERN.test(clinic)) {
      details.push({ field: 'clinic', message: 'Unknown clinic.' });
    }
    if (specialty && !SPECIALTIES.includes(specialty)) {
      details.push({ field: 'specialty', message: 'Unknown specialty.' });
    }
    if (details.length > 0) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'The filters are not valid.', details);
    }

    // Each filter combination gets its own cache entry.
    const key = `doctors:${clinic || 'all'}:${specialty || 'all'}`;
    const cached = await cache.get(key);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json({ doctors: cached });
    }

    const { rows } = await pool.query(
      `SELECT d.slug, d.full_name AS "fullName", d.specialty,
              d.years_experience AS "yearsExperience", d.languages, d.bio,
              c.slug AS "clinic", c.name AS "clinicName", c.city
         FROM doctors d
         JOIN clinics c ON c.id = d.clinic_id
        WHERE ($1 = '' OR c.slug = $1)
          AND ($2 = '' OR d.specialty = $2)
        ORDER BY c.id, d.full_name`,
      [clinic, specialty],
    );
    await cache.set(key, rows);
    res.set('X-Cache', cache.enabled ? 'MISS' : 'BYPASS');
    res.json({ doctors: rows });
  });

  return router;
}
