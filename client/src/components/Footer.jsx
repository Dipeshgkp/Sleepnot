import React from 'react';
import { Link } from 'react-router-dom';
import SleepnotLogo from './SleepnotLogo';
import siteConfig from '../config/site';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full mt-auto border-t border-[#DCEBE2] dark:border-slate-800 bg-white dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 transition-colors duration-150">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto py-12 lg:py-16">
          {/* 4 Columns (Desktop) / Stacked (Mobile) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
            {/* Column 1: Brand */}
            <div className="space-y-4 sm:col-span-2 lg:col-span-1">
              <Link to="/" className="inline-block hover:opacity-90 transition-opacity" title="Sleepnot Home">
                <SleepnotLogo height={32} />
              </Link>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
                Keep-alive pings for free-tier apps. Prevent cold starts on Render, Koyeb, and Railway deployments with automated, scheduled pings and downtime alerts.
              </p>
              <div className="pt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-500">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
                <span>Automated Keep-Alive Engine Active</span>
              </div>
            </div>

            {/* Column 2: Product */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
                Product
              </h4>
              <ul className="space-y-2.5 text-xs sm:text-sm">
                <li>
                  <Link to="/how-it-works" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link to="/faq" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    Frequently Asked Questions
                  </Link>
                </li>
                <li>
                  <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                    <span>Pricing</span>
                    <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 rounded-full">
                      100% Free
                    </span>
                  </span>
                </li>
                <li>
                  <Link to="/status" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition flex items-center gap-1.5">
                    <span>System Status</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Legal */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
                Legal
              </h4>
              <ul className="space-y-2.5 text-xs sm:text-sm">
                <li>
                  <Link to="/privacy" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link to="/cookies" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    Cookie Policy
                  </Link>
                </li>
                <li>
                  <Link to="/acceptable-use" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    Acceptable Use Policy
                  </Link>
                </li>
                <li>
                  <Link to="/licenses" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    Licenses & Credits
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Support */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
                Support
              </h4>
              <ul className="space-y-2.5 text-xs sm:text-sm">
                <li>
                  <Link to="/contact" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link to="/abuse" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    Report Abuse or Opt Out
                  </Link>
                </li>
                <li>
                  <Link to="/changelog" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    Changelog
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition">
                    About Sleepnot
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar: Copyright & Affiliation Disclaimer */}
          <div className="mt-12 pt-8 border-t border-[#DCEBE2] dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-col md:flex-row items-center justify-between gap-4 w-full min-w-0">
            <p className="shrink-0">© {currentYear} Sleepnot. All rights reserved.</p>
            <p className="text-center md:text-right max-w-full md:max-w-xl text-[11px] text-slate-500 dark:text-slate-500 break-words min-w-0">
              {siteConfig.AFFILIATION_DISCLAIMER}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
