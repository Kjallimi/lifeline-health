// validation.js
// Checks booking input before anything touches the database.
// Rule of thumb: never trust input from a browser.

export const SPECIALTIES = [
  'General Practice',
  'Paediatrics',
  'Cardiology',
  'Obstetrics and Gynaecology',
  'Dermatology',
  'Ophthalmology',
];

export const TIME_SLOTS = ['morning', 'afternoon'];
export const MAX_DAYS_AHEAD = 90;
export const REFERENCE_PATTERN = /^LH-[A-HJ-NP-Z2-9]{6}$/;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,18}[0-9]$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Today's date in Lagos time, as YYYY-MM-DD. All clinics share this time zone.
export function todayInLagos(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function parseDate(value) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  // Rejects impossible dates such as 2026-02-31.
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return date;
}

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Returns { value, errors }. "errors" is a list of { field, message }.
export function validateBooking(body, now = new Date()) {
  const input = body && typeof body === 'object' ? body : {};
  const errors = [];
  const add = (field, message) => errors.push({ field, message });

  const fullName = text(input.fullName);
  const email = text(input.email).toLowerCase();
  const phone = text(input.phone);
  const clinic = text(input.clinic);
  const specialty = text(input.specialty);
  const doctor = text(input.doctor);
  const preferredDate = text(input.preferredDate);
  const preferredTime = text(input.preferredTime);
  const reason = text(input.reason);

  if (fullName.length < 2 || fullName.length > 100) {
    add('fullName', 'Enter your full name (2 to 100 characters).');
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    add('email', 'Enter a valid email address, like name@example.com.');
  }
  if (!PHONE_PATTERN.test(phone)) {
    add('phone', 'Enter a valid phone number, like +234 800 000 0000.');
  }
  if (!clinic) add('clinic', 'Choose a clinic.');
  if (!SPECIALTIES.includes(specialty)) add('specialty', 'Choose a specialty from the list.');
  if (!TIME_SLOTS.includes(preferredTime)) add('preferredTime', 'Choose morning or afternoon.');
  if (reason.length > 500) add('reason', 'Keep the reason under 500 characters.');
  if (input.consent !== true) {
    add('consent', 'Please confirm you understand this is a training project.');
  }

  const date = parseDate(preferredDate);
  const today = parseDate(todayInLagos(now));
  if (!date) {
    add('preferredDate', 'Choose a valid date.');
  } else {
    const daysAhead = Math.round((date - today) / 86_400_000);
    if (daysAhead < 1) add('preferredDate', 'Choose a date from tomorrow onwards.');
    else if (daysAhead > MAX_DAYS_AHEAD) {
      add('preferredDate', `Choose a date within the next ${MAX_DAYS_AHEAD} days.`);
    } else if (date.getUTCDay() === 0) {
      add('preferredDate', 'Our clinics are closed on Sundays. Choose another day.');
    }
  }

  return {
    errors,
    value: {
      fullName,
      email,
      phone,
      clinic,
      specialty,
      doctor: doctor || null,
      preferredDate,
      preferredTime,
      reason: reason || null,
    },
  };
}

