import React from 'react';

/**
 * SleepnotLogo Component
 * Renders the custom vector Sleepnot brand mark:
 * - Geometric line-art pointing hand tapping a glowing emerald-green ping node
 * - 3 concentric signal ripple arcs radiating on left & right
 * - Clean geometric wordmark: "Sleep" (slate) + "not" (emerald)
 *
 * Supports `iconOnly` prop to render just the mark.
 */
export default function SleepnotLogo({
  iconOnly = false,
  className = '',
  height = 36,
  style = {},
}) {
  if (iconOnly) {
    return (
      <svg
        viewBox="0 0 76 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${className}`}
        style={{ height, width: 'auto', ...style }}
        aria-label="Sleepnot Icon"
      >
        <g transform="translate(4, 5)">
          {/* Signal Ripples Left (Arcs centered at cx=34, cy=22) */}
          <path
            d="M 23 12 A 15 15 0 0 0 23 32"
            className="stroke-slate-800 dark:stroke-slate-100"
            strokeWidth="2.75"
            strokeLinecap="round"
          />
          <path
            d="M 17 6 A 23 23 0 0 0 17 38"
            className="stroke-slate-800 dark:stroke-slate-100"
            strokeWidth="2.75"
            strokeLinecap="round"
          />
          <path
            d="M 11 0 A 31 31 0 0 0 11 44"
            className="stroke-slate-800 dark:stroke-slate-100"
            strokeWidth="2.75"
            strokeLinecap="round"
          />

          {/* Signal Ripples Right */}
          <path
            d="M 45 12 A 15 15 0 0 1 45 32"
            className="stroke-slate-800 dark:stroke-slate-100"
            strokeWidth="2.75"
            strokeLinecap="round"
          />
          <path
            d="M 51 6 A 23 23 0 0 1 51 38"
            className="stroke-slate-800 dark:stroke-slate-100"
            strokeWidth="2.75"
            strokeLinecap="round"
          />
          <path
            d="M 57 0 A 31 31 0 0 1 57 44"
            className="stroke-slate-800 dark:stroke-slate-100"
            strokeWidth="2.75"
            strokeLinecap="round"
          />

          {/* Glowing Emerald Ping Node */}
          <circle cx="34" cy="22" r="8.5" className="fill-emerald-500" />
          <circle cx="34" cy="22" r="6" fill="#34D399" opacity="0.4" />

          {/* Geometric Pointing Hand */}
          <path
            d="M 30.5 22
               C 30.5 18 37.5 18 37.5 22
               L 37.5 37
               C 38 36 42 35.5 44.5 37.5
               C 46.5 39 46.5 41.5 44.5 43
               C 46.5 44 46.5 46.5 44.5 48
               C 46 49 46 51.5 44 53
               C 42 55 42 59 40.5 62
               C 38.5 66 34.5 66 31 64
               L 27.5 59
               C 25.5 57.5 21.5 55 19 51
               C 17.5 48.5 19 46 21.5 45.5
               C 24 45 26 47 27.5 49.5
               L 30.5 42
               Z"
            className="fill-white dark:fill-slate-900 stroke-slate-800 dark:stroke-slate-100"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Knuckle separation creases */}
          <path
            d="M 37.5 42.5 C 40 42.5 42.5 42.8 44.5 43.2"
            className="stroke-slate-800 dark:stroke-slate-100"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 37.5 47.5 C 40 47.5 42.5 47.8 44.5 48.2"
            className="stroke-slate-800 dark:stroke-slate-100"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 250 68"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      style={{ height, width: 'auto', ...style }}
      aria-label="Sleepnot Logo"
    >
      <g id="icon-mark" transform="translate(2, 0)">
        {/* Signal Ripples Left (Arcs centered at cx=34, cy=22) */}
        <path
          d="M 23 12 A 15 15 0 0 0 23 32"
          className="stroke-slate-800 dark:stroke-slate-100"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <path
          d="M 17 6 A 23 23 0 0 0 17 38"
          className="stroke-slate-800 dark:stroke-slate-100"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <path
          d="M 11 0 A 31 31 0 0 0 11 44"
          className="stroke-slate-800 dark:stroke-slate-100"
          strokeWidth="2.75"
          strokeLinecap="round"
        />

        {/* Signal Ripples Right */}
        <path
          d="M 45 12 A 15 15 0 0 1 45 32"
          className="stroke-slate-800 dark:stroke-slate-100"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <path
          d="M 51 6 A 23 23 0 0 1 51 38"
          className="stroke-slate-800 dark:stroke-slate-100"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <path
          d="M 57 0 A 31 31 0 0 1 57 44"
          className="stroke-slate-800 dark:stroke-slate-100"
          strokeWidth="2.75"
          strokeLinecap="round"
        />

        {/* Glowing Emerald Ping Node */}
        <circle cx="34" cy="22" r="8.5" className="fill-emerald-500" />
        <circle cx="34" cy="22" r="6" fill="#34D399" opacity="0.4" />

        {/* Geometric Pointing Hand */}
        <path
          d="M 30.5 22
             C 30.5 18 37.5 18 37.5 22
             L 37.5 37
             C 38 36 42 35.5 44.5 37.5
             C 46.5 39 46.5 41.5 44.5 43
             C 46.5 44 46.5 46.5 44.5 48
             C 46 49 46 51.5 44 53
             C 42 55 42 59 40.5 62
             C 38.5 66 34.5 66 31 64
             L 27.5 59
             C 25.5 57.5 21.5 55 19 51
             C 17.5 48.5 19 46 21.5 45.5
             C 24 45 26 47 27.5 49.5
             L 30.5 42
             Z"
          className="fill-white dark:fill-slate-900 stroke-slate-800 dark:stroke-slate-100"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Knuckle separation creases */}
        <path
          d="M 37.5 42.5 C 40 42.5 42.5 42.8 44.5 43.2"
          className="stroke-slate-800 dark:stroke-slate-100"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 37.5 47.5 C 40 47.5 42.5 47.8 44.5 48.2"
          className="stroke-slate-800 dark:stroke-slate-100"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>

      {/* Geometric Wordmark: "Sleep" (slate) + "not" (emerald) */}
      <text
        x="76"
        y="45"
        fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        fontSize="34"
        fontWeight="800"
        letterSpacing="-0.8px"
      >
        <tspan className="fill-slate-800 dark:fill-slate-50 font-bold">Sleep</tspan>
        <tspan className="fill-emerald-500 font-extrabold">not</tspan>
      </text>
    </svg>
  );
}
