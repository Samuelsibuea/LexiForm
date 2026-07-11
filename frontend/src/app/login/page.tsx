'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowRight, LogIn } from 'lucide-react';
import { login, ApiException } from '../../lib/api';
import { useQuizStore } from '../../store/quizStore';
import { useToast } from '../../components/Toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { setAuth } = useQuizStore();
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    setError(null);
    try {
      const res = await login({ email, password });
      setAuth(res.token, res.user);
      showToast('Welcome back!', 'success');
      router.push('/profile');
    } catch (err) {
      if (err instanceof ApiException) {
        setError(err.message);
      } else {
        setError('Login failed. Please try again.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-65px)] overflow-hidden">
      {/* Background decorations */}
      <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-[var(--secondary)] opacity-10" />
      <div className="pointer-events-none absolute -right-16 top-40 h-32 w-32 rounded-full bg-[var(--tertiary)] opacity-15 animate-float-slow" />
      <div className="dot-pattern pointer-events-none absolute inset-0 opacity-20" />

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-65px)] max-w-md items-center px-4 py-16">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
          className="w-full"
        >
          {/* Card */}
          <div className="relative rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 shadow-[var(--shadow-card-violet)]">
            {/* Icon */}
            <div className="absolute -top-6 left-8 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)] shadow-[var(--shadow-pop)]">
              <LogIn className="h-6 w-6 text-white" strokeWidth={2.5} />
            </div>

            <h1 className="mt-4 font-[var(--font-display)] text-3xl font-extrabold text-[var(--foreground)]">
              Welcome back!
            </h1>
            <p className="mt-1 text-sm text-[var(--foreground-muted)]">
              Login to track your quiz stats and unlock features.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Email */}
              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--foreground-muted)]">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--foreground-muted)]" strokeWidth={2.5} />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                    className="w-full rounded-lg border-2 border-[var(--border-input)] bg-[var(--bg-input)] py-3 pl-10 pr-4 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] placeholder:opacity-60 transition-all duration-300 ease-[var(--ease-bounce)] focus:border-[var(--accent)] focus:outline-none focus:shadow-[var(--shadow-focus)]"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--foreground-muted)]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--foreground-muted)]" strokeWidth={2.5} />
                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="•"
                    required
                    className="w-full rounded-lg border-2 border-[var(--border-input)] bg-[var(--bg-input)] py-3 pl-10 pr-4 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] placeholder:opacity-60 transition-all duration-300 ease-[var(--ease-bounce)] focus:border-[var(--accent)] focus:outline-none focus:shadow-[var(--shadow-focus)]"
                  />
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="rounded-lg border-2 border-[var(--error)] bg-[var(--error-soft)] p-3 text-sm font-medium text-[var(--error)]" role="alert">
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className={`
                  flex w-full items-center justify-center gap-2 rounded-full border-2 border-[var(--border-strong)] px-6 py-3 text-sm font-bold
                  transition-all duration-300 ease-[var(--ease-bounce)]
                  ${loading
                    ? 'bg-[var(--bg-muted)] text-[var(--foreground-muted)] cursor-not-allowed'
                    : 'bg-[var(--accent)] text-white shadow-[var(--shadow-pop)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[var(--shadow-pop-active)]'
                  }
                `}
              >
                {loading ? 'Logging in…' : (
                  <>
                    Login
                    <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-0.5 flex-1 bg-[var(--border)]" />
              <span className="text-xs font-bold text-[var(--foreground-muted)]">OR</span>
              <div className="h-0.5 flex-1 bg-[var(--border)]" />
            </div>

            {/* Register link */}
            <p className="text-center text-sm text-[var(--foreground-muted)]">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="font-bold text-[var(--accent)] hover:underline">
                Sign up free
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
