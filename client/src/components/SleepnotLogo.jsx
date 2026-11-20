import React from 'react';

/**
 * SleepnotLogo Component
 * Renders the clean, geometric Sleepnot brand mark:
 * - Straight upright index finger tapping an emerald-green keep-alive ping dot
 * - 3 concentric signal ripple arcs on left and right
 * - Neatly stacked folded fingers and smooth outward-swooping thumb
 * - Geometric wordmark: "Sleep" (slate-navy / off-white) + "not" (emerald)
 *
 * Supports `iconOnly` prop to render just the mark.
 */
export default function SleepnotLogo({
  iconOnly = false,
  className = '',
  height = 36,
  style = {},
}) {
  const iconContent = (
    <g className="text-slate-800 dark:text-slate-100">
      {/* 3 Concentric Signal Ripples Left (centered at cx=34, cy=15) */}
      <path
        d="M 26 9.5 A 8 8 0 0 0 26 20.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 20 5.5 A 14 14 0 0 0 20 24.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 14 1.5 A 20 20 0 0 0 14 28.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* 3 Concentric Signal Ripples Right (centered at cx=34, cy=15) */}
      <path
        d="M 42 9.5 A 8 8 0 0 1 42 20.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 48 5.5 A 14 14 0 0 1 48 24.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 54 1.5 A 20 20 0 0 1 54 28.5"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />

      {/* Keep-Alive Emerald Ping Node */}
      <circle cx="34" cy="15" r="3.5" className="fill-emerald-500" />
      <circle cx="34" cy="15" r="6" className="fill-emerald-500/20" />

      {/* Crisp Geometric Pointing Hand Outline */}
      <path
        d="M 31 22
           C 31 18.5 37 18.5 37 22
           L 37 33
           C 38.5 32.5 43 33 43 36
           C 43 39 39.5 39.5 37 39.5
           C 39 39.5 42.5 40 42.5 43
           C 42.5 46 39 46.5 36.5 46.5
           C 38.5 46.5 41.5 47 41.5 50
           C 41.5 53 38 53.5 36 53.5
           C 35 54.5 34 58 32 59
           C 29.5 60 26.5 59 25 56.5
           C 24 54 22 50.5 19 47
           C 16.5 44 17.5 40.5 20.5 40.5
           C 23.5 40.5 26 43 27.5 45.5
           C 29 42 31 37 31 33
           Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Neatly Folded Finger Crease Accents */}
      <path
        d="M 37 39.5 L 40.5 39.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 36.5 46.5 L 40 46.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );

  if (iconOnly) {
    return (
      <svg
        viewBox="0 0 68 68"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        style={{ height, width: 'auto', ...style }}
        aria-label="Sleepnot Icon"
      >
        {iconContent}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 240 68"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      style={{ height, width: 'auto', ...style }}
      aria-label="Sleepnot Logo"
    >
      {/* Icon Mark */}
      <g id="icon-mark">
        {iconContent}
      </g>

      {/* Geometric Wordmark: "Sleep" (slate) + "not" (emerald) */}
      <text
        x="74"
        y="44"
        fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        fontSize="34"
        letterSpacing="-0.8px"
      >
        <tspan className="fill-slate-800 dark:fill-slate-100 font-bold">Sleep</tspan>
        <tspan className="fill-emerald-500 font-extrabold">not</tspan>
      </text>
    </svg>
  );
}
