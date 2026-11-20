// TEMPLATE: Sleepnot Cookie Policy Template
// Code comment only: Customize via siteConfig in client/src/config/site.js. Not visible to visitors.

import React from 'react';
import { Link } from 'react-router-dom';
import LegalLayout from '../../components/LegalLayout';

export default function CookiePolicyPage() {
  const sections = [
    { id: 'overview', label: '1. What Are Cookies' },
    { id: 'cookies-used', label: '2. Cookies & Local Storage Used by Sleepnot' },
    { id: 'no-tracking', label: '3. No Advertising or Tracking Cookies' },
    { id: 'managing', label: '4. Managing Your Preferences' },
    { id: 'contact', label: '5. Questions' },
  ];

  return (
    <LegalLayout
      title="Cookie Policy"
      subtitle="Complete transparency on the storage mechanisms used by the Sleepnot platform."
      description="Sleepnot Cookie Policy explaining our strictly necessary authentication cookie and theme local storage. No advertising or tracking cookies."
      sections={sections}
    >
      <section id="overview" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          1. What Are Cookies
        </h2>
        <p>
          Cookies are small text files placed on your device by websites you visit. They are commonly used to remember login sessions, authenticate requests, and save user interface preferences.
        </p>
      </section>

      <section id="cookies-used" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          2. Cookies & Local Storage Used by Sleepnot
        </h2>
        <p>
          Sleepnot uses <strong>only strictly necessary, functional cookies and local storage items</strong> required for the application to function:
        </p>
        <div className="overflow-x-auto my-4">
          <table className="w-full text-left border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm">
            <thead className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3 font-semibold text-slate-900 dark:text-white">Name</th>
                <th className="p-3 font-semibold text-slate-900 dark:text-white">Type</th>
                <th className="p-3 font-semibold text-slate-900 dark:text-white">Duration</th>
                <th className="p-3 font-semibold text-slate-900 dark:text-white">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              <tr>
                <td className="p-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">token</td>
                <td className="p-3">HTTP Cookie (<code className="text-[11px] font-mono">httpOnly, secure</code>)</td>
                <td className="p-3">7 days</td>
                <td className="p-3 text-slate-600 dark:text-slate-400">
                  Maintains your authenticated session. Cannot be accessed by client-side JavaScript, protecting against XSS token theft.
                </td>
              </tr>
              <tr>
                <td className="p-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">sleepnot-theme</td>
                <td className="p-3">Browser LocalStorage</td>
                <td className="p-3">Persistent</td>
                <td className="p-3 text-slate-600 dark:text-slate-400">
                  Stores your visual color theme preference (<code className="text-[11px] font-mono">light</code> or <code className="text-[11px] font-mono">dark</code>) so the interface loads without a visual flash of wrong theme (FOUC).
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="no-tracking" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          3. No Advertising or Tracking Cookies
        </h2>
        <p>
          Because we do not load third-party ad networks, social media widgets, or invasive analytics pixels, <strong>we do not show an intrusive cookie consent banner</strong> under applicable data protection laws (such as GDPR and ePrivacy Directive), which exempt strictly necessary functional cookies.
        </p>
      </section>

      <section id="managing" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          4. Managing Your Preferences
        </h2>
        <p>
          You can clear your session cookie at any time by clicking <strong>Logout</strong> in the navbar, which commands the server to clear the <code className="text-xs font-mono">token</code> cookie immediately.
        </p>
        <p>
          You can also clear cookies or disable them completely through your web browser settings. Note that disabling cookies will prevent you from signing in to your Sleepnot dashboard.
        </p>
      </section>

      <section id="contact" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          5. Questions
        </h2>
        <p>
          If you have questions about our cookie usage, please submit an inquiry via our{' '}
          <Link to="/contact" className="text-emerald-600 dark:text-emerald-400 underline font-medium">
            Contact Form
          </Link>.
        </p>
      </section>
    </LegalLayout>
  );
}
