'use client';

import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, id, className = '', ...props }: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--foreground-muted)]"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`
          w-full rounded-lg border-2 bg-[var(--bg-input)] px-4 py-3 text-sm
          text-[var(--foreground)]
          placeholder:text-[var(--foreground-muted)] placeholder:opacity-60
          transition-all duration-[var(--duration-normal)] ease-[var(--ease-bounce)]
          focus:outline-none
          ${error
            ? 'border-[var(--error)] shadow-[4px_4px_0px_0px_var(--error)]'
            : 'border-[var(--border-input)] focus:border-[var(--accent)] focus:shadow-[var(--shadow-focus)]'
          }
          ${className}
        `.trim()}
        {...props}
      />
      {error && (
        <p className="mt-1.5 text-xs font-medium text-[var(--error)]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
