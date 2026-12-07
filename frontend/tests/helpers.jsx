import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import App from '../src/App.jsx';

export const CLINICS = [
  {
    slug: 'lagos',
    name: 'Lifeline Health Lagos',
    city: 'Lagos',
    address: '14 Admiralty Way',
    phone: '+234 800 000 0101',
    hoursWeekdays: 'Mon to Fri',
    hoursSaturday: 'Sat',
  },
  {
    slug: 'abuja',
    name: 'Lifeline Health Abuja',
    city: 'Abuja',
    address: '22 Aminu Kano Crescent',
    phone: '+234 800 000 0202',
    hoursWeekdays: 'Mon to Fri',
    hoursSaturday: 'Sat',
  },
];

export const DOCTORS = [
  {
    slug: 'tunde-bakare',
    fullName: 'Dr Tunde Bakare',
    specialty: 'Cardiology',
    clinic: 'lagos',
    clinicName: 'Lifeline Health Lagos',
    yearsExperience: 18,
    languages: 'English, Yoruba',
    bio: 'Heart specialist.',
  },
  {
    slug: 'amina-bello',
    fullName: 'Dr Amina Bello',
    specialty: 'Obstetrics and Gynaecology',
    clinic: 'abuja',
    clinicName: 'Lifeline Health Abuja',
    yearsExperience: 14,
    languages: 'English, Hausa',
    bio: 'Women’s health.',
  },
];

function json(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  );
}

// A fake backend. Each test can override one route with "overrides".
export function mockApi(overrides = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation((url, options = {}) => {
    const { pathname, searchParams } = new URL(url, 'http://localhost');
    const key = `${options.method ?? 'GET'} ${pathname}`;
    if (overrides[key]) return overrides[key]({ searchParams, options });
    if (pathname === '/api/clinics') return json({ clinics: CLINICS });
    if (pathname === '/api/doctors') {
      const clinic = searchParams.get('clinic');
      const specialty = searchParams.get('specialty');
      return json({
        doctors: DOCTORS.filter(
          (d) => (!clinic || d.clinic === clinic) && (!specialty || d.specialty === specialty),
        ),
      });
    }
    return json({ error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
  });
}

export { json };

export function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}
