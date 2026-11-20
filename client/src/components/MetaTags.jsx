import React from 'react';
import { Helmet } from 'react-helmet-async';
import siteConfig from '../config/site';

export default function MetaTags({
  title,
  description = siteConfig.DESCRIPTION,
  canonicalPath = '',
  noindex = false,
  jsonLd = null,
}) {
  const fullTitle = title
    ? `${title} | ${siteConfig.SITE_NAME}`
    : `${siteConfig.SITE_NAME} — ${siteConfig.TAGLINE}`;

  const canonicalUrl = `${siteConfig.SITE_URL.replace(/\/+$/, '')}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`;
  const ogImageUrl = `${siteConfig.SITE_URL.replace(/\/+$/, '')}/og-image.png`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />

      {noindex && <meta name="robots" content="noindex, nofollow" />}
      {!noindex && <meta name="robots" content="index, follow" />}

      {/* Open Graph */}
      <meta property="og:site_name" content={siteConfig.SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={ogImageUrl} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="Sleepnot — Keep-alive automation for free-tier apps" />

      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImageUrl} />

      {/* Structured Data (JSON-LD) */}
      {jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      )}
    </Helmet>
  );
}
