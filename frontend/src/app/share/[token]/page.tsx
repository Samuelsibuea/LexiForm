'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  Trophy,
  Share2,
  ArrowRight,
  Clock,
  Users,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { getSharedQuiz } from '@/lib/api';
import { SharedQuizResponse } from '@/lib/types';

export default function SharePage() {
  const params = useParams();
  const router = useRouter();
  const token = params?.token as string;

  const [quiz, setQuiz] = useState<SharedQuizResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError('Invalid share link.');
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const data = await getSharedQuiz(token);
        if (!cancelled) {
          setQuiz(data);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const msg =
            err instanceof Error ? err.message : 'This link is invalid or has expired.';
          setError(msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const shortId = quiz?.quizId ? quiz.quizId.slice(0, 8).toUpperCase() : '';

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return iso;
    }
  };

  const isExpired = quiz?.expiresAt ? new Date(quiz.expiresAt) < new Date() : false;
  const viewsExhausted =
    quiz?.maxViews !== null && quiz?.maxViews !== undefined
      ? quiz.viewCount >= quiz.maxViews
      : false;
  const canStart = !isExpired && !viewsExhausted;

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{ backgroundColor: '#FFFDF5' }}
      >
        <div className="w-full max-w-md space-y-4">
          {/* Skeleton card */}
          <div
            className="rounded-2xl p-8 space-y-5"
            style={{
              backgroundColor: '#fff',
              border: '2px solid #1a1a1a',
              boxShadow: '4px 4px 0 #1a1a1a',
            }}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl animate-pulse"
                style={{ backgroundColor: '#e9d5ff' }}
              />
              <div className="flex-1 space-y-2">
                <div
                  className="h-5 w-40 rounded animate-pulse"
                  style={{ backgroundColor: '#e9d5ff' }}
                />
                <div
                  className="h-3 w-24 rounded animate-pulse"
                  style={{ backgroundColor: '#f3e8ff' }}
                />
              </div>
            </div>
            <div className="space-y-3">
              <div
                className="h-4 w-full rounded animate-pulse"
                style={{ backgroundColor: '#f3e8ff' }}
              />
              <div
                className="h-4 w-3/4 rounded animate-pulse"
                style={{ backgroundColor: '#f3e8ff' }}
              />
            </div>
            <div
              className="h-12 w-full rounded-xl animate-pulse"
              style={{ backgroundColor: '#e9d5ff' }}
            />
          </div>
        </div>
      </div>
    );
  }

  // ── Error state ───────────────────────────────────────────────────────────
  if (error || !quiz) {
    return (
      <div
        className="min-h-screen flex items-center justify-center p-6"
        style={{ backgroundColor: '#FFFDF5' }}
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          <div
            className="rounded-2xl p-8 text-center space-y-5"
            style={{
              backgroundColor: '#fff',
              border: '2px solid #1a1a1a',
              boxShadow: '4px 4px 0 #1a1a1a',
            }}
          >
            {/* Icon */}
            <div className="flex justify-center">
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center"
                style={{
                  backgroundColor: '#fef2f2',
                  border: '2px solid #1a1a1a',
                  boxShadow: '4px 4px 0 #1a1a1a',
                }}
              >
                <AlertCircle size={28} color="#ef4444" />
              </div>
            </div>

            <div className="space-y-2">
              <h1
                className="text-2xl font-black tracking-tight"
                style={{ color: '#1a1a1a' }}
              >
                Link Not Found
              </h1>
              <p className="text-sm" style={{ color: '#6b7280' }}>
                {error ?? 'This share link is invalid or has expired.'}
              </p>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-transform active:translate-y-0.5"
              style={{
                backgroundColor: '#8B5CF6',
                color: '#fff',
                border: '2px solid #1a1a1a',
                boxShadow: '4px 4px 0 #1a1a1a',
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={16} />
              Back to Home
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  // ── Quiz preview card ─────────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ backgroundColor: '#FFFDF5' }}
    >
      {/* Decorative background shapes */}
      <div aria-hidden="true" className="fixed inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-20 -right-20 w-72 h-72 rounded-full opacity-20"
          style={{ backgroundColor: '#8B5CF6' }}
        />
        <div
          className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full opacity-10"
          style={{ backgroundColor: '#8B5CF6' }}
        />
        <div
          className="absolute top-1/3 left-1/4 w-8 h-8 rotate-45 opacity-30"
          style={{ backgroundColor: '#fbbf24', border: '2px solid #1a1a1a' }}
        />
        <div
          className="absolute bottom-1/3 right-1/4 w-6 h-6 rounded-full opacity-30"
          style={{ backgroundColor: '#34d399', border: '2px solid #1a1a1a' }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative w-full max-w-md"
      >
        {/* Sticker badge */}
        <motion.div
          initial={{ rotate: -6, scale: 0.8 }}
          animate={{ rotate: -3, scale: 1 }}
          transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 18 }}
          className="absolute -top-5 -right-3 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black"
          style={{
            backgroundColor: '#fbbf24',
            border: '2px solid #1a1a1a',
            boxShadow: '3px 3px 0 #1a1a1a',
            color: '#1a1a1a',
          }}
        >
          <Share2 size={11} />
          SHARED
        </motion.div>

        {/* Main card */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            border: '2px solid #1a1a1a',
            boxShadow: '4px 4px 0 #1a1a1a',
            backgroundColor: '#fff',
          }}
        >
          {/* Header strip */}
          <div
            className="px-8 py-5 flex items-center gap-3"
            style={{
              backgroundColor: '#8B5CF6',
              borderBottom: '2px solid #1a1a1a',
            }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{
                backgroundColor: '#fff',
                border: '2px solid #1a1a1a',
              }}
            >
              <Trophy size={20} color="#8B5CF6" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-widest text-white/70">
                You&apos;re invited to take
              </p>
              <h1 className="text-lg font-black text-white leading-tight truncate">
                Shared Quiz
              </h1>
            </div>
          </div>

          {/* Body */}
          <div className="px-8 py-6 space-y-5">
            {/* Quiz ID chip */}
            <div className="flex items-center gap-2">
              <span
                className="inline-block px-3 py-1 rounded-lg text-xs font-black tracking-widest"
                style={{
                  backgroundColor: '#f3e8ff',
                  border: '2px solid #8B5CF6',
                  color: '#8B5CF6',
                }}
              >
                #{shortId}
              </span>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-3">
              {/* Views */}
              <div
                className="flex items-center gap-2 px-4 py-3 rounded-xl"
                style={{
                  backgroundColor: '#FFFDF5',
                  border: '2px solid #1a1a1a',
                  boxShadow: '3px 3px 0 #1a1a1a',
                }}
              >
                <Users size={16} color="#8B5CF6" />
                <div className="min-w-0">
                  <p className="text-xs font-bold" style={{ color: '#6b7280' }}>
                    Views
                  </p>
                  <p className="text-sm font-black" style={{ color: '#1a1a1a' }}>
                    {quiz.viewCount}
                    {quiz.maxViews !== null ? ` / ${quiz.maxViews}` : ''}
                  </p>
                </div>
              </div>

              {/* Expires */}
              <div
                className="flex items-center gap-2 px-4 py-3 rounded-xl"
                style={{
                  backgroundColor: isExpired ? '#fef2f2' : '#FFFDF5',
                  border: `2px solid ${isExpired ? '#ef4444' : '#1a1a1a'}`,
                  boxShadow: `3px 3px 0 ${isExpired ? '#ef4444' : '#1a1a1a'}`,
                }}
              >
                <Clock size={16} color={isExpired ? '#ef4444' : '#8B5CF6'} />
                <div className="min-w-0">
                  <p className="text-xs font-bold" style={{ color: '#6b7280' }}>
                    {isExpired ? 'Expired' : 'Expires'}
                  </p>
                  <p
                    className="text-sm font-black truncate"
                    style={{ color: isExpired ? '#ef4444' : '#1a1a1a' }}
                  >
                    {formatDate(quiz.expiresAt)}
                  </p>
                </div>
              </div>
            </div>

            {/* Exhausted views warning */}
            {viewsExhausted && !isExpired && (
              <div
                className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold"
                style={{
                  backgroundColor: '#fef3c7',
                  border: '2px solid #f59e0b',
                  color: '#92400e',
                }}
              >
                <AlertCircle size={15} />
                Maximum views reached for this link.
              </div>
            )}

            {/* CTA button */}
            {canStart ? (
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ y: 1 }}
                onClick={() => router.push(`/quiz/${quiz.quizId}`)}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-black text-base transition-colors"
                style={{
                  backgroundColor: '#8B5CF6',
                  color: '#fff',
                  border: '2px solid #1a1a1a',
                  boxShadow: '4px 4px 0 #1a1a1a',
                  cursor: 'pointer',
                }}
              >
                Start Quiz
                <ArrowRight size={18} />
              </motion.button>
            ) : (
              <button
                disabled
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-black text-base"
                style={{
                  backgroundColor: '#e5e7eb',
                  color: '#9ca3af',
                  border: '2px solid #d1d5db',
                  boxShadow: '4px 4px 0 #d1d5db',
                  cursor: 'not-allowed',
                }}
              >
                {isExpired ? 'Link Expired' : 'Unavailable'}
                <AlertCircle size={18} />
              </button>
            )}

            {/* Back link */}
            <div className="text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-sm font-semibold"
                style={{ color: '#8B5CF6', textDecoration: 'none' }}
              >
                <ArrowLeft size={14} />
                Back to Home
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom sticker */}
        <motion.div
          initial={{ rotate: 4, scale: 0.8 }}
          animate={{ rotate: 2, scale: 1 }}
          transition={{ delay: 0.25, type: 'spring', stiffness: 260, damping: 18 }}
          className="absolute -bottom-4 -left-3 z-10 px-3 py-1.5 rounded-full text-xs font-black"
          style={{
            backgroundColor: '#34d399',
            border: '2px solid #1a1a1a',
            boxShadow: '3px 3px 0 #1a1a1a',
            color: '#1a1a1a',
          }}
        >
          LexiForm ✦
        </motion.div>
      </motion.div>
    </div>
  );
}
