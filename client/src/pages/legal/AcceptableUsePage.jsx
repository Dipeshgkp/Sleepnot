// TEMPLATE: Sleepnot Acceptable Use Policy Template
// Code comment only: Customize via siteConfig in client/src/config/site.js. Not visible to visitors.

import React from 'react';
import { Link } from 'react-router-dom';
import LegalLayout from '../../components/LegalLayout';

export default function AcceptableUsePage() {
  const sections = [
    { id: 'purpose', label: '1. Purpose & Scope' },
    { id: 'ownership', label: '2. Ownership & Authorization' },
    { id: 'ssrf-infrastructure', label: '3. Network & SSRF Integrity' },
    { id: 'prohibited-activities', label: '4. Strictly Prohibited Activities' },
    { id: 'host-cooperation', label: '5. Host Provider Cooperation & Opt-Out' },
    { id: 'enforcement', label: '6. Violations & Enforcement' },
    { id: 'reporting', label: '7. Reporting Violations' },
  ];

  return (
    <LegalLayout
      title="Acceptable Use Policy"
      subtitle="Rules ensuring ethical keep-alive monitoring and preventing abuse across the internet ecosystem."
      description="Sleepnot Acceptable Use Policy prohibiting denial-of-service, SSRF attacks, scanning, and unauthorized endpoint monitoring."
      sections={sections}
    >
      <section id="purpose" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          1. Purpose & Scope
        </h2>
        <p>
          Sleepnot was created to solve a specific problem: eliminating cold starts for students, bootcamp learners, and independent makers running free-tier web services. This Acceptable Use Policy defines the standards of conduct required when interacting with our platform.
        </p>
      </section>

      <section id="ownership" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          2. Ownership & Authorization
        </h2>
        <p>
          You must only submit URLs for services that you personally operate or have explicit authorization to maintain. You must never configure keep-alive pings targeting arbitrary third-party services, government portals, banks, or services owned by individuals who have not consented.
        </p>
        <p>
          Our required <code className="text-xs font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">/sleepnot-verify</code> token check enforces this principle programmatically.
        </p>
      </section>

      <section id="ssrf-infrastructure" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          3. Network & SSRF Integrity
        </h2>
        <p>
          You must never attempt to use Sleepnot as an open proxy, port scanner, or reconnaissance probe. Sleepnot enforces socket-level inspection that rejects:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Loopback addresses (<code className="font-mono text-xs">127.0.0.0/8</code>, <code className="font-mono text-xs">::1</code>).</li>
          <li>Private networks (<code className="font-mono text-xs">10.0.0.0/8</code>, <code className="font-mono text-xs">172.16.0.0/12</code>, <code className="font-mono text-xs">192.168.0.0/16</code>).</li>
          <li>Cloud metadata endpoints (<code className="font-mono text-xs">169.254.169.254</code>).</li>
          <li>DNS rebinding vectors and open redirect hops.</li>
          <li>Non-HTTP schemes (<code className="font-mono text-xs">file://</code>, <code className="font-mono text-xs">ftp://</code>, <code className="font-mono text-xs">gopher://</code>).</li>
        </ul>
        <p>Any deliberate effort to bypass our SSRF shield constitutes an immediate violation.</p>
      </section>

      <section id="prohibited-activities" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          4. Strictly Prohibited Activities
        </h2>
        <p>The following activities are strictly prohibited:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Denial of Service:</strong> Attempting to overwhelm, flood, or degrade third-party servers or Sleepnot infrastructure.</li>
          <li><strong>Automated Registrations:</strong> Using bots, headless scrapers, or scripts to bulk-create accounts or circumvent the 5-site quota.</li>
          <li><strong>Malware & Phishing:</strong> Adding sites that distribute spyware, phishing forms, malware, or ransomware.</li>
          <li><strong>Traffic Obfuscation:</strong> Attempting to mask harmful network activity behind Sleepnot's user-agent.</li>
        </ul>
      </section>

      <section id="host-cooperation" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          5. Host Provider Cooperation & Opt-Out
        </h2>
        <p>
          Sleepnot identifies itself transparently on every HTTP request using the User-Agent header:
        </p>
        <pre className="p-3 bg-slate-900 text-slate-100 rounded-xl text-xs font-mono overflow-x-auto">
          User-Agent: Sleepnot/1.0 (+https://sleepnot.app/abuse)
        </pre>
        <p>
          Any webmaster or hosting platform may permanently block Sleepnot requests by returning HTTP 403 or submitting a request via our{' '}
          <Link to="/abuse" className="text-emerald-600 dark:text-emerald-400 underline font-medium">
            Abuse & Opt-Out Portal
          </Link>.
        </p>
      </section>

      <section id="enforcement" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          6. Violations & Enforcement
        </h2>
        <p>
          If an account is found to be in violation of this Acceptable Use Policy, we reserve the right to:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Immediately deactivate and delete the offending monitored sites.</li>
          <li>Permanently terminate the user account.</li>
          <li>Add the target domains or IP ranges to our global blocklist.</li>
        </ul>
      </section>

      <section id="reporting" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          7. Reporting Violations
        </h2>
        <p>
          To report suspected abuse, scanning, or unauthorized pings, please visit our{' '}
          <Link to="/abuse" className="text-emerald-600 dark:text-emerald-400 underline font-medium">
            Report Abuse Page
          </Link>{' '}
          or send a message through <Link to="/contact" className="text-emerald-600 dark:text-emerald-400 underline font-medium">/contact</Link>.
        </p>
      </section>
    </LegalLayout>
  );
}
