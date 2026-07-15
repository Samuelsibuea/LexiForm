'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  LogOut,
  ArrowRight,
  RotateCcw,
  Trophy,
  Flame,
  BarChart3,
  BookOpen,
  Medal,
  History,
  Layers,
} from 'lucide-react';
import { useQuizStore } from '../../store/quizStore';
import {
  getQuizStats,
  getQuizHistory,
  getAchievements,
  ApiException,
} from '../../lib/api';
import { useToast } from '../../components/Toast';
import { PushNotificationToggle } from '../../components/PushNotificationToggle';
import type { QuizStats, QuizAttempt, Achievement } from '../../lib/types';

// ── helpers ──────────────────────────────────────────────────────────────────

function achievementEmoji(type: string): string {
  switch (type) {
    case 'first_quiz':    return '🎯';
    case 'streak_3':      return '🔥';
    case 'perfect_score': return '⭐';
    case 'speed_demon':   return '⚡';
    default:              return '🏆';
  }
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function scoreColor(score: number): string {
  if (score >= 80) return 'text-[var(--quaternary)]';
  if (score >= 50) return 'text-[var(--tertiary)]';
  return 'text-[var(--secondary)]';
}

// ── skeleton primitives ───────────────────────────────────────────────────────

function SkeletonBox({ className }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[var(--border)] opacity-40 ${className ?? ''}`}
    />
  );
}

// ── stat card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  bg: string;
  shadow: string;
}

function StatCard({ label, value, icon, bg, shadow }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col gap-2 rounded-2xl border-2 border-[var(--border-strong)] p-5 ${bg} ${shadow}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-widest text-white/70">
          {label}
        </span>
        <span className="text-white/80">{icon}</span>
      </div>
      <p className="text-3xl font-black text-white">{value}</p>
    </motion.div>
  );
}

function StatCardSkeleton() {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border-2 border-[var(--border)] p-5">
      <SkeletonBox className="h-4 w-24" />
      <SkeletonBox className="h-8 w-16" />
    </div>
  );
}

// ── main ──────────────────────────────────────────────────────────────────────

export default function ProfilePage() {
  const { user, isAuthenticated, authLoading, logout } = useQuizStore();
  const { showToast } = useToast();
  const router = useRouter();

  // per-section data + loading + error state
  const [stats, setStats]             = useState<QuizStats | null>(null);
  const [statsLoading, setStatsLoading]       = useState(true);
  const [statsError, setStatsError]           = useState(false);

  const [history, setHistory]         = useState<QuizAttempt[]>([]);
  const [historyLoading, setHistoryLoading]   = useState(true);
  const [historyError, setHistoryError]       = useState(false);

  const [achievements, setAchievements]       = useState<Achievement[]>([]);
  const [achLoading, setAchLoading]           = useState(true);
  const [achError, setAchError]               = useState(false);

  // ── fetchers ────────────────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(false);
    try {
      const data = await getQuizStats();
      setStats(data);
    } catch (err) {
      if (err instanceof ApiException && err.status === 401) {
        logout();
        router.push('/login');
        return;
      }
      setStatsError(true);
    } finally {
      setStatsLoading(false);
    }
  }, [logout, router]);

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(false);
    try {
      const data = await getQuizHistory(10);
      setHistory(data.attempts);
    } catch (err) {
      if (err instanceof ApiException && err.status === 401) {
        logout();
        router.push('/login');
        return;
      }
      setHistoryError(true);
    } finally {
      setHistoryLoading(false);
    }
  }, [logout, router]);

  const fetchAchievements = useCallback(async () => {
    setAchLoading(true);
    setAchError(false);
    try {
      const data = await getAchievements();
      setAchievements(data.achievements);
    } catch (err) {
      if (err instanceof ApiException && err.status === 401) {
        logout();
        router.push('/login');
        return;
      }
      setAchError(true);
    } finally {
      setAchLoading(false);
    }
  }, [logout, router]);

  // ── auth guard + initial load ────────────────────────────────────────────────

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchStats();
    fetchHistory();
    fetchAchievements();
  }, [authLoading, isAuthenticated, router, fetchStats, fetchHistory, fetchAchievements]);

  const handleLogout = () => {
    logout();
    showToast('Logged out successfully', 'success');
    router.push('/');
  };

  // show nothing while auth resolves (avoids flash)
  if (authLoading || !isAuthenticated) return null;

  // ── derived display values ───────────────────────────────────────────────────

  const avgScoreDisplay = stats ? `${Math.round(stats.avgScore)}%` : '—';
  const streakDisplay   = stats ? `${stats.streak}🔥` : '—';
  const attemptsDisplay = stats ? String(stats.totalAttempts) : '—';

  // ── render ───────────────────────────────────────────────────────────────────

  return (
    <div className="relative min-h-[calc(100vh-65px)] overflow-hidden">
      {/* Background blobs */}
      <div className="pointer-events-none absolute -right-20 -top-10 h-64 w-64 rounded-full bg-[var(--tertiary)] opacity-10" />
      <div className="pointer-events-none absolute -left-16 bottom-20 h-32 w-32 rounded-full bg-[var(--accent)] opacity-10 animate-float-slow" />
      <div className="dot-pattern pointer-events-none absolute inset-0 opacity-[0.03]" />

      <main className="relative mx-auto max-w-2xl px-4 py-10 space-y-10">

        {/* ── Profile header ── */}
        <motion.section
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-5"
        >
          {/* Avatar */}
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--accent)] shadow-[var(--shadow-card-violet)] text-2xl font-black text-white select-none">
            {user?.name?.[0]?.toUpperCase() ?? user?.email?.[0]?.toUpperCase() ?? '?'}
            <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-[var(--background)] bg-[var(--quaternary)]" />
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="truncate text-2xl font-black text-[var(--foreground)]">
              {user?.name ?? user?.email ?? 'Your Profile'}
            </h1>
            <p className="truncate text-sm text-[var(--muted-foreground)]">
              {user?.email ?? ''}
            </p>
          </div>

          {/* Push notifications */}
          <PushNotificationToggle />
        </motion.section>

        {/* ── Stat cards ── */}
        <section aria-label="Statistics">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-[var(--muted-foreground)]">
            Your Stats
          </h2>

          {statsError ? (
            <div className="flex items-center justify-between rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] p-5">
              <p className="text-sm text-[var(--muted-foreground)]">Failed to load stats.</p>
              <button
                onClick={fetchStats}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--border-strong)] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] hover:bg-[var(--accent)] hover:text-white transition-colors"
              >
                <RotateCcw className="h-3 w-3" /> Retry
              </button>
            </div>
          ) : statsLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label="Total Attempts"
                value={attemptsDisplay}
                icon={<BarChart3 className="h-5 w-5" strokeWidth={2.5} />}
                bg="bg-[var(--accent)]"
                shadow="shadow-[var(--shadow-card-violet)]"
              />
              <StatCard
                label="Avg Score"
                value={avgScoreDisplay}
                icon={<Trophy className="h-5 w-5" strokeWidth={2.5} />}
                bg="bg-[var(--secondary)]"
                shadow="shadow-[var(--shadow-card-pink)]"
              />
              <StatCard
                label="Streak"
                value={streakDisplay}
                icon={<Flame className="h-5 w-5" strokeWidth={2.5} />}
                bg="bg-[var(--tertiary)]"
                shadow="shadow-[var(--shadow-card-amber)]"
              />
            </div>
          )}
        </section>

        {/* ── Quiz history ── */}
        <section aria-label="Quiz history">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-[var(--muted-foreground)] flex items-center gap-1.5">
            <History className="h-3.5 w-3.5" /> Recent Attempts
          </h2>

          {historyError ? (
            <div className="flex items-center justify-between rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] p-5">
              <p className="text-sm text-[var(--muted-foreground)]">Failed to load history.</p>
              <button
                onClick={fetchHistory}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--border-strong)] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] hover:bg-[var(--accent)] hover:text-white transition-colors"
              >
                <RotateCcw className="h-3 w-3" /> Retry
              </button>
            </div>
          ) : historyLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl border-2 border-[var(--border)] bg-[var(--card)] p-4"
                >
                  <div className="space-y-1.5">
                    <SkeletonBox className="h-3.5 w-32" />
                    <SkeletonBox className="h-3 w-20" />
                  </div>
                  <SkeletonBox className="h-6 w-12" />
                </div>
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--card)] py-10 text-center">
              <BookOpen className="h-8 w-8 text-[var(--muted-foreground)]" strokeWidth={1.5} />
              <p className="text-sm font-semibold text-[var(--muted-foreground)]">No history yet</p>
              <p className="text-xs text-[var(--muted-foreground)]">Complete a quiz to see it here.</p>
            </div>
          ) : (
            <motion.ul
              initial="hidden"
              animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.05 } } }}
              className="space-y-2"
            >
              {history.map((attempt) => (
                <motion.li
                  key={attempt.attempt_id}
                  variants={{ hidden: { opacity: 0, x: -8 }, visible: { opacity: 1, x: 0 } }}
                  className="flex items-center justify-between rounded-xl border-2 border-[var(--border)] bg-[var(--card)] px-4 py-3 transition-shadow hover:shadow-[var(--shadow-card-violet)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--foreground)]">
                      {attempt.topic ?? 'Quiz'}
                      {attempt.difficulty && (
                        <span className="ml-1.5 text-xs font-normal capitalize text-[var(--muted-foreground)]">
                          · {attempt.difficulty}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      {attempt.total_questions} questions · {formatDate(attempt.created_at)}
                    </p>
                  </div>
                  <span className={`shrink-0 text-lg font-black tabular-nums ${scoreColor(attempt.score)}`}>
                    {Math.round(attempt.score)}%
                  </span>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </section>

        {/* ── Achievements ── */}
        <section aria-label="Achievements">
          <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-[var(--muted-foreground)] flex items-center gap-1.5">
            <Medal className="h-3.5 w-3.5" /> Achievements
          </h2>

          {achError ? (
            <div className="flex items-center justify-between rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] p-5">
              <p className="text-sm text-[var(--muted-foreground)]">Failed to load achievements.</p>
              <button
                onClick={fetchAchievements}
                className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--border-strong)] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] hover:bg-[var(--accent)] hover:text-white transition-colors"
              >
                <RotateCcw className="h-3 w-3" /> Retry
              </button>
            </div>
          ) : achLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-2 rounded-2xl border-2 border-[var(--border)] bg-[var(--card)] p-4">
                  <SkeletonBox className="h-10 w-10 rounded-full" />
                  <SkeletonBox className="h-3 w-16" />
                  <SkeletonBox className="h-2.5 w-20" />
                </div>
              ))}
            </div>
          ) : achievements.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--card)] py-10 text-center">
              <Trophy className="h-8 w-8 text-[var(--muted-foreground)]" strokeWidth={1.5} />
              <p className="text-sm font-semibold text-[var(--muted-foreground)]">No achievements yet</p>
              <p className="text-xs text-[var(--muted-foreground)]">Keep quizzing to earn badges.</p>
            </div>
          ) : (
            <motion.div
              initial="hidden"
              animate="visible"
              variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
              className="grid grid-cols-2 gap-3 sm:grid-cols-4"
            >
              {achievements.map((ach) => (
                <motion.div
                  key={ach.id}
                  variants={{ hidden: { opacity: 0, scale: 0.85 }, visible: { opacity: 1, scale: 1 } }}
                  className="flex flex-col items-center gap-2 rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--card)] p-4 text-center shadow-[var(--shadow-card-violet)] transition-transform hover:-translate-y-0.5"
                >
                  <span className="text-3xl" role="img" aria-label={ach.type}>
                    {achievementEmoji(ach.type)}
                  </span>
                  <p className="text-xs font-bold text-[var(--foreground)] leading-tight">{ach.title}</p>
                  <p className="text-[10px] text-[var(--muted-foreground)] leading-snug">{ach.description}</p>
                  <p className="text-[10px] text-[var(--muted-foreground)]">{formatDate(ach.earned_at)}</p>
                </motion.div>
              ))}
            </motion.div>
          )}
        </section>

        {/* ── Navigation + actions ── */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="flex flex-wrap gap-3"
        >
          {/* Create quiz */}
          <button
            onClick={() => router.push('/')}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-white shadow-[var(--shadow-pop)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)]"
          >
            Create New Quiz
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
          </button>

          {/* Flashcards */}
          <button
            onClick={() => router.push('/flashcards')}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--quaternary)] px-5 py-2.5 text-sm font-bold text-white shadow-[var(--shadow-card-mint)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)]"
          >
            <Layers className="h-4 w-4" strokeWidth={2.5} />
            Flashcards
          </button>

          {/* Leaderboard */}
          <button
            onClick={() => router.push('/leaderboard')}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--tertiary)] px-5 py-2.5 text-sm font-bold text-white shadow-[var(--shadow-card-amber)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)]"
          >
            <Trophy className="h-4 w-4" strokeWidth={2.5} />
            Leaderboard
          </button>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-transparent px-5 py-2.5 text-sm font-bold text-[var(--foreground)] transition-all duration-300 ease-[var(--ease-bounce)] hover:bg-[var(--secondary)] hover:text-white"
          >
            <LogOut className="h-4 w-4" strokeWidth={2.5} />
            Logout
          </button>
        </motion.section>

      </main>
    </div>
  );
}
