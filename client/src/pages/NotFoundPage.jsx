import React from 'react';
import { Link } from 'react-router-dom';
import Container from '../components/Container';
import MetaTags from '../components/MetaTags';
import { Home, LayoutDashboard, HelpCircle, ArrowLeft } from 'lucide-react';
import SleepnotLogo from '../components/SleepnotLogo';

export default function NotFoundPage() {
  return (
    <div className="py-20 md:py-32 min-h-[calc(100vh-64px)] flex items-center justify-center">
      <MetaTags
        title="Page Not Found (404)"
        description="The page you requested could not be found on Sleepnot."
        noindex={true}
      />
      <Container size="4xl">
        <div className="text-center space-y-6 max-w-lg mx-auto">
          <div className="flex justify-center mb-2">
            <SleepnotLogo iconOnly height={54} />
          </div>

          <div className="inline-block px-3 py-1 rounded-full text-xs font-mono font-bold bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20">
            HTTP 404 — Not Found
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            We couldn't find that page
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            The link you followed may be broken, or the page may have been moved or removed. Check the URL or use one of the shortcuts below.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-semibold transition shadow-sm"
            >
              <Home className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-semibold transition"
            >
              <LayoutDashboard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Go to Dashboard</span>
            </Link>
            <Link
              to="/faq"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-semibold transition"
            >
              <HelpCircle className="w-4 h-4" />
              <span>View FAQ</span>
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
