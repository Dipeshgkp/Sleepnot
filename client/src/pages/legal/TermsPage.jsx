// TEMPLATE: Sleepnot Terms of Service Template
// Code comment only: Customize via siteConfig in client/src/config/site.js. Not visible to visitors.

import React from 'react';
import { Link } from 'react-router-dom';
import LegalLayout from '../../components/LegalLayout';
import siteConfig from '../../config/site';

export default function TermsPage() {
  const sections = [
    { id: 'acceptance', label: '1. Acceptance of Terms' },
    { id: 'eligibility', label: '2. Eligibility & Accounts' },
    { id: 'description', label: '3. Service Description' },
    { id: 'free-service', label: '4. Free Service "As Is"' },
    { id: 'user-responsibilities', label: '5. User Responsibilities & Host Terms' },
    { id: 'ownership-verification', label: '6. Ownership Verification' },
    { id: 'fair-use', label: '7. Fair Use & Rate Limits' },
    { id: 'prohibited-use', label: '8. Prohibited Conduct' },
    { id: 'ip-copyright', label: '9. Copyright & Trademarks' },
    { id: 'disclaimer', label: '10. Disclaimer of Warranties' },
    { id: 'liability', label: '11. Limitation of Liability' },
    { id: 'termination', label: '12. Termination & Account Deletion' },
    { id: 'governing-law', label: '13. Governing Law' },
    { id: 'contact', label: '14. Contact & Inquiries' },
  ];

  return (
    <LegalLayout
      title="Terms of Service"
      subtitle="Agreement governing your use of the Sleepnot automated keep-alive monitoring platform."
      description="Sleepnot Terms of Service covering service description, user responsibilities, host policies, disclaimer of warranties, and governing law."
      sections={sections}
    >
      <section id="acceptance" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          1. Acceptance of Terms
        </h2>
        <p>
          By creating an account, accessing, or using Sleepnot ("the Service"), you agree to be bound by these Terms of Service ("Terms") and our Privacy Policy. If you do not agree to these Terms, do not register for or use the Service.
        </p>
      </section>

      <section id="eligibility" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          2. Eligibility & Accounts
        </h2>
        <p>
          You must be at least 13 years old to use Sleepnot. When registering an account, you must provide a valid email address and maintain the confidentiality of your credentials. You are solely responsible for all activities occurring under your account.
        </p>
      </section>

      <section id="description" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          3. Service Description
        </h2>
        <p>
          Sleepnot sends periodic automated HTTP GET requests to user-configured web application URLs at selected intervals (5, 10, or 14 minutes) to keep inactive cloud hosting containers warm and prevent cold starts. The service also logs response telemetry for 7 days and dispatches email alerts on consecutive ping failures.
        </p>
      </section>

      <section id="free-service" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          4. Free Service "As Is" (No Uptime Guarantee)
        </h2>
        <p>
          Sleepnot is provided as a <strong>free, community-oriented utility</strong> for students, educators, and indie developers. 
        </p>
        <p>
          The service is provided on an <strong>"AS IS" and "AS AVAILABLE"</strong> basis without SLA (Service Level Agreement) or uptime guarantees. We do not warrant that keep-alive pings will be uninterrupted, error-free, or executed at the exact millisecond of every cron cycle.
        </p>
      </section>

      <section id="user-responsibilities" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          5. User Responsibilities & Host Terms
        </h2>
        <div className="p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl text-amber-900 dark:text-amber-300 text-sm leading-relaxed">
          <strong>Important notice on cloud hosting policies:</strong> Some cloud hosting providers (including Render, Koyeb, Railway, and Fly.io) maintain specific policies regarding free-tier instance hours or artificial activity simulation. Furthermore, free monthly compute hours (e.g., Render's 750 free instance hours per month) may run out faster if an application is kept awake 24/7.
        </div>
        <p>
          As a user of Sleepnot, you acknowledge and agree that:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>You will only add websites that you own or have explicit written permission to monitor.</li>
          <li>You are responsible for reviewing and complying with the Terms of Service and Acceptable Use Policies of your hosting provider.</li>
          <li>You bear sole responsibility for any account suspension, bandwidth charges, or exhaustion of monthly free-tier instance hours imposed by your hosting provider.</li>
          <li>We strongly advise using our <strong>Custom Active Hours</strong> feature (e.g., 09:00 to 22:00) so your apps can rest overnight, conserving energy and quota.</li>
        </ul>
      </section>

      <section id="ownership-verification" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          6. Ownership Verification
        </h2>
        <p>
          To prevent unauthorized traffic and abuse, every site added to Sleepnot requires cryptographic ownership verification before automated keep-alive pings are scheduled.
        </p>
        <p>
          You must expose a route at <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">/sleepnot-verify</code> returning your unique token. Changing a monitored URL immediately resets verification status.
        </p>
      </section>

      <section id="fair-use" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          7. Fair Use & Rate Limits
        </h2>
        <p>To ensure availability for all students and developers, the following limits are enforced:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>A maximum of <strong>5 monitored sites</strong> per registered account.</li>
          <li>Ping intervals restricted to <strong>5, 10, or 14 minutes</strong>.</li>
          <li>A per-domain rate limit allowing at most 1 ping per 5 minutes to any single domain.</li>
          <li>A 64 KB response stream cap to prevent memory exhaustion from large payload responses.</li>
        </ul>
      </section>

      <section id="prohibited-use" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          8. Prohibited Conduct
        </h2>
        <p>You agree not to use Sleepnot to:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Conduct Denial-of-Service (DoS), stress testing, or port scanning against any server or network.</li>
          <li>Target localhost, loopback, private subnets, link-local addresses, or cloud metadata endpoints.</li>
          <li>Circumvent or attempt to bypass ownership verification or SSRF validation controls.</li>
          <li>Create automated, scripted, or abusive bulk registrations.</li>
          <li>Monitor websites hosting illegal, harmful, or malicious software.</li>
        </ul>
        <p>
          See our <Link to="/acceptable-use" className="text-emerald-600 dark:text-emerald-400 underline font-medium">Acceptable Use Policy</Link> for detailed requirements.
        </p>
      </section>

      <section id="ip-copyright" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          9. Copyright & Trademarks
        </h2>
        <p>
          The Sleepnot brand, logo, illustrations, software source code, and design are owned by the Sleepnot team and licensed under the open-source MIT License.
        </p>
        <p>
          Third-party names and trademarks—including Render, Koyeb, Railway, Fly.io, Vercel, and Glitch—are the property of their respective trademark holders. Sleepnot is an independent project and is not affiliated with, sponsored by, or endorsed by these entities.
        </p>
        <p>
          If you believe material available on or through the Service infringes your copyright or trademark, please contact us via our on-site form at <Link to="/contact" className="text-emerald-600 dark:text-emerald-400 underline font-medium">/contact</Link> with detailed claim particulars.
        </p>
      </section>

      <section id="disclaimer" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          10. Disclaimer of Warranties
        </h2>
        <p className="uppercase text-xs font-semibold tracking-wider text-slate-500">
          Disclaimer of Warranties
        </p>
        <p>
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, SLEEPNOT IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT. WE DO NOT WARRANT THAT THE SERVICE WILL PREVENT HOSTING PROVIDERS FROM SUSPENDING INACTIVE INSTANCES.
        </p>
      </section>

      <section id="liability" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          11. Limitation of Liability
        </h2>
        <p>
          TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL THE SLEEPNOT TEAM OR ITS CONTRIBUTORS BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING LOSS OF DATA, REVENUE, OR HOSTING ACCOUNT SUSPENSION ARISING FROM OR RELATED TO YOUR USE OF THE SERVICE.
        </p>
      </section>

      <section id="termination" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          12. Termination & Account Deletion
        </h2>
        <p>
          You may terminate these Terms at any time by deleting your account via <Link to="/settings" className="text-emerald-600 dark:text-emerald-400 underline font-medium">Settings</Link>. We reserve the right to suspend or terminate accounts that violate our Acceptable Use Policy without prior notice.
        </p>
      </section>

      <section id="governing-law" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          13. Governing Law
        </h2>
        <p>
          These Terms shall be governed by and construed in accordance with the laws of <strong>{siteConfig.JURISDICTION}</strong>, without regard to conflict of law provisions.
        </p>
      </section>

      <section id="contact" className="scroll-mt-24 space-y-3">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
          14. Contact & Inquiries
        </h2>
        <p>
          For questions or notices regarding these Terms, please reach out through our on-site contact form:
        </p>
        <div className="pt-2">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-sm"
          >
            Contact the Sleepnot Team
          </Link>
        </div>
      </section>
    </LegalLayout>
  );
}
