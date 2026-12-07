import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { dateLimits, validateBookingForm } from '../src/lib/validation.js';
import { json, mockApi, renderAt } from './helpers.jsx';

function nextWeekday() {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  if (date.getDay() === 0) date.setDate(date.getDate() + 1);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

describe('booking form validation rules', () => {
  it('rejects Sundays and dates outside the next 90 days', () => {
    const base = {
      fullName: 'Ada Obi',
      email: 'ada@example.com',
      phone: '+234 800 000 0000',
      clinic: 'lagos',
      specialty: 'Cardiology',
      preferredTime: 'morning',
      reason: '',
      consent: true,
    };
    const monday = new Date(2030, 0, 7); // Monday 7 January 2030
    expect(validateBookingForm({ ...base, preferredDate: '2030-01-08' }, monday)).toEqual({});
    expect(
      validateBookingForm({ ...base, preferredDate: '2030-01-13' }, monday).preferredDate,
    ).toMatch(/Sunday/);
    expect(
      validateBookingForm({ ...base, preferredDate: '2030-06-01' }, monday).preferredDate,
    ).toBeDefined();
    expect(dateLimits(monday)).toEqual({ min: '2030-01-08', max: '2030-04-07' });
  });
});

describe('Book an Appointment page', () => {
  it('shows an error summary when the form is submitted empty', async () => {
    mockApi();
    renderAt('/book');
    await userEvent.click(screen.getByRole('button', { name: 'Request appointment' }));
    const summary = await screen.findByRole('alert');
    expect(summary).toHaveTextContent('Please fix the following');
    expect(screen.getByLabelText('Full name')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Email address')).toHaveAttribute('aria-invalid', 'true');
  });

  it('sends a valid booking and shows the confirmation with its reference', async () => {
    mockApi({
      'POST /api/appointments': () => json({ reference: 'LH-8F3K2Q', status: 'requested' }, 201),
      'GET /api/appointments/LH-8F3K2Q': () =>
        json({
          appointment: {
            reference: 'LH-8F3K2Q',
            firstName: 'Ada',
            clinicName: 'Lifeline Health Lagos',
            clinicAddress: '14 Admiralty Way',
            clinicPhone: '+234 800 000 0101',
            specialty: 'Cardiology',
            doctorName: 'Dr Tunde Bakare',
            preferredDate: '2030-01-08',
            preferredTime: 'morning',
          },
        }),
    });
    renderAt('/book');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Full name'), 'Ada Obi');
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com');
    await user.type(screen.getByLabelText('Phone number'), '+234 800 000 0000');
    await screen.findByRole('option', { name: 'Lifeline Health Lagos' });
    await user.selectOptions(screen.getByLabelText('Clinic'), 'lagos');
    await user.selectOptions(screen.getByLabelText('Specialty'), 'Cardiology');
    const dateInput = screen.getByLabelText('Preferred date');
    await user.type(dateInput, nextWeekday());
    await user.click(screen.getByLabelText('Morning'));
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Request appointment' }));

    expect(await screen.findByTestId('reference')).toHaveTextContent('LH-8F3K2Q');
    expect(screen.getByRole('heading', { name: 'Thank you, Ada' })).toBeInTheDocument();
  });

  it('shows errors returned by the API next to the right field', async () => {
    mockApi({
      'POST /api/appointments': () =>
        json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Please check the highlighted fields.',
              details: [{ field: 'email', message: 'The server says this email is not valid.' }],
            },
          },
          400,
        ),
    });
    renderAt('/book?clinic=lagos&specialty=Cardiology');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Full name'), 'Ada Obi');
    await user.type(screen.getByLabelText('Email address'), 'ada@example.com');
    await user.type(screen.getByLabelText('Phone number'), '+234 800 000 0000');
    await user.type(screen.getByLabelText('Preferred date'), nextWeekday());
    await user.click(screen.getByLabelText('Afternoon'));
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: 'Request appointment' }));
    expect(await screen.findAllByText('The server says this email is not valid.')).toHaveLength(2);
  });
});
