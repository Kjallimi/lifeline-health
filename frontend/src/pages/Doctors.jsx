import { Link, useSearchParams } from 'react-router';
import { EmptyState, ErrorState, Loading } from '../components/Status.jsx';
import { api } from '../lib/api.js';
import { SPECIALTIES } from '../lib/constants.js';
import { useApi } from '../lib/useApi.js';

function initials(name) {
  return name
    .replace(/^Dr\s+/, '')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2);
}

export default function Doctors() {
  // Filters live in the URL (?clinic=lagos&specialty=Cardiology) so results can be shared.
  const [params, setParams] = useSearchParams();
  const clinic = params.get('clinic') ?? '';
  const specialty = params.get('specialty') ?? '';

  const clinics = useApi(() => api.clinics(), []);
  const doctors = useApi(() => api.doctors({ clinic, specialty }), [clinic, specialty]);

  function updateFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }

  return (
    <>
      <div className="page-header">
        <div className="container">
          <span className="eyebrow">Our doctors</span>
          <h1>Meet our doctors</h1>
          <p>Filter by clinic or specialty to find the right doctor for you.</p>
        </div>
      </div>

      <section className="section" aria-label="Doctor list">
        <div className="container">
          <form
            className="filters"
            onSubmit={(e) => e.preventDefault()}
            aria-label="Filter doctors"
          >
            <div className="field">
              <label htmlFor="filter-clinic">Clinic</label>
              <select
                id="filter-clinic"
                value={clinic}
                onChange={(e) => updateFilter('clinic', e.target.value)}
              >
                <option value="">All clinics</option>
                {(clinics.data ?? []).map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.city}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="filter-specialty">Specialty</label>
              <select
                id="filter-specialty"
                value={specialty}
                onChange={(e) => updateFilter('specialty', e.target.value)}
              >
                <option value="">All specialties</option>
                {SPECIALTIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => setParams({}, { replace: true })}
              disabled={!clinic && !specialty}
            >
              Clear filters
            </button>
          </form>

          {doctors.status === 'loading' && <Loading label="Loading doctors" />}
          {doctors.status === 'error' && (
            <ErrorState
              title="We could not load our doctors"
              error={doctors.error}
              onRetry={doctors.retry}
            />
          )}
          {doctors.status === 'success' && doctors.data.length === 0 && (
            <EmptyState title="No doctors match these filters">
              <p>Try another clinic or specialty, or clear the filters to see everyone.</p>
            </EmptyState>
          )}
          {doctors.status === 'success' && doctors.data.length > 0 && (
            <>
              <p className="result-count" role="status">
                Showing {doctors.data.length} {doctors.data.length === 1 ? 'doctor' : 'doctors'}
              </p>
              <ul className="grid grid--2" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {doctors.data.map((doctor) => (
                  <li key={doctor.slug} className="card doctor-card">
                    <span className="avatar" aria-hidden="true">
                      {initials(doctor.fullName)}
                    </span>
                    <div>
                      <span className="tag">{doctor.specialty}</span>
                      <h2 className="h3" style={{ fontSize: 'var(--text-lg)', margin: 0 }}>
                        {doctor.fullName}
                      </h2>
                      <p className="doctor-card__meta">
                        {doctor.clinicName} · {doctor.yearsExperience} years experience · Speaks{' '}
                        {doctor.languages}
                      </p>
                      <p>{doctor.bio}</p>
                      <Link
                        to={`/book?clinic=${doctor.clinic}&specialty=${encodeURIComponent(
                          doctor.specialty,
                        )}&doctor=${doctor.slug}`}
                      >
                        Book with {doctor.fullName}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </>
  );
}
