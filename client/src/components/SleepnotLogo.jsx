import React from 'react';

/**
 * SleepnotLogo Component
 * Renders the clean, geometric Sleepnot brand mark matching the brand identity:
 * - Straight upright index finger tapping an emerald-green keep-alive ping dot
 * - 4 concentric signal ripple arcs on left and right
 * - Radial gradient emerald node
 * - Smooth outward-swooping thumb and neatly folded fingers with knuckle crease accents
 * - Geometric wordmark: "Sleep" (slate-800 / slate-100) + "not" (emerald-500)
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
      <defs>
        <radialGradient id="sleepnotNodeGlow" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="65%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#059669" />
        </radialGradient>
      </defs>

      {/* 4 Concentric Signal Ripples Left (centered at cx=40, cy=26) */}
      <path
        d="M 31.32 17.01 A 12.50 12.50 0 0 0 31.32 34.99"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 27.84 13.41 A 17.50 17.50 0 0 0 27.84 38.59"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 24.37 9.81 A 22.50 22.50 0 0 0 24.37 42.19"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 20.90 6.22 A 27.50 27.50 0 0 0 20.90 45.78"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* 4 Concentric Signal Ripples Right (centered at cx=40, cy=26) */}
      <path
        d="M 48.68 17.01 A 12.50 12.50 0 0 1 48.68 34.99"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 52.16 13.41 A 17.50 17.50 0 0 1 52.16 38.59"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 55.63 9.81 A 22.50 22.50 0 0 1 57.73 39.85"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 59.10 6.22 A 27.50 27.50 0 0 1 62.80 41.38"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Keep-Alive Emerald Node with Radial Gradient */}
      <circle cx="40" cy="26" r="8" fill="url(#sleepnotNodeGlow)" />

      {/* Crisp Geometric Pointing Hand Outline */}
      <path
        d="M 36.5 48
           L 36.5 25.5
           A 3.5 3.5 0 0 1 43.5 25.5
           L 43.5 38.5
           C 43.5 36.5 48.5 36.5 48.5 39.5
           C 48.5 39.5 54 39.5 54 43
           C 54 43 59.5 43 59.5 47
           L 59.5 59.5
           C 59.5 66 52 69.5 44 69.5
           C 36 69.5 27.5 66 25.5 59.5
           L 18.5 48
           C 16.5 44 20.5 41 24.5 42.5
           C 27.5 44 31 47.5 33.5 50
           L 36.5 48 Z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Neatly Folded Finger Crease Accents */}
      <path
        d="M 43.5 42 L 48.5 42"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M 48.5 45.5 L 53.5 45.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );

  if (iconOnly) {
    return (
      <svg
        viewBox="0 0 80 80"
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
      viewBox="0 0 280 80"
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
        x="84"
        y="51"
        fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
        fontSize="44"
        letterSpacing="-1.2px"
      >
        <tspan className="fill-slate-800 dark:fill-slate-100 font-bold">Sleep</tspan>
        <tspan className="fill-emerald-500 font-extrabold">not</tspan>
      </text>
    </svg>
  );
}
