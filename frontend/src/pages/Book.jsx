import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { ErrorState } from '../components/Status.jsx';
import { api } from '../lib/api.js';
import { SPECIALTIES } from '../lib/constants.js';
import { useApi } from '../lib/useApi.js';
import { dateLimits, validateBookingForm } from '../lib/validation.js';

const FIELD_ORDER = [
  'fullName',
  'email',
  'phone',
  'clinic',
  'specialty',
  'doctor',
  'preferredDate',
  'preferredTime',
  'reason',
  'consent',
];

function Field({ id, label, hint, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {hint && (
        <span className="hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {error && (
        <span className="field-error" id={`${id}-error`}>
          <span className="visually-hidden">Error: </span>
          {error}
        </span>
      )}
      {children}
    </div>
  );
}

function describedBy(id, { hint, error }) {
  const ids = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean);
  return ids.length > 0 ? ids.join(' ') : undefined;
}

export default function Book() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const summaryRef = useRef(null);
  const { min, max } = dateLimits();

  const [values, setValues] = useState({
    fullName: '',
    email: '',
    phone: '',
    clinic: params.get('clinic') ?? '',
    specialty: params.get('specialty') ?? '',
    doctor: params.get('doctor') ?? '',
    preferredDate: '',
    preferredTime: '',
    reason: '',
    consent: false,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const clinics = useApi(() => api.clinics(), []);
  const doctors = useApi(
    () =>
      values.clinic && values.specialty
        ? api.doctors({ clinic: values.clinic, specialty: values.specialty })
        : Promise.resolve([]),
    [values.clinic, values.specialty],
  );

  function update(name, value) {
    setValues((current) => {
      const next = { ...current, [name]: value };
      // A doctor belongs to one clinic and specialty, so reset it when those change.
      if (name === 'clinic' || name === 'specialty') next.doctor = '';
      return next;
    });
  }

  function showErrors(found) {
    setErrors(found);
    // Move focus to the summary so screen reader users hear what went wrong.
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError(null);
    const found = validateBookingForm(values);
    if (Object.keys(found).length > 0) return showErrors(found);

    setSubmitting(true);
    try {
      const result = await api.createAppointment({
        ...values,
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
      });
      navigate(`/book/confirmed/${result.reference}`);
    } catch (err) {
      if (err.details?.length > 0) {
        showErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      } else {
        setFormError(err);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const errorList = FIELD_ORDER.filter((f) => errors[f]);
  const props = (id, hint) => ({
    id,
    name: id,
    'aria-invalid': errors[id] ? 'true' : undefined,
    'aria-describedby': describedBy(id, { hint, error: errors[id] }),
  });

  return (
    <>
      <div className="page-header">
        <div className="container">
          <span className="eyebrow">Book an appointment</span>
          <h1>Request an appointment</h1>
          <p>Tell us a little about you and when you would like to come in.</p>
        </div>
      </div>

      <section className="section">
        <div className="container form-layout">
          <form className="card form-card" onSubmit={handleSubmit} noValidate>
            {errorList.length > 0 && (
              <div className="error-summary" tabIndex={-1} ref={summaryRef} role="alert">
                <h2>Please fix the following</h2>
                <ul>
                  {errorList.map((field) => (
                    <li key={field}>
                      <a href={`#${field === 'preferredTime' ? 'time-morning' : field}`}>
                        {errors[field]}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {formError && <ErrorState title="We could not send your request" error={formError} />}

            <div className="form-section">
              <h2>Your details</h2>
              <Field id="fullName" label="Full name" error={errors.fullName}>
                <input
                  type="text"
                  autoComplete="name"
                  value={values.fullName}
                  onChange={(e) => update('fullName', e.target.value)}
                  {...props('fullName')}
                />
              </Field>
              <div className="two-col">
                <Field
                  id="email"
                  label="Email address"
                  hint="We will only use this about your booking."
                  error={errors.email}
                >
                  <input
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={(e) => update('email', e.target.value)}
                    {...props('email', true)}
                  />
                </Field>
                <Field
                  id="phone"
                  label="Phone number"
                  hint="For example, +234 800 000 0000."
                  error={errors.phone}
                >
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={values.phone}
                    onChange={(e) => update('phone', e.target.value)}
                    {...props('phone', true)}
                  />
                </Field>
              </div>
            </div>

            <div className="form-section">
              <h2>Your appointment</h2>
              <div className="two-col">
                <Field id="clinic" label="Clinic" error={errors.clinic}>
                  <select
                    value={values.clinic}
                    onChange={(e) => update('clinic', e.target.value)}
                    {...props('clinic')}
                  >
                    <option value="">Choose a clinic</option>
                    {(clinics.data ?? []).map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="specialty" label="Specialty" error={errors.specialty}>
                  <select
                    value={values.specialty}
                    onChange={(e) => update('specialty', e.target.value)}
                    {...props('specialty')}
                  >
                    <option value="">Choose a specialty</option>
                    {SPECIALTIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Field
                id="doctor"
                label="Doctor (optional)"
                hint="Choose a clinic and specialty first. Leave blank for the first available doctor."
                error={errors.doctor}
              >
                <select
                  value={values.doctor}
                  onChange={(e) => update('doctor', e.target.value)}
                  disabled={!values.clinic || !values.specialty}
                  {...props('doctor', true)}
                >
                  <option value="">First available doctor</option>
                  {(doctors.data ?? []).map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.fullName}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="two-col">
                <Field
                  id="preferredDate"
                  label="Preferred date"
                  hint="Monday to Saturday, within the next 90 days."
                  error={errors.preferredDate}
                >
                  <input
                    type="date"
                    min={min}
                    max={max}
                    value={values.preferredDate}
                    onChange={(e) => update('preferredDate', e.target.value)}
                    {...props('preferredDate', true)}
                  />
                </Field>
                <fieldset
                  className="field"
                  aria-describedby={errors.preferredTime ? 'preferredTime-error' : undefined}
                >
                  <legend>Preferred time</legend>
                  {errors.preferredTime && (
                    <span className="field-error" id="preferredTime-error">
                      {errors.preferredTime}
                    </span>
                  )}
                  <div className="choice-row">
                    {['morning', 'afternoon'].map((slot) => (
                      <label key={slot} className="choice" htmlFor={`time-${slot}`}>
                        <input
                          type="radio"
                          id={`time-${slot}`}
                          name="preferredTime"
                          value={slot}
                          checked={values.preferredTime === slot}
                          onChange={() => update('preferredTime', slot)}
                        />
                        {slot === 'morning' ? 'Morning' : 'Afternoon'}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>
              <Field
                id="reason"
                label="Reason for visit (optional)"
                hint={`Please do not include sensitive medical details. ${500 - values.reason.length} characters left.`}
                error={errors.reason}
              >
                <textarea
                  maxLength={500}
                  value={values.reason}
                  onChange={(e) => update('reason', e.target.value)}
                  {...props('reason', true)}
                />
              </Field>
            </div>

            <div className="form-section">
              {errors.consent && (
                <span className="field-error" id="consent-error">
                  {errors.consent}
                </span>
              )}
              <label className="choice" htmlFor="consent">
                <input
                  type="checkbox"
                  id="consent"
                  checked={values.consent}
                  onChange={(e) => update('consent', e.target.checked)}
                  aria-invalid={errors.consent ? 'true' : undefined}
                  aria-describedby={errors.consent ? 'consent-error' : undefined}
                />
                I understand this is a fictional training website and no real appointment is made.
              </label>
              <div>
                <button type="submit" className="button" disabled={submitting}>
                  {submitting ? 'Sending request...' : 'Request appointment'}
                </button>
              </div>
            </div>
          </form>

          <aside className="card aside-card" aria-labelledby="next-title">
            <h2 id="next-title" style={{ fontSize: 'var(--text-lg)' }}>
              What happens next
            </h2>
            <ol>
              <li>You get a booking reference straight away.</li>
              <li>Our team confirms your time by phone within one working day.</li>
              <li>Bring your reference and any recent test results to your visit.</li>
            </ol>
          </aside>
        </div>
      </section>
    </>
  );
}
