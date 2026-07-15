'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Brain, RotateCcw, Check, X, ChevronRight, Zap, BookOpen } from 'lucide-react';
import { getFlashcards, reviewFlashcard } from '@/lib/api';
import type { Flashcard } from '@/lib/types';
import { useQuizStore } from '@/store/quizStore';

const RATING_BUTTONS = [
  { quality: 0, label: 'Again', icon: X,        bg: 'bg-[var(--error-soft)]',       border: 'border-[var(--error)]',       text: 'text-[var(--error)]'       },
  { quality: 1, label: 'Hard',  icon: RotateCcw, bg: 'bg-[var(--tertiary-soft)]',   border: 'border-[var(--tertiary)]',   text: 'text-[var(--tertiary)]'   },
  { quality: 2, label: 'Good',  icon: Check,     bg: 'bg-[var(--accent-soft)]',      border: 'border-[var(--accent)]',      text: 'text-[var(--accent)]'      },
  { quality: 3, label: 'Easy',  icon: Zap,       bg: 'bg-[var(--quaternary-soft)]',  border: 'border-[var(--quaternary)]',  text: 'text-[var(--quaternary)]'  },
];

function FlashCard({ card, isFlipped, onFlip }: { card: Flashcard; isFlipped: boolean; onFlip: () => void }) {
  return (
    <div className="relative w-full max-w-2xl mx-auto" style={{ perspective: '1200px' }}>
      <motion.div
        className="relative w-full"
        style={{ transformStyle: 'preserve-3d', minHeight: '288px' }}
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 22 }}
        onClick={!isFlipped ? onFlip : undefined}
      >
        {/* Front */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center p-8 rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-strong)] cursor-pointer select-none"
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', boxShadow: '4px 4px 0 var(--border-strong)', minHeight: '288px' }}
        >
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent)] mb-4 px-3 py-1 rounded-full bg-[var(--accent-soft)] border border-[var(--accent)]">
            Question
          </span>
          <p className="text-xl font-semibold text-[var(--foreground)] text-center leading-relaxed">
            {card.front}
          </p>
          <p className="mt-6 text-sm text-[var(--foreground-muted)] flex items-center gap-1">
            <ChevronRight size={14} /> tap to reveal
          </p>
        </div>
        {/* Back */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center p-8 rounded-2xl bg-[var(--accent-soft)] border-2 border-[var(--accent)] select-none"
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(180deg)', boxShadow: '4px 4px 0 var(--accent)', minHeight: '288px' }}
        >
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--accent)] mb-4 px-3 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--accent)]">
            Answer
          </span>
          <p className="text-xl font-semibold text-[var(--foreground)] text-center leading-relaxed">
            {card.back}
          </p>
        </div>
      </motion.div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      <div className="flex justify-between mb-2">
        <div className="h-4 w-24 bg-[var(--bg-muted)] rounded animate-pulse" />
        <div className="h-4 w-16 bg-[var(--bg-muted)] rounded animate-pulse" />
      </div>
      <div className="h-3 w-full bg-[var(--bg-muted)] rounded-full border-2 border-[var(--border)]" />
      <div className="w-full h-72 rounded-2xl border-2 border-[var(--border)] bg-[var(--bg-muted)] animate-pulse" style={{ boxShadow: '4px 4px 0 var(--border)' }} />
      <div className="flex justify-center">
        <div className="h-12 w-40 rounded-xl border-2 border-[var(--border)] bg-[var(--bg-muted)] animate-pulse" />
      </div>
    </div>
  );
}

export default function FlashcardsPage() {
  const router = useRouter();
  const { user } = useQuizStore();
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { if (!user) router.replace('/login'); }, [user, router]);

  const fetchCards = useCallback(async () => {
    setLoading(true); setError(null); setIdx(0); setFlipped(false);
    setDone(false); setReviewed(0); setCorrect(0);
    try {
      const res = await getFlashcards(true);
      setCards(res.flashcards ?? []);
    } catch (e: unknown) {
      const err = e as { status?: number; message?: string };
      if (err?.status === 401) router.replace('/login');
      else setError(err?.message ?? 'Failed to load flashcards.');
    } finally { setLoading(false); }
  }, [router]);

  useEffect(() => { if (user) fetchCards(); }, [user, fetchCards]);

  const handleRate = async (quality: number) => {
    const card = cards[idx];
    if (!card || submitting) return;
    setSubmitting(true);
    try {
      await reviewFlashcard({ cardId: card.id, quality: quality as 0 | 1 | 2 | 3 });
      setReviewed(r => r + 1);
      if (quality >= 2) setCorrect(c => c + 1);
      const next = idx + 1;
      if (next >= cards.length) { setDone(true); }
      else { setFlipped(false); setTimeout(() => setIdx(next), 180); }
    } catch { setError('Failed to submit rating.'); }
    finally { setSubmitting(false); }
  };

  if (!user) return null;

  const total = cards.length;
  const progress = total > 0 ? (reviewed / total) * 100 : 0;
  const accuracy = reviewed > 0 ? Math.round((correct / reviewed) * 100) : 0;

  if (loading) return (
    <main className="min-h-screen px-4 py-10 bg-[var(--bg)]">
      <div className="max-w-2xl mx-oa-claude-sonnet-4.6">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] border-2 border-[var(--accent)] flex items-center justify-center" style={{ boxShadow: '4px 4px 0 var(--accent)' }}>
            <Brain size={20} className="text-[var(--accent)]" />
          </div>
          <div className="h-6 w-32 bg-[var(--bg-muted)] rounded animate-pulse" />
        </div>
        <SkeletonCard />
      </div>
    </main>
  );

  if (error) return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-[var(--bg)]">
      <div className="max-w-sm w-full text-center">
        <div className="rounded-2xl bg-[var(--error-soft)] border-2 border-[var(--error)] p-8 mb-6" style={{ boxShadow: '4px 4px 0 var(--error)' }}>
          <X size={32} className="text-[var(--error)] mx-auto mb-3" />
          <p className="font-semibold text-[var(--error)]">{error}</p>
        </div>
        <button onClick={fetchCards} className="flex items-center justify-center gap-2 w-full px-6 py-3 rounded-xl bg-[var(--accent)] text-white font-bold border-2 border-[var(--accent)]" style={{ boxShadow: '4px 4px 0 #6D28D9' }}>
          <RotateCcw size={17} /> Try Again
        </button>
      </div>
    </main>
  );

  if (total === 0) return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-[var(--bg)]">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-6 text-center max-w-md mx-auto py-16">
        <div className="w-20 h-20 rounded-2xl bg-[var(--accent-soft)] border-2 border-[var(--accent)] flex items-center justify-center" style={{ boxShadow: '4px 4px 0 var(--accent)' }}>
          <Brain size={40} className="text-[var(--accent)]" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-[var(--foreground)] mb-2">All caught up! 🎉</h2>
          <p className="text-[var(--foreground-muted)]">No flashcards due right now.</p>
        </div>
        <button onClick={() => router.push('/')} className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] text-white font-bold border-2 border-[var(--accent)]" style={{ boxShadow: '4px 4px 0 #6D28D9' }}>
          <BookOpen size={18} /> Back to Home
        </button>
      </motion.div>
    </main>
  );

  if (done) return (
    <main className="min-h-screen flex items-center justify-center px-4 bg-[var(--bg)]">
      <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-8 text-center max-w-md mx-auto py-12">
        <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="w-24 h-24 rounded-2xl bg-[var(--quaternary-soft)] border-2 border-[var(--quaternary)] flex items-center justify-center" style={{ boxShadow: '4px 4px 0 var(--quaternary)' }}>
          <span className="text-4xl">🏆</span>
        </motion.div>
        <div>
          <h2 className="text-3xl font-bold text-[var(--foreground)] mb-1">Session Complete!</h2>
          <p className="text-[var(--foreground-muted)]">Great work on today&apos;s review session.</p>
        </div>
        <div className="grid grid-cols-2 gap-4 w-full">
          {[
            { val: reviewed, label: 'Cards Reviewed', color: 'text-[var(--accent)]' },
            { val: `${accuracy}%`, label: 'Accuracy', color: accuracy >= 70 ? 'text-[var(--quaternary)]' : accuracy >= 40 ? 'text-[var(--tertiary)]' : 'text-[var(--error)]' },
          ].map(s => (
            <div key={s.label} className="rounded-2xl bg-[var(--bg-surface)] border-2 border-[var(--border-strong)] p-5" style={{ boxShadow: '4px 4px 0 var(--border-strong)' }}>
              <p className={`text-3xl font-bold ${s.color}`}>{s.val}</p>
              <p className="text-sm text-[var(--foreground-muted)] mt-1">{s.label}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full">
          <button onClick={fetchCards} className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--bg-surface)] text-[var(--foreground)] font-bold border-2 border-[var(--border-strong)]" style={{ boxShadow: '4px 4px 0 var(--border-strong)' }}>
            <RotateCcw size={17} /> Review Again
          </button>
          <button onClick={() => router.push('/')} className="flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--accent)] text-white font-bold border-2 border-[var(--accent)]" style={{ boxShadow: '4px 4px 0 #6D28D9' }}>
            <BookOpen size={17} /> Back to Home
          </button>
        </div>
      </motion.div>
    </main>
  );

  const currentCard = cards[idx];

  return (
    <main className="min-h-screen px-4 py-10 bg-[var(--bg)]">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] border-2 border-[var(--accent)] flex items-center justify-center" style={{ boxShadow: '4px 4px 0 var(--accent)' }}>
              <Brain size={20} className="text-[var(--accent)]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[var(--foreground)] leading-none">Flashcards</h1>
              <p className="text-xs text-[var(--foreground-muted)] mt-0.5">{total} card{total !== 1 ? 's' : ''} due today</p>
            </div>
          </div>
          <button onClick={() => router.push('/')} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--bg-surface)] border-2 border-[var(--border-strong)] text-sm font-semibold text-[var(--foreground)]" style={{ boxShadow: '4px 4px 0 var(--border-strong)' }}>
            <BookOpen size={15} /> Home
          </button>
        </motion.div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-semibold text-[var(--foreground-muted)]">{reviewed} / {total} reviewed</span>
            <span className="text-sm font-bold text-[var(--accent)]">{Math.round(progress)}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-[var(--bg-surface)] border-2 border-[var(--border)] overflow-hidden">
            <motion.div className="h-full rounded-full bg-[var(--accent)]" initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ type: 'spring', stiffness: 180, damping: 20 }} />
          </div>
        </div>

        {/* Card */}
        <AnimatePresence mode="wait">
          <motion.div key={currentCard.id} initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20, scale: 0.97 }} transition={{ type: 'spring', stiffness: 280, damping: 24 }}>
            <FlashCard card={currentCard} isFlipped={flipped} onFlip={() => setFlipped(true)} />
          </motion.div>
        </AnimatePresence>

        {/* Flip / Rate buttons */}
        <AnimatePresence>
          {!flipped ? (
            <motion.div key="flip" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-8 flex justify-center">
              <motion.button whileHover={{ scale: 1.06, y: -2 }} whileTap={{ scale: 0.95 }} onClick={() => setFlipped(true)} className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-[var(--accent)] text-white font-bold border-2 border-[var(--accent)]" style={{ boxShadow: '4px 4px 0 #6D28D9' }}>
                <RotateCcw size={18} /> Reveal Answer
              </motion.button>
            </motion.div>
          ) : (
            <motion.div key="rate" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-8">
              <p className="text-center text-sm font-semibold text-[var(--foreground-muted)] mb-4">How well did you know this?</p>
              <div className="grid grid-cols-4 gap-3">
                {RATING_BUTTONS.map((btn, i) => {
                  const Icon = btn.icon;
                  return (
                    <motion.button
                      key={btn.quality}
                      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
                      whileHover={{ scale: 1.06, y: -2 }} whileTap={{ scale: 0.94 }}
                      onClick={() => handleRate(btn.quality)}
                      disabled={submitting}
                      className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl font-bold border-2 transition-opacity ${btn.bg} ${btn.border} ${btn.text} disabled:opacity-50`}
                      style={{ boxShadow: '4px 4px 0 rgba(0,0,0,0.15)' }}
                    >
                      <Icon size={16} />
                      <span className="text-sm leading-none">{btn.label}</span>
                      <span className="text-xs opacity-60">{btn.quality}</span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
