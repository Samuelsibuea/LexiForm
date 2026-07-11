'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { BarChart3, CheckCircle2, Share2, Bell, LogOut, Trophy, Zap, ArrowRight } from 'lucide-react';
import { useQuizStore } from '../../store/quizStore';
import { getAnalyticsSummary, ApiException } from '../../lib/api';
import { useToast } from '../../components/Toast';
import { PushNotificationToggle } from '../../components/PushNotificationToggle';
import type { AnalyticsSummary } from '../../lib/types';

const STATS = [
  { key: 'generated', label: 'Quizzes Generated', icon: Zap, color: 'violet' as const },
  { key: 'completed', label: 'Quizzes Completed', icon: CheckCircle2, color: 'mint' as const },
  { key: 'shared', label: 'Quizzes Shared', icon: Share2, color: 'pink' as const },
];

const COLOR_MAP: Record<string, { bg: string; shadow: string }> = {
  violet: { bg: 'bg-[var(--accent)]', shadow: 'shadow-[var(--shadow-card-violet)]' },
  pink: { bg: 'bg-[var(--secondary)]', shadow: 'shadow-[var(--shadow-card-pink)]' },
  amber: { bg: 'bg-[var(--tertiary)]', shadow: 'shadow-[var(--shadow-card-amber)]' },
  mint: { bg: 'bg-[var(--quaternary)]', shadow: 'shadow-[var(--shadow-card-mint)]' },
};

export default function ProfilePage() {
  const { user, isAuthenticated, logout } = useQuizStore();
  const { showToast } = useToast();
  const router = useRouter();
  const [stats, setStats] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    getAnalyticsSummary()
      .then(setStats)
      .catch((err) => {
        if (err instanceof ApiException && err.status === 401) {
          logout();
          router.push('/login');
        }
      })
      .finally(() => setLoading(false));
  }, [isAuthenticated, router, logout]);

  const handleLogout = () => {
    logout();
    showToast('Logged out successfully', 'success');
    router.push('/');
  };

  if (!isAuthenticated) return null;

  return (
    <div className="relative min-h-[calc(100vh-65px)] overflow-hidden">
      {/* Background */}
      <div className="pointer-events-none absolute -right-20 -top-10 h-64 w-64 rounded-full bg-[var(--tertiary)] opacity-10" />
      <div className="pointer-events-none absolute -left-16 bottom-20 h-32 w-32 rounded-full bg-[var(--accent)] opacity-10 animate-float-slow" />
      <div className="dot-pattern pointer-events-none absolute inset-0 opacity-20" />

      <main className="relative z-10 mx-auto max-w-4xl px-4 py-16">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8"
        >
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--tertiary)] px-4 py-1.5 shadow-[var(--shadow-pop)]">
            <Trophy className="h-4 w-4 text-[var(--border-strong)]" strokeWidth={2.5} />
            <span className="text-xs font-bold text-[var(--border-strong)]">Your Dashboard</span>
          </div>
          <h1 className="mt-3 font-[var(--font-display)] text-4xl font-extrabold text-[var(--foreground)]">
            Hey, {user?.email?.split('@')[0] || 'there'}! 👋
          </h1>
          <p className="mt-1 text-sm text-[var(--foreground-muted)]">
            Track your quiz stats and manage your account.
          </p>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid gap-6 sm:grid-cols-3">
          {STATS.map((stat, i) => {
            const colors = COLOR_MAP[stat.color];
            return (
              <motion.div
                key={stat.key}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: i * 0.1, ease: [0.34, 1.56, 0.64, 1] }}
                className={`relative rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] ${colors.shadow} p-6 pt-8`}
              >
                <div className={`absolute -top-5 left-5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--border-strong)] ${colors.bg} shadow-[var(--shadow-pop)]`}>
                  <stat.icon className="h-6 w-6 text-white" strokeWidth={2.5} />
                </div>
                <div className="font-[var(--font-display)] text-4xl font-extrabold text-[var(--foreground)]">
                  {loading ? '—' : (stats?.[stat.key as keyof AnalyticsSummary] ?? 0)}
                </div>
                <div className="mt-1 text-xs font-bold uppercase tracking-wide text-[var(--foreground-muted)]">
                  {stat.label}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Account section */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="mt-8 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] p-6"
        >
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)]">
              <BarChart3 className="h-5 w-5 text-white" strokeWidth={2.5} />
            </div>
            <h2 className="font-[var(--font-display)] text-xl font-bold text-[var(--foreground)]">Account</h2>
          </div>

          {/* Email */}
          <div className="flex items-center justify-between border-b-2 border-[var(--border)] py-3">
            <span className="text-sm font-bold text-[var(--foreground-muted)]">Email</span>
            <span className="text-sm font-medium text-[var(--foreground)]">{user?.email}</span>
          </div>

          {/* User ID */}
          <div className="flex items-center justify-between border-b-2 border-[var(--border)] py-3">
            <span className="text-sm font-bold text-[var(--foreground-muted)]">User ID</span>
            <span className="font-mono text-xs text-[var(--foreground)]">{user?.id}</span>
          </div>

          {/* Push notifications */}
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--foreground-muted)]" strokeWidth={2.5} />
              <span className="text-sm font-bold text-[var(--foreground-muted)]">Push Notifications</span>
            </div>
            <PushNotificationToggle />
          </div>
        </motion.div>

        {/* Actions */}
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => router.push('/')}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-white shadow-[var(--shadow-pop)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)]"
          >
            Create New Quiz
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
          </button>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-transparent px-5 py-2.5 text-sm font-bold text-[var(--foreground)] transition-all duration-300 ease-[var(--ease-bounce)] hover:bg-[var(--secondary)] hover:text-white"
          >
            <LogOut className="h-4 w-4" strokeWidth={2.5} />
            Logout
          </button>
        </div>
      </main>
    </div>
  );
}
