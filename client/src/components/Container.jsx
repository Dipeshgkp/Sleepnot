import React from 'react';

/**
 * Shared Container component for consistent spacing and alignment across all pages.
 */
export default function Container({ children, className = '', size = '7xl' }) {
  const sizeClass = {
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    '6xl': 'max-w-6xl',
    '7xl': 'max-w-7xl',
  }[size] || 'max-w-7xl';

  return (
    <div className={`w-full ${sizeClass} mx-auto px-4 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  );
}
