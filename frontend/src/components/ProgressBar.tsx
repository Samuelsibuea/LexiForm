'use client';

export function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = total > 0 ? (current / total) * 100 : 0;

  return (
    <div className="relative">
      {/* Track */}
      <div className="h-5 w-full overflow-hidden rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-muted)]">
        {/* Fill */}
        <div
          className="h-full rounded-full bg-[var(--accent)] transition-all duration-500 ease-[var(--ease-bounce)]"
          style={{
            width: `${pct}%`,
            backgroundImage: 'repeating-linear-gradient(45deg, var(--accent), var(--accent) 10px, var(--accent-hover) 10px, var(--accent-hover) 20px)',
          }}
        />
      </div>
      {/* Percentage label */}
      <span className="absolute right-0 -top-6 text-xs font-bold text-[var(--foreground-muted)]">
        {current} / {total}
      </span>
    </div>
  );
}
