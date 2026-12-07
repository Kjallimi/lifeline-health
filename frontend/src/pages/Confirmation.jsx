import { Link, useParams } from 'react-router';
import { ErrorState, Loading } from '../components/Status.jsx';
import { api } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { formatDate } from '../lib/validation.js';

export default function Confirmation() {
  const { reference } = useParams();
  const booking = useApi(() => api.appointment(reference), [reference]);

  return (
    <section className="section">
      <div className="container confirmation">
        {booking.status === 'loading' && <Loading label="Loading your booking" count={1} />}
        {booking.status === 'error' && (
          <ErrorState
            title="We could not find that booking"
            error={booking.error}
            onRetry={booking.error?.status === 404 ? undefined : booking.retry}
          />
        )}
        {booking.status === 'success' && (
          <>
            <span className="eyebrow">Request received</span>
            <h1>Thank you, {booking.data.firstName}</h1>
            <div className="reference-box">
              <p>Your booking reference</p>
              <div className="reference" data-testid="reference">
                {booking.data.reference}
              </div>
            </div>
            <dl className="summary-list">
              <dt>Clinic</dt>
              <dd>
                {booking.data.clinicName}
                <br />
                {booking.data.clinicAddress}
              </dd>
              <dt>Specialty</dt>
              <dd>{booking.data.specialty}</dd>
              <dt>Doctor</dt>
              <dd>{booking.data.doctorName ?? 'First available doctor'}</dd>
              <dt>Date</dt>
              <dd>{formatDate(booking.data.preferredDate)}</dd>
              <dt>Time</dt>
              <dd>{booking.data.preferredTime === 'morning' ? 'Morning' : 'Afternoon'}</dd>
            </dl>
            <p>
              Our team will call you to confirm the exact time. Need to change something? Call the
              clinic on {booking.data.clinicPhone} and quote your reference.
            </p>
            <Link to="/" className="button button--secondary">
              Back to the home page
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
