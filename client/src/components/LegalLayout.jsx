import React from 'react';
import { Link } from 'react-router-dom';
import Container from './Container';
import MetaTags from './MetaTags';
import siteConfig from '../config/site';
import { Clock, Shield, ChevronRight } from 'lucide-react';

export default function LegalLayout({
  title,
  subtitle,
  description,
  sections = [],
  children,
}) {
  return (
    <div className="py-12 md:py-20 min-h-[calc(100vh-64px)] print:py-4 print:text-black">
      <MetaTags title={title} description={description} canonicalPath={`/${title.toLowerCase().replace(/\s+/g, '-')}`} />
      <Container size="7xl">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 print:hidden">
          <Link to="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">Home</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-700 dark:text-slate-300 font-medium">{title}</span>
        </nav>

        {/* Header */}
        <div className="border-b border-slate-200 dark:border-slate-800 pb-8 mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 mb-4 print:hidden">
            <Shield className="w-3.5 h-3.5" /> Sleepnot Legal Documents
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
            {title}
          </h1>
          {subtitle && (
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed mb-4">
              {subtitle}
            </p>
          )}
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Last updated: {siteConfig.LAST_UPDATED}</span>
            <span className="mx-1.5">·</span>
            <span>Jurisdiction: {siteConfig.JURISDICTION}</span>
          </div>
        </div>

        {/* Two-Column Grid: TOC (Desktop) + Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Table of Contents (Sticky on Desktop, hidden in print) */}
          {sections.length > 0 && (
            <aside className="lg:col-span-4 hidden lg:block sticky top-24 print:hidden">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm dark:shadow-none">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-4">
                  On This Page
                </h3>
                <nav className="space-y-1.5">
                  {sections.map((section) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="block text-xs text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition py-1 hover:translate-x-0.5"
                    >
                      {section.label}
                    </a>
                  ))}
                </nav>
                <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
                  Questions regarding this document?{' '}
                  <Link to="/contact" className="text-emerald-600 dark:text-emerald-400 underline font-medium">
                    Submit a query
                  </Link>
                </div>
              </div>
            </aside>
          )}

          {/* Legal Document Content */}
          <article className={`${sections.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'} prose dark:prose-invert max-w-none text-slate-700 dark:text-slate-300 text-sm sm:text-base leading-relaxed space-y-8`}>
            {children}
          </article>
        </div>
      </Container>
    </div>
  );
}
