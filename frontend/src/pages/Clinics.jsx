import { Link } from 'react-router';
import { Icon } from '../components/Icons.jsx';
import { ErrorState, Loading } from '../components/Status.jsx';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';

export default function Clinics() {
  const clinics = useApi(() => api.clinics(), []);

  return (
    <>
      <div className="page-header">
        <div className="container">
          <span className="eyebrow">Clinics</span>
          <h1>Our clinics and opening hours</h1>
          <p>Visit us in Lagos, Abuja or Port Harcourt. All clinics are closed on Sundays.</p>
        </div>
      </div>
      <section className="section" aria-label="Clinic details">
        <div className="container">
          {clinics.status === 'loading' && <Loading label="Loading clinics" />}
          {clinics.status === 'error' && (
            <ErrorState
              title="We could not load our clinics"
              error={clinics.error}
              onRetry={clinics.retry}
            />
          )}
          {clinics.status === 'success' && (
            <div className="grid grid--3">
              {clinics.data.map((clinic) => (
                <article key={clinic.slug} className="card clinic-card">
                  <span className="clinic-card__city">{clinic.city}</span>
                  <h2 style={{ fontSize: 'var(--text-xl)' }}>{clinic.name}</h2>
                  <dl>
                    <div>
                      <dt>
                        <Icon name="pin" size={16} /> Address
                      </dt>
                      <dd>{clinic.address}</dd>
                    </div>
                    <div>
                      <dt>
                        <Icon name="clock" size={16} /> Opening hours
                      </dt>
                      <dd>
                        {clinic.hoursWeekdays}
                        <br />
                        {clinic.hoursSaturday}
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <Icon name="phone" size={16} /> Phone (fictional)
                      </dt>
                      <dd>
                        <a href={`tel:${clinic.phone.replace(/\s/g, '')}`}>{clinic.phone}</a>
                      </dd>
                    </div>
                  </dl>
                  <p style={{ marginTop: 'var(--space-4)' }}>
                    <Link to={`/book?clinic=${clinic.slug}`}>Book at {clinic.city}</Link>
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
