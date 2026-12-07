import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { json, mockApi, renderAt } from './helpers.jsx';

describe('Home page', () => {
  it('loads the clinic locations from the API', async () => {
    mockApi();
    renderAt('/');
    expect(await screen.findByText('Lifeline Health Lagos')).toBeInTheDocument();
    expect(screen.getByText('Lifeline Health Abuja')).toBeInTheDocument();
  });

  it('shows an error with a retry button when the API fails', async () => {
    mockApi({ 'GET /api/clinics': () => json({ error: { message: 'Database down' } }, 503) });
    renderAt('/');
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('Database down')).toBeInTheDocument();
    expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});

describe('Our Doctors page', () => {
  it('filters doctors by clinic', async () => {
    mockApi();
    renderAt('/doctors');
    expect(await screen.findByText('Showing 2 doctors')).toBeInTheDocument();
    await screen.findByRole('option', { name: 'Abuja' });
    await userEvent.selectOptions(screen.getByLabelText('Clinic'), 'abuja');
    expect(await screen.findByText('Showing 1 doctor')).toBeInTheDocument();
    expect(screen.getByText('Dr Amina Bello')).toBeInTheDocument();
    expect(screen.queryByText('Dr Tunde Bakare')).not.toBeInTheDocument();
  });

  it('shows an empty state when nothing matches', async () => {
    mockApi();
    renderAt('/doctors?clinic=lagos&specialty=Dermatology');
    expect(await screen.findByText('No doctors match these filters')).toBeInTheDocument();
  });
});

describe('Clinics page', () => {
  it('lists addresses and fictional phone numbers', async () => {
    mockApi();
    renderAt('/clinics');
    expect(await screen.findByText('14 Admiralty Way')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+234 800 000 0101' })).toHaveAttribute(
      'href',
      'tel:+2348000000101',
    );
  });
});
