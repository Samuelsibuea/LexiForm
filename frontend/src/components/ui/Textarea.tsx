'use client';

import React from 'react';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  showCount?: boolean;
  maxChars?: number;
  currentCount?: number;
}

export function Textarea({
  label,
  error,
  showCount,
  maxChars,
  currentCount = 0,
  id,
  className = '',
  ...props
}: TextareaProps) {
  const textareaId = id || label?.toLowerCase().replace(/\s+/g, '-');
  const overLimit = maxChars ? currentCount > maxChars : false;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={textareaId}
          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--foreground-muted)]"
        >
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={`
          w-full rounded-lg border-2 bg-[var(--bg-input)] px-4 py-3 text-sm
          text-[var(--foreground)]
          placeholder:text-[var(--foreground-muted)] placeholder:opacity-60
          transition-all duration-[var(--duration-normal)] ease-[var(--ease-bounce)]
          focus:outline-none resize-none
          ${error || overLimit
            ? 'border-[var(--error)] shadow-[4px_4px_0px_0px_var(--error)]'
            : 'border-[var(--border-input)] focus:border-[var(--accent)] focus:shadow-[var(--shadow-focus)]'
          }
          ${className}
        `.trim()}
        {...props}
      />
      {(showCount || error) && (
        <div className="mt-1.5 flex items-center justify-between">
          {error ? (
            <p className="text-xs font-medium text-[var(--error)]" role="alert">{error}</p>
          ) : <span />}
          {showCount && maxChars && (
            <span
              className="text-xs font-bold"
              style={{ color: overLimit ? 'var(--error)' : 'var(--foreground-muted)' }}
            >
              {currentCount} / {maxChars}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
