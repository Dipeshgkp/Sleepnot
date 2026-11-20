import React from 'react';

/**
 * StatusDot Component
 * Renders a restrained status indicator: small 6px dot + text label.
 * Statuses: 'up' (emerald), 'down' (red), 'unverified' (amber), 'paused' (gray).
 */
export default function StatusDot({ status, label, className = '' }) {
  const configs = {
    up: {
      dot: 'bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-400',
      defaultLabel: 'Online',
    },
    down: {
      dot: 'bg-rose-500',
      text: 'text-rose-700 dark:text-rose-400',
      defaultLabel: 'Down',
    },
    unverified: {
      dot: 'bg-amber-500',
      text: 'text-amber-700 dark:text-amber-400',
      defaultLabel: 'Unverified',
    },
    paused: {
      dot: 'bg-[#71717A] dark:bg-[#A1A1AA]',
      text: 'text-[#71717A] dark:text-[#A1A1AA]',
      defaultLabel: 'Paused',
    },
  };

  const current = configs[status] || configs.paused;
  const displayText = label || current.defaultLabel;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${current.text} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${current.dot}`} />
      <span>{displayText}</span>
    </span>
  );
}
