'use client';

import React from 'react';

type CardVariant = 'default' | 'pink' | 'amber' | 'mint' | 'violet';

interface CardProps {
  children: React.ReactNode;
  variant?: CardVariant;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

const shadows: Record<CardVariant, string> = {
  default: 'shadow-[var(--shadow-card)]',
  pink: 'shadow-[var(--shadow-card-pink)]',
  amber: 'shadow-[var(--shadow-card-amber)]',
  mint: 'shadow-[var(--shadow-card-mint)]',
  violet: 'shadow-[var(--shadow-card-violet)]',
};

export function Card({ children, variant = 'default', className = '', hover = false, onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={`
        relative rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)]
        ${shadows[variant]}
        ${hover ? 'transition-all duration-[var(--duration-normal)] ease-[var(--ease-bounce)] hover:-rotate-1 hover:scale-[1.02] cursor-pointer' : ''}
        ${className}
      `.trim()}
    >
      {children}
    </div>
  );
}

// Floating icon circle that sits half-in/half-out of the top border
export function CardIcon({ children, color = 'accent' }: { children: React.ReactNode; color?: string }) {
  const colorMap: Record<string, string> = {
    accent: 'bg-[var(--accent)]',
    pink: 'bg-[var(--secondary)]',
    amber: 'bg-[var(--tertiary)]',
    mint: 'bg-[var(--quaternary)]',
  };
  return (
    <div
      className={`
        absolute -top-5 left-5 flex h-12 w-12 items-center justify-center
        rounded-full border-2 border-[var(--border-strong)]
        ${colorMap[color] || colorMap.accent}
        shadow-[var(--shadow-pop)]
      `.trim()}
    >
      {children}
    </div>
  );
}
