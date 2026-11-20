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
    const detailMsg = (Array.isArray(data.details) && data.details[0]?.message) || (typeof data.details === 'string' ? data.details : null);
    const errorMsg = (data.error && data.error !== 'Validation failed' ? data.error : null) || detailMsg || data.error || 'Request failed';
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
  signup: (email, password, terms_accepted = true) =>
    request('/auth/signup', { method: 'POST', body: JSON.stringify({ email, password, terms_accepted }) }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token, password) => request('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  // Account & Data Controls
  changePassword: (currentPassword, newPassword) =>
    request('/auth/change-password', { method: 'PUT', body: JSON.stringify({ currentPassword, newPassword }) }),
  updateAlertPreferences: (downRecoveryEmails) =>
    request('/auth/alert-preferences', { method: 'PUT', body: JSON.stringify({ downRecoveryEmails }) }),
  exportData: () => request('/auth/export-data'),
  exportUserData: () => request('/auth/export-data'),
  deleteAccount: (password, confirmText) =>
    request('/auth/account', { method: 'DELETE', body: JSON.stringify({ password, confirmText }) }),

  // Public & Inquiries
  sendContact: (contactData) => request('/contact', { method: 'POST', body: JSON.stringify(contactData) }),
  optOutDomain: (domainData) => request('/abuse/opt-out', { method: 'POST', body: JSON.stringify(domainData) }),
  getStatus: () => request('/status'),

  // Sites
  getSites: () => request('/sites'),
  getSite: (id) => request(`/sites/${id}`),
  createSite: (siteData) => request('/sites', { method: 'POST', body: JSON.stringify(siteData) }),
  updateSite: (id, siteData) => request(`/sites/${id}`, { method: 'PUT', body: JSON.stringify(siteData) }),
  toggleSite: (id) => request(`/sites/${id}/toggle`, { method: 'PATCH' }),
  deleteSite: (id) => request(`/sites/${id}`, { method: 'DELETE' }),
  verifySite: (id, options = { mode: 'reachability' }) =>
    request(`/sites/${id}/verify`, { method: 'POST', body: JSON.stringify(options) }),
  pingNow: (id) => request(`/sites/${id}/ping-now`, { method: 'POST' }),
  pingSiteNow: (id) => request(`/sites/${id}/ping-now`, { method: 'POST' }),
};

export const {
  me,
  login,
  signup,
  forgotPassword,
  resetPassword,
  logout,
  changePassword,
  updateAlertPreferences,
  exportData,
  exportUserData,
  deleteAccount,
  sendContact,
  optOutDomain,
  getStatus,
  getSites,
  getSite,
  createSite,
  updateSite,
  toggleSite,
  deleteSite,
  verifySite,
  pingNow,
  pingSiteNow,
} = api;
