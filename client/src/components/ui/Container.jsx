import React from 'react';

/**
 * Shared Container Component
 * Max-width 1152px, centered, responsive horizontal padding (16 / 24 / 32px).
 * Unifies alignment across Navbar, Landing, Dashboard, and Auth pages.
 */
export default function Container({ children, className = '', ...props }) {
  return (
    <div
      className={`max-w-[1152px] mx-auto px-4 sm:px-6 lg:px-8 w-full ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
