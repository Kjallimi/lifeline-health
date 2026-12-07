import { Link } from 'react-router';
import { HeroIllustration, Icon } from '../components/Icons.jsx';
import { ErrorState, Loading } from '../components/Status.jsx';
import { api } from '../lib/api.js';
import { SERVICES } from '../lib/constants.js';
import { useApi } from '../lib/useApi.js';

const REASONS = [
  {
    title: 'Doctors who explain things clearly',
    text: 'We take time to answer your questions in plain language.',
  },
  {
    title: 'Three clinics, one record',
    text: 'Visit any Lifeline clinic and your care team stays connected.',
  },
  {
    title: 'Simple online booking',
    text: 'Request an appointment in a few minutes and get a reference straight away.',
  },
  {
    title: 'Family care under one roof',
    text: 'From newborn check-ups to heart health, all ages are welcome.',
  },
];

export default function Home() {
  const clinics = useApi(() => api.clinics(), []);

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__inner">
          <div>
            <span className="eyebrow">Lagos · Abuja · Port Harcourt</span>
            <h1 id="hero-title">Calm, clear healthcare for you and your family</h1>
            <p>
              Lifeline Health brings experienced doctors and friendly clinics together, so getting
              care feels simple from the first booking.
            </p>
            <div className="hero__actions">
              <Link to="/book" className="button">
                Book an appointment
              </Link>
              <Link to="/doctors" className="button button--secondary">
                Find a doctor
              </Link>
            </div>
            <ul className="hero__facts">
              <li>
                <strong>3</strong> clinics
              </li>
              <li>
                <strong>12</strong> doctors
              </li>
              <li>
                <strong>6</strong> specialties
              </li>
            </ul>
          </div>
          <HeroIllustration />
        </div>
      </section>

      <section className="section" aria-labelledby="services-title">
        <div className="container">
          <span className="eyebrow">Our services</span>
          <h2 id="services-title">Care for every stage of life</h2>
          <p className="section-intro">
            Each clinic offers a range of specialties. Choose a service when you book, and we will
            match you with the right doctor.
          </p>
          <ul className="grid grid--3" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {SERVICES.map((service) => (
              <li key={service.name} className="card service">
                <span className="service__icon">
                  <Icon name={service.icon} />
                </span>
                <div>
                  <h3>{service.name}</h3>
                  <p>{service.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--tint" aria-labelledby="locations-title">
        <div className="container">
          <span className="eyebrow">Clinic locations</span>
          <h2 id="locations-title">Find a clinic near you</h2>
          <p className="section-intro">All clinics are open Monday to Saturday.</p>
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
                  <h3>{clinic.name}</h3>
                  <p>{clinic.address}</p>
                  <Link to={`/doctors?clinic=${clinic.slug}`}>See doctors in {clinic.city}</Link>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section" aria-labelledby="why-title">
        <div className="container">
          <span className="eyebrow">Why choose us</span>
          <h2 id="why-title">Care that puts you at ease</h2>
          <ul className="reasons">
            {REASONS.map((reason) => (
              <li key={reason.title}>
                <h3>{reason.title}</h3>
                <p>{reason.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
