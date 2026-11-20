// TEMPLATE: Sleepnot Privacy Policy Template
// Code comment only: Customize via siteConfig in client/src/config/site.js. Not visible to visitors.

import React from 'react';
import { Link } from 'react-router-dom';
import LegalLayout from '../../components/LegalLayout';
import siteConfig from '../../config/site';

export default function PrivacyPolicyPage() {
  const sections = [
    { id: 'operator', label: '1. Who Operates the Service' },
    { id: 'data-collected', label: '2. Information We Collect' },
    { id: 'purpose', label: '3. How We Use Information' },
    { id: 'retention', label: '4. Data Retention & Deletion' },
    { id: 'sharing', label: '5. Sharing & Third Parties' },
    { id: 'cookies', label: '6. Cookies & Local Storage' },
    { id: 'security', label: '7. Information Security' },
    { id: 'user-rights', label: '8. Your Rights (DPDP & GDPR)' },
    { id: 'age-limit', label: '9. Age Limit' },
    { id: 'breach-handling', label: '10. Incident & Breach Handling' },
    { id: 'policy-changes', label: '11. Changes to This Policy' },
    { id: 'contact', label: '12. Grievance & Inquiries' },
  ];

  return (
    <LegalLayout
      title="Privacy Policy"
      subtitle="How Sleepnot handles account information, telemetry data, and your privacy rights."
      description="Sleepnot Privacy Policy detailing data collection, 7-day telemetry retention, rights under DPDP Act 2023 and GDPR, and account controls."
      sections={sections}
    >
      <section id="operator" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          1. Who Operates the Service
        </h2>
        <p>
          Sleepnot is a software service operated by <strong>the Sleepnot team</strong> ("we", "us", or "our"). We provide an automated HTTP keep-alive monitoring platform engineered to help students and software developers prevent free-tier cloud applications from idling or sleeping.
        </p>
        <p>
          To protect the privacy and safety of our maintainers, all inquiries, legal notices, and privacy requests are managed directly through our on-site contact form at{' '}
          <Link to="/contact" className="text-emerald-600 dark:text-emerald-400 font-medium underline">
            /contact
          </Link>.
        </p>
      </section>

      <section id="data-collected" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          2. Information We Collect
        </h2>
        <p>
          We believe in strict data minimization. Sleepnot only collects information that is technically required to authenticate your account and execute scheduled keep-alive pings:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Account Credentials:</strong> Your email address and a cryptographically hashed representation of your password (hashed using bcrypt with salt factor 10). We never store or have access to plaintext passwords.
          </li>
          <li>
            <strong>Monitored Site Details:</strong> Site names, public HTTP/HTTPS URLs you submit for monitoring, your selected ping interval (5, 10, or 14 minutes), active daily hour preferences, and cryptographic ownership verification tokens.
          </li>
          <li>
            <strong>Ping Telemetry & Availability Logs:</strong> Timestamp of each ping, HTTP response status code (e.g., 200, 502), response latency measured in milliseconds, and calculated 24-hour uptime percentages.
          </li>
          <li>
            <strong>Inquiry Messages:</strong> When you submit a message via the Contact or Abuse forms, we receive your name, email for reply, selected inquiry topic, and message text.
          </li>
        </ul>
        <p className="text-xs text-slate-500 italic">
          We do NOT collect billing details, physical addresses, phone numbers, browser fingerprinting profiles, or tracking cookies.
        </p>
      </section>

      <section id="purpose" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          3. How We Use Information
        </h2>
        <p>We process collected information exclusively for the following legitimate purposes:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Executing scheduled HTTP GET keep-alive requests to your configured application URLs.</li>
          <li>Verifying website ownership to guarantee you own or are authorized to monitor target endpoints.</li>
          <li>Calculating and rendering latency charts and uptime statistics in your private dashboard.</li>
          <li>Sending automated email alerts when your site fails 3 consecutive pings or recovers, provided you have enabled email notifications in your settings.</li>
          <li>Enforcing per-account rate limits, SSRF shields, and fair-use quotas (up to 5 sites).</li>
        </ul>
      </section>

      <section id="retention" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          4. Data Retention & Deletion
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Ping Telemetry Logs:</strong> Stored for exactly <strong>7 days</strong>. Our database maintains an automated TTL (Time-To-Live) index that automatically purges ping records older than 7 days.
          </li>
          <li>
            <strong>Account and Site Data:</strong> Maintained only for as long as your account is active. When you delete your account in{' '}
            <Link to="/settings" className="text-emerald-600 dark:text-emerald-400 font-medium underline">
              Settings
            </Link>, all your site records, verification tokens, and ping logs are immediately and permanently erased from the database.
          </li>
        </ul>
      </section>

      <section id="sharing" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          5. Sharing & Third Parties
        </h2>
        <p>
          <strong>We never sell, rent, monetize, or trade your personal data.</strong> Information is shared solely with trusted infrastructure providers required to host the service:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Cloud Database & Hosting:</strong> MongoDB Atlas (cloud database storage with encryption at rest and in transit) and container hosting platforms (such as Render).
          </li>
          <li>
            <strong>Transactional Email Service:</strong> SMTP email providers used strictly for delivering password reset tokens, downtime alerts, and contact inquiries.
          </li>
        </ul>
      </section>

      <section id="cookies" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          6. Cookies & Local Storage
        </h2>
        <p>Sleepnot uses only functional, strictly necessary state mechanisms:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <code className="text-xs font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">token</code>: An <code className="text-xs font-mono">httpOnly</code>, secure session cookie storing a signed JSON Web Token (JWT) with a 7-day expiration. This cookie cannot be accessed via JavaScript.
          </li>
          <li>
            <code className="text-xs font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">sleepnot-theme</code>: A local storage key storing your visual theme preference (<code className="text-xs font-mono">"light"</code> or <code className="text-xs font-mono">"dark"</code>) to prevent theme flicker on page load.
          </li>
        </ul>
        <p>We do not use advertising cookies, tracking pixels, or third-party web analytics trackers.</p>
      </section>

      <section id="security" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          7. Information Security
        </h2>
        <p>
          We employ industry-standard defenses to protect your account and the internet ecosystem:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Passwords hashed with bcrypt (cost factor 10).</li>
          <li>Strict SSRF (Server-Side Request Forgery) protection with socket-layer DNS rebinding defense.</li>
          <li>Helmet HTTP security headers, CORS origin whitelisting, and rate-limiting on authentication endpoints.</li>
          <li>TLS 1.2+ encryption for all inbound and outbound web traffic.</li>
        </ul>
      </section>

      <section id="user-rights" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          8. Your Rights (DPDP Act 2023 & GDPR)
        </h2>
        <p>
          We respect privacy rights aligned with India's Digital Personal Data Protection (DPDP) Act 2023 and the General Data Protection Regulation (GDPR):
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Right to Access & Export:</strong> You can download a complete JSON export of all personal data, site configurations, and telemetry associated with your account anytime via <Link to="/settings" className="text-emerald-600 dark:text-emerald-400 underline font-medium">Settings &rarr; Export My Data</Link>.
          </li>
          <li>
            <strong>Right to Correction:</strong> You can update site URLs, ping intervals, active hours, and passwords directly in your dashboard and settings.
          </li>
          <li>
            <strong>Right to Erasure (Account Deletion):</strong> You can permanently delete your account and all associated data at any time via <Link to="/settings" className="text-emerald-600 dark:text-emerald-400 underline font-medium">Settings &rarr; Delete My Account</Link>.
          </li>
          <li>
            <strong>Right to Opt Out (Domain Owners):</strong> If someone has added a domain you own without authorization, you can block all pings immediately via our <Link to="/abuse" className="text-emerald-600 dark:text-emerald-400 underline font-medium">Abuse / Opt-Out Form</Link>.
          </li>
        </ul>
      </section>

      <section id="age-limit" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          9. Age Limit
        </h2>
        <p>
          Sleepnot is designed for developers, students, and professionals aged 13 and above. We do not knowingly collect personal data from children under 13.
        </p>
      </section>

      <section id="breach-handling" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          10. Incident & Breach Handling
        </h2>
        <p>
          In the event of a verified security incident affecting personal credentials, we will notify registered users via email without undue delay, accompanied by actionable remediation instructions.
        </p>
      </section>

      <section id="policy-changes" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          11. Changes to This Policy
        </h2>
        <p>
          We may update this Privacy Policy from time to time to reflect operational or regulatory adjustments. Material modifications will be highlighted on the website and noted in the changelog.
        </p>
      </section>

      <section id="contact" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          12. Grievance & Inquiries
        </h2>
        <p>
          For privacy inquiries, data subject rights requests, or grievances under applicable laws, please submit a message using our dedicated on-site form:
        </p>
        <div className="pt-2">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-sm"
          >
            Submit a Privacy Request
          </Link>
        </div>
      </section>
    </LegalLayout>
  );
}
