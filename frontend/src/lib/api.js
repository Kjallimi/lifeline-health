// api.js: every call to the backend goes through here.
// In development Vite forwards /api to Express. On EC2 nginx does the same.

export class ApiRequestError extends Error {
  constructor(status, body) {
    super(body?.error?.message ?? 'Something went wrong. Please try again.');
    this.status = status;
    this.code = body?.error?.code ?? 'UNKNOWN';
    this.details = body?.error?.details ?? [];
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new ApiRequestError(0, {
      error: {
        message: 'We could not reach Lifeline Health. Check your connection and try again.',
      },
    });
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new ApiRequestError(response.status, body);
  return body;
}

export const api = {
  clinics: () => request('/api/clinics').then((b) => b.clinics),
  doctors: ({ clinic = '', specialty = '' } = {}) => {
    const params = new URLSearchParams();
    if (clinic) params.set('clinic', clinic);
    if (specialty) params.set('specialty', specialty);
    const query = params.toString();
    return request(`/api/doctors${query ? `?${query}` : ''}`).then((b) => b.doctors);
  },
  createAppointment: (booking) =>
    request('/api/appointments', { method: 'POST', body: JSON.stringify(booking) }),
  appointment: (reference) =>
    request(`/api/appointments/${encodeURIComponent(reference)}`).then((b) => b.appointment),
};
