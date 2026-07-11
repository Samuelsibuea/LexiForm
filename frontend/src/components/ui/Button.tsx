'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-[var(--accent)] text-white border-[var(--border-strong)] shadow-[var(--shadow-pop)] hover:shadow-[var(--shadow-pop-hover)] hover:-translate-x-0.5 hover:-translate-y-0.5 active:shadow-[var(--shadow-pop-active)] active:translate-x-0.5 active:translate-y-0.5',
  secondary:
    'bg-transparent text-[var(--foreground)] border-[var(--border-strong)] hover:bg-[var(--tertiary)] hover:text-[var(--border-strong)]',
  danger:
    'bg-[var(--error)] text-white border-[var(--border-strong)] shadow-[var(--shadow-pop)] hover:shadow-[var(--shadow-pop-hover)] hover:-translate-x-0.5 hover:-translate-y-0.5 active:shadow-[var(--shadow-pop-active)] active:translate-x-0.5 active:translate-y-0.5',
  ghost:
    'bg-transparent text-[var(--foreground)] border-transparent hover:bg-[var(--bg-muted)]',
};

const sizes: Record<Size, string> = {
  sm: 'text-xs px-4 py-2 gap-1.5',
  md: 'text-sm px-5 py-2.5 gap-2',
  lg: 'text-base px-7 py-3.5 gap-2.5',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center
        font-bold font-[var(--font-body)]
        rounded-full
        border-2
        transition-all
        duration-[var(--duration-normal)]
        ease-[var(--ease-bounce)]
        disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `.trim()}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.5} />
      ) : (
        children
      )}
    </button>
  );
}
