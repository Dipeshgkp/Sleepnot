import React from 'react';

/**
 * Standardized Input Component
 * Clean 40px input, 8px radius, 1px border, emerald focus ring.
 */
export default function Input({
  label,
  error,
  helperText,
  icon: Icon = null,
  rightElement = null,
  className = '',
  id,
  type = 'text',
  ...props
}) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-[var(--text)] mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
            <Icon className="w-4 h-4" strokeWidth={1.75} />
          </div>
        )}
        <input
          id={inputId}
          type={type}
          className={`h-10 w-full rounded-lg bg-[var(--surface)] border ${
            error
              ? 'border-rose-500 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
              : 'border-[var(--border)] focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
          } ${Icon ? 'pl-9' : 'px-3'} ${
            rightElement ? 'pr-10' : 'pr-3'
          } text-sm text-[var(--text)] placeholder-[var(--text-muted)] transition-colors outline-none disabled:opacity-50 disabled:bg-[var(--surface-hover)] ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] flex items-center">
            {rightElement}
          </div>
        )}
      </div>
      {error ? (
        <p className="mt-1.5 text-xs text-rose-500">{error}</p>
      ) : helperText ? (
        <p className="mt-1.5 text-xs text-[var(--text-muted)]">{helperText}</p>
      ) : null}
    </div>
  );
}
