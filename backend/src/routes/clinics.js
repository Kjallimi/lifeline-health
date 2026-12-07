// GET /api/clinics
// Uses the "cache-aside" pattern:
//   1. Look in Redis first. Found it? Send it (X-Cache: HIT).
//   2. Not there? Ask PostgreSQL, save the answer in Redis, send it (X-Cache: MISS).
import { Router } from 'express';

export function clinicsRouter({ pool, cache }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const cached = await cache.get('clinics');
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.json({ clinics: cached });
    }

    const { rows } = await pool.query(
      `SELECT slug, name, city, address, phone, email,
              hours_weekdays AS "hoursWeekdays", hours_saturday AS "hoursSaturday"
         FROM clinics
        ORDER BY id`,
    );
    await cache.set('clinics', rows);
    res.set('X-Cache', cache.enabled ? 'MISS' : 'BYPASS');
    res.json({ clinics: rows });
  });

  return router;
}
