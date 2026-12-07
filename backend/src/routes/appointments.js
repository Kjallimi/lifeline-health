// POST /api/appointments           create a booking request
// GET  /api/appointments/:reference look up a booking for the confirmation page
import { Router } from 'express';
import { ApiError } from '../errors.js';
import { generateReference } from '../reference.js';
import { REFERENCE_PATTERN, validateBooking } from '../validation.js';

const UNIQUE_VIOLATION = '23505';

export function appointmentsRouter({ pool, bookingLimiter }) {
  const router = Router();

  router.post('/', bookingLimiter, async (req, res) => {
    const { value, errors } = validateBooking(req.body);
    if (errors.length > 0) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', errors);
    }

    // The clinic and the optional doctor must exist and match each other.
    const clinicResult = await pool.query('SELECT id FROM clinics WHERE slug = $1', [value.clinic]);
    if (clinicResult.rowCount === 0) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', [
        { field: 'clinic', message: 'Choose a clinic from the list.' },
      ]);
    }
    const clinicId = clinicResult.rows[0].id;

    let doctorId = null;
    if (value.doctor) {
      const doctorResult = await pool.query(
        'SELECT id FROM doctors WHERE slug = $1 AND clinic_id = $2 AND specialty = $3',
        [value.doctor, clinicId, value.specialty],
      );
      if (doctorResult.rowCount === 0) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', [
          {
            field: 'doctor',
            message: 'This doctor is not available for that clinic and specialty.',
          },
        ]);
      }
      doctorId = doctorResult.rows[0].id;
    }

    // A reference could, very rarely, already exist. Try again a few times.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const reference = generateReference();
      try {
        await pool.query(
          `INSERT INTO appointments
             (reference, clinic_id, doctor_id, specialty, patient_name, patient_email,
              patient_phone, preferred_date, preferred_time, reason)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            reference,
            clinicId,
            doctorId,
            value.specialty,
            value.fullName,
            value.email,
            value.phone,
            value.preferredDate,
            value.preferredTime,
            value.reason,
          ],
        );
        return res.status(201).json({ reference, status: 'requested' });
      } catch (err) {
        if (err.code !== UNIQUE_VIOLATION) throw err;
      }
    }
    throw new Error('Could not create a unique reference');
  });

  router.get('/:reference', async (req, res) => {
    const reference = req.params.reference.toUpperCase();
    if (!REFERENCE_PATTERN.test(reference)) {
      throw new ApiError(400, 'INVALID_REFERENCE', 'References look like LH-8F3K2Q.');
    }

    // Only return what the confirmation page needs. No email or phone number.
    const { rows } = await pool.query(
      `SELECT a.reference, a.status, a.specialty,
              to_char(a.preferred_date, 'YYYY-MM-DD') AS "preferredDate",
              a.preferred_time AS "preferredTime",
              split_part(a.patient_name, ' ', 1) AS "firstName",
              c.name AS "clinicName", c.address AS "clinicAddress", c.phone AS "clinicPhone",
              d.full_name AS "doctorName"
         FROM appointments a
         JOIN clinics c ON c.id = a.clinic_id
         LEFT JOIN doctors d ON d.id = a.doctor_id
        WHERE a.reference = $1`,
      [reference],
    );
    if (rows.length === 0) {
      throw new ApiError(404, 'NOT_FOUND', 'We could not find a booking with that reference.');
    }
    res.json({ appointment: rows[0] });
  });

  return router;
}
