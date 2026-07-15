'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Trophy, Star, Users, TrendingUp, ArrowLeft } from 'lucide-react';
import { getLeaderboard } from '@/lib/api';
import type { LeaderboardEntry } from '@/lib/types';
import { useQuizStore } from '@/store/quizStore';

const PODIUM = ['🥇', '🥈', '🥉'];
const PODIUM_COLORS = [
  { bg: 'bg-[var(--tertiary-soft)]', border: 'border-[var(--tertiary)]', shadow: 'var(--shadow-card-amber)', text: 'text-[var(--foreground)]' },
  { bg: 'bg-[var(--bg-surface)]',    border: 'border-[var(--border-strong)]', shadow: 'var(--shadow-card)', text: 'text-[var(--foreground)]' },
  { bg: 'bg-[var(--secondary-soft)]',border: 'border-[var(--secondary)]',   shadow: 'var(--shadow-card-pink)', text: 'text-[var(--foreground)]' },
];

function SkeletonRow() {
  return (
    <div className="flex items-center gap-4 p-4 rounded-xl border-2 border-[var(--border)] bg-[var(--bg-surface)] animate-pulse">
      <div className="w-8 h-8 rounded-full bg-[var(--bg-muted)]" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-32 bg-[var(--bg-muted)] rounded" />
        <div className="h-3 w-20 bg-[var(--bg-muted)] rounded" />
      </div>
      <div className="h-6 w-16 bg-[var(--bg-muted)] rounded-full" />
    </div>
  );
}

export default function LeaderboardPage() {
  const { user } = useQuizStore();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getLeaderboard('', 50)
      .then(res => setEntries(res.leaderboard ?? []))
      .catch(e => setError((e as { message?: string }).message ?? 'Failed to load.'))
      .finally(() => setLoading(false));
  }, []);

  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <main className="min-h-screen px-4 py-10 bg-[var(--bg)]">
      {/* Decorative blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[var(--tertiary)] opacity-10 blur-3xl" />
        <div className="absolute bottom-0 -left-16 w-60 h-60 rounded-full bg-[var(--accent)] opacity-8 blur-3xl" />
      </div>

      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4 mb-10">
          <Link href="/" className="flex items-center justify-center w-10 h-10 rounded-xl bg-[var(--bg-surface)] border-2 border-[var(--border-strong)] text-[var(--foreground)]" style={{ boxShadow: '4px 4px 0 var(--border-strong)' }}>
            <ArrowLeft size={18} />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--tertiary-soft)] border-2 border-[var(--tertiary)] flex items-center justify-center" style={{ boxShadow: '4px 4px 0 var(--tertiary)' }}>
              <Trophy size={24} className="text-[var(--tertiary)]" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[var(--foreground)] leading-none">Leaderboard</h1>
              <p className="text-sm text-[var(--foreground-muted)] mt-0.5 flex items-center gap-1"><Users size={13} /> Top performers</p>
            </div>
          </div>
        </motion.div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-[var(--error-soft)] border-2 border-[var(--error)] p-8 text-center" style={{ boxShadow: '4px 4px 0 var(--error)' }}>
            <p className="font-semibold text-[var(--error)]">{error}</p>
          </div>
        ) : entries.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-6 py-16 text-center">
            <div className="w-20 h-20 rounded-2xl bg-[var(--tertiary-soft)] border-2 border-[var(--tertiary)] flex items-center justify-center" style={{ boxShadow: '4px 4px 0 var(--tertiary)' }}>
              <TrendingUp size={36} className="text-[var(--tertiary)]" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[var(--foreground)] mb-1">No scores yet</h2>
              <p className="text-[var(--foreground-muted)]">Be the first on the leaderboard!</p>
            </div>
            <Link href="/" className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] text-white font-bold border-2 border-[var(--accent)]" style={{ boxShadow: '4px 4px 0 #6D28D9' }}>
              Take a Quiz
            </Link>
          </motion.div>
        ) : (
          <>
            {/* Podium */}
            {podium.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-3 gap-3 mb-8">
                {podium.map((entry, i) => {
                  const c = PODIUM_COLORS[i];
                  const isMe = user && entry.user_id === user.id;
                  return (
                    <motion.div key={entry.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.12 + i * 0.08, type: 'spring' }}
                      className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 ${c.bg} ${c.border} ${isMe ? 'ring-2 ring-[var(--accent)]' : ''}`}
                      style={{ boxShadow: `var(${c.shadow.replace('var(', '').replace(')', '')})` }}>
                      <span className="text-3xl">{PODIUM[i]}</span>
                      <p className="font-bold text-[var(--foreground)] text-sm text-center truncate w-full">{entry.username ?? 'Anonymous'}</p>
                      <span className="text-xl font-extrabold text-[var(--foreground)]">{Math.round(entry.score * 100)}%</span>
                      <span className="text-xs text-[var(--foreground-muted)]">{entry.correct_count}/{entry.total_questions}</span>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}

            {/* Rest of list */}
            {rest.length > 0 && (
              <div className="space-y-2">
                {rest.map((entry, i) => {
                  const isMe = user && entry.user_id === user.id;
                  return (
                    <motion.div key={entry.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}
                      className={`flex items-center gap-4 px-4 py-3 rounded-xl border-2 bg-[var(--bg-surface)] ${isMe ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]' : 'border-[var(--border-strong)]'}`}
                      style={{ boxShadow: isMe ? '4px 4px 0 var(--accent)' : '4px 4px 0 var(--border-strong)' }}>
                      <span className="w-8 text-center font-bold text-[var(--foreground-muted)]">#{i + 4}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-[var(--foreground)] truncate">{entry.username ?? 'Anonymous'}{isMe && <span className="ml-1.5 text-xs text-[var(--accent)]">(you)</span>}</p>
                        <p className="text-xs text-[var(--foreground-muted)]">{entry.correct_count}/{entry.total_questions} correct</p>
                      </div>
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-soft)] border border-[var(--accent)]">
                        <Star size={13} className="text-[var(--accent)]" />
                        <span className="font-bold text-sm text-[var(--accent)]">{Math.round(entry.score * 100)}%</span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
