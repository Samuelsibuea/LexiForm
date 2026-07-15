'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Home, Share2, Trophy, Zap, Brain, Target, Pencil } from 'lucide-react';
import { useToast } from './Toast';
import { recordQuizCompletion, getAdaptiveDifficulty } from '../lib/api';
import type { AdaptiveResponse } from '../lib/types';

export function ScoreScreen({
  correct,
  total,
  breakdown,
  quizId,
  onTryAgain,
  onNewQuiz,
}: {
  correct: number;
  total: number;
  breakdown: Record<string, number>;
  quizId: string;
  nextDifficulty?: 'easy' | 'medium' | 'hard';
  onTryAgain: () => void;
  onNewQuiz: () => void;
}) {
  const { showToast } = useToast();
  const [adaptive, setAdaptive] = useState<AdaptiveResponse | null>(null);
  const [recorded, setRecorded] = useState(false);

  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const passed = pct >= 80;

  useEffect(() => {
    const score = total > 0 ? correct / total : 0;
    recordQuizCompletion({ quizId, score })
      .then(() => setRecorded(true))
      .catch(() => {});

    getAdaptiveDifficulty({ score })
      .then(setAdaptive)
      .catch(() => {});
  }, [quizId, correct, total]);

  useEffect(() => {
    if (passed) {
      import('canvas-confetti').then(({ default: confetti }) => {
        confetti({
          particleCount: 120,
          spread: 75,
          origin: { y: 0.6 },
          colors: ['#8B5CF6', '#F472B6', '#FBBF24', '#34D399'],
        });
      });
    }
  }, [passed]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      showToast('Score link copied — share your result!', 'success');
    });
  };

  const BREAKDOWN = [
    { key: 'multiple-choice', label: 'Multiple Choice', icon: Brain, color: 'violet' as const },
    { key: 'true-false', label: 'True / False', icon: Zap, color: 'amber' as const },
    { key: 'matcher', label: 'Matching', icon: Target, color: 'pink' as const },
    { key: 'fill-blank', label: 'Fill-in-blank', icon: Pencil, color: 'mint' as const },
  ];

  const COLOR_MAP: Record<string, { bg: string; shadow: string }> = {
    violet: { bg: 'bg-[var(--accent)]', shadow: 'shadow-[var(--shadow-card-violet)]' },
    pink: { bg: 'bg-[var(--secondary)]', shadow: 'shadow-[var(--shadow-card-pink)]' },
    amber: { bg: 'bg-[var(--tertiary)]', shadow: 'shadow-[var(--shadow-card-amber)]' },
    mint: { bg: 'bg-[var(--quaternary)]', shadow: 'shadow-[var(--shadow-card-mint)]' },
  };

  const scoreColor = passed ? 'var(--quaternary)' : 'var(--accent)';
  const scoreShadow = passed ? 'var(--shadow-card-mint)' : 'var(--shadow-card-violet)';

  return (
    <div className="relative mx-auto max-w-lg px-4 py-8">
      {/* Background confetti shapes */}
      <div className="pointer-events-none absolute -left-8 top-10 h-6 w-6 rounded-full bg-[var(--secondary)] opacity-30 animate-float-slow" />
      <div className="pointer-events-none absolute right-0 top-20 h-5 w-5 rotate-45 bg-[var(--tertiary)] opacity-30 animate-float-medium" />
      <div className="pointer-events-none absolute -left-4 bottom-20 h-4 w-4 rounded-full bg-[var(--quaternary)] opacity-30 animate-float-slow" />

      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
        className="relative"
      >
        {/* Score card */}
        <div
          className="relative rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 text-center"
          style={{ boxShadow: scoreShadow }}
        >
          {/* Floating trophy icon */}
          <div
            className="absolute -top-6 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full border-2 border-[var(--border-strong)] shadow-[var(--shadow-pop)]"
            style={{ background: passed ? 'var(--quaternary)' : 'var(--accent)' }}
          >
            <Trophy className="h-7 w-7 text-white" strokeWidth={2.5} />
          </div>

          {/* Score circle */}
          <div className="mt-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
              className="mx-auto flex h-24 w-24 items-center justify-center rounded-full border-2 border-[var(--border-strong)] font-[var(--font-display)] text-3xl font-extrabold"
              style={{
                background: passed ? 'var(--quaternary-soft)' : 'var(--accent-soft)',
                color: scoreColor,
              }}
            >
              {pct}%
            </motion.div>
          </div>

          <h2 className="mt-4 font-[var(--font-display)] text-2xl font-extrabold text-[var(--foreground)]">
            {passed ? 'Excellent work! 🎉' : 'Quiz Complete'}
          </h2>
          <p className="mt-1 text-sm text-[var(--foreground-muted)]">
            You scored{' '}
            <strong className="font-bold text-[var(--foreground)]">{correct}</strong>
            {' '}out of{' '}
            <strong className="font-bold text-[var(--foreground)]">{total}</strong>
          </p>

          {/* Breakdown grid */}
          <div className="mt-6 grid-cols-2 gap-3">
            {BREAKDOWN.map((item, i) => {
              const count = breakdown[item.key] || 0;
              const colors = COLOR_MAP[item.color];
              return (
                <motion.div
                  key={item.key}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.3 + i * 0.1, ease: [0.34, 1.56, 0.64, 1] }}
                  className={`rounded-xl border-2 border-[var(--border-strong)] ${colors.bg} p-3`}
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <item.icon className="h-4 w-4 text-white" strokeWidth={2.5} />
                    <span className="text-xs font-bold uppercase tracking-wide text-white">{count}</span>
                  </div>
                  <div className="mt-1 text-xs font-medium text-white opacity-90">{item.label}</div>
                </motion.div>
              );
            })}
          </div>

          {/* Adaptive recommendation */}
          {adaptive && (
            <div className="mt-4 rounded-lg border-2 border-[var(--accent)] bg-[var(--accent-soft)] p-3 text-left text-sm text-[var(--foreground)]">
              <strong className="font-bold text-[var(--accent)]">Next step:</strong>{' '}
              {adaptive.recommendation}
              <span className="ml-2 inline-block rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)] px-2 py-0.5 text-xs font-bold text-white">
                {adaptive.difficulty}
              </span>
            </div>
          )}

          {recorded && (
            <p className="mt-3 text-xs font-bold text-[var(--foreground-muted)]">
              ✓ Completion recorded
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="mt-6 flex-wrap justify-center gap-3">
          <button
            onClick={onTryAgain}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-transparent px-5 py-2.5 text-sm font-bold text-[var(--foreground)] transition-all duration-300 ease-[var(--ease-bounce)] hover:bg-[var(--tertiary)] hover:text-[var(--border-strong)]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2.5} />
            Try Again
          </button>
          <button
            onClick={onNewQuiz}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-transparent px-5 py-2.5 text-sm font-bold text-[var(--foreground)] transition-all duration-300 ease-[var(--ease-bounce)] hover:bg-[var(--quaternary)] hover:text-[var(--border-strong)]"
          >
            <Home className="h-4 w-4" strokeWidth={2.5} />
            New Quiz
          </button>
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-white shadow-[var(--shadow-pop)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)]"
          >
            <Share2 className="h-4 w-4" strokeWidth={2.5} />
            Share Result
          </button>
        </div>
      </motion.div>
    </div>
  );
}
