const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include', // send httpOnly cookies
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg = data.error || (data.details && data.details[0]?.message) || 'Request failed';
    const err = new Error(errorMsg);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  me: () => request('/auth/me'),
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  signup: (email, password) => request('/auth/signup', { method: 'POST', body: JSON.stringify({ email, password }) }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token, password) => request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  // Sites
  getSites: () => request('/sites'),
  getSite: (id) => request(`/sites/${id}`),
  createSite: (siteData) => request('/sites', { method: 'POST', body: JSON.stringify(siteData) }),
  updateSite: (id, siteData) => request(`/sites/${id}`, { method: 'PUT', body: JSON.stringify(siteData) }),
  toggleSite: (id) => request(`/sites/${id}/toggle`, { method: 'PATCH' }),
  deleteSite: (id) => request(`/sites/${id}`, { method: 'DELETE' }),
  verifySite: (id) => request(`/sites/${id}/verify`, { method: 'POST' }),
  pingNow: (id) => request(`/sites/${id}/ping-now`, { method: 'POST' }),
};
