// Client-side checks give quick feedback. The API checks everything again,
// because a browser can always be bypassed.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,18}[0-9]$/;

export function localDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dateLimits(now = new Date()) {
  const min = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const max = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 90);
  return { min: localDateString(min), max: localDateString(max) };
}

export function validateBookingForm(values, now = new Date()) {
  const errors = {};
  const name = values.fullName.trim();
  if (name.length < 2 || name.length > 100) errors.fullName = 'Enter your full name.';
  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Enter a valid email address, like name@example.com.';
  }
  if (!PHONE_PATTERN.test(values.phone.trim())) {
    errors.phone = 'Enter a valid phone number, like +234 800 000 0000.';
  }
  if (!values.clinic) errors.clinic = 'Choose a clinic.';
  if (!values.specialty) errors.specialty = 'Choose a specialty.';

  const { min, max } = dateLimits(now);
  if (!values.preferredDate) {
    errors.preferredDate = 'Choose a date.';
  } else if (values.preferredDate < min || values.preferredDate > max) {
    errors.preferredDate = 'Choose a date between tomorrow and 90 days from now.';
  } else if (new Date(`${values.preferredDate}T12:00:00Z`).getUTCDay() === 0) {
    errors.preferredDate = 'Our clinics are closed on Sundays. Choose another day.';
  }
  if (!values.preferredTime) errors.preferredTime = 'Choose morning or afternoon.';
  if (values.reason.length > 500) errors.reason = 'Keep the reason under 500 characters.';
  if (!values.consent) errors.consent = 'Please confirm you understand this is a training project.';
  return errors;
}

export function formatDate(isoDate) {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
