import React from 'react';

/**
 * SleepnotLogo Component
 *
 * Design Direction (Linear / Vercel style):
 * - Simplified 24px Mark: emerald ping node (#10B981) + 2 concentric ripple arcs
 * - 8px gap
 * - Wordmark: "Sleep" (text color) + "not" (emerald-500) in Inter 600 (18px)
 * - Supports `iconOnly` prop
 * - Fully accessible and responsive in both Light and Dark themes
 */
export default function SleepnotLogo({
  iconOnly = false,
  className = '',
  markSize = 24,
}) {
  const mark = (
    <svg
      width={markSize}
      height={markSize}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 text-[#18181B] dark:text-[#FAFAFA]"
      aria-hidden="true"
    >
      {/* Left Concentric Ripple Arcs */}
      <path
        d="M 6.8 7.2 A 6.8 6.8 0 0 0 6.8 16.8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M 3.8 4.2 A 11 11 0 0 0 3.8 19.8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Right Concentric Ripple Arcs */}
      <path
        d="M 17.2 7.2 A 6.8 6.8 0 0 1 17.2 16.8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M 20.2 4.2 A 11 11 0 0 1 20.2 19.8"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Center Emerald Ping Node */}
      <circle cx="12" cy="12" r="3.5" fill="#10B981" />
    </svg>
  );

  if (iconOnly) {
    return (
      <div className={`inline-flex items-center justify-center ${className}`}>
        {mark}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2 select-none ${className}`}>
      {mark}
      <span className="font-semibold text-[18px] tracking-tight leading-none text-[#18181B] dark:text-[#FAFAFA]">
        Sleep<span className="text-emerald-500">not</span>
      </span>
    </div>
  );
}
