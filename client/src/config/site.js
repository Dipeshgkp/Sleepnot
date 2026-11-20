/**
 * Sleepnot Client Site Configuration
 * Centralized configurable values for branding, legal, and operational metadata.
 * No personal details are stored or exposed.
 */

export const siteConfig = {
  SITE_NAME: 'Sleepnot',
  TAGLINE: 'Keep-alive pings for free-tier apps',
  DESCRIPTION:
    'Sleepnot prevents students and indie developers free-tier cloud deployments from sleeping by sending automated, scheduled keep-alive HTTP pings.',
  SITE_URL:
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://sleepnot.app',
  OPERATOR: 'The Sleepnot Team',
  JURISDICTION: 'India',
  LAST_UPDATED: 'November 20, 2026',
  YEAR: new Date().getFullYear(),
  LIMITS: {
    MAX_SITES: 5,
    ALLOWED_INTERVALS: [5, 10, 14],
    LOG_RETENTION_DAYS: 7,
  },
  AFFILIATION_DISCLAIMER:
    'Not affiliated with Render, Vercel, Koyeb, Railway, Fly.io or Glitch. All trademarks belong to their owners.',
  CONTACT_TOPICS: [
    { value: 'Support', label: 'Support & Help' },
    { value: 'Bug', label: 'Bug Report' },
    { value: 'Feature', label: 'Feature Request' },
    { value: 'Abuse', label: 'Report Abuse or Opt-Out' },
    { value: 'Privacy Request', label: 'Privacy or Data Request' },
    { value: 'Other', label: 'Other Inquiries' },
  ],
};

export default siteConfig;
