'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Mail, Lock, User, ArrowRight, UserPlus } from 'lucide-react';
import { register, ApiException } from '../../lib/api';
import { useQuizStore } from '../../store/quizStore';
import { useToast } from '../../components/Toast';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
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
      const res = await register({ email, password, name: name || undefined });
      setAuth(res.token, res.user);
      showToast('Account created! Welcome to LexiForm.', 'success');
      router.push('/profile');
    } catch (err) {
      if (err instanceof ApiException) {
        setError(err.message);
      } else {
        setError('Registration failed. Please try again.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-65px)] overflow-hidden">
      {/* Background */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-[var(--quaternary)] opacity-10" />
      <div className="pointer-events-none absolute -left-16 top-60 h-28 w-28 rounded-full bg-[var(--secondary)] opacity-15 animate-float-medium" />
      <div className="dot-pattern pointer-events-none absolute inset-0 opacity-20" />

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-65px)] max-w-md items-center px-4 py-16">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
          className="w-full"
        >
          <div className="relative rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 shadow-[var(--shadow-card-mint)]">
            {/* Icon */}
            <div className="absolute -top-6 left-8 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--border-strong)] bg-[var(--quaternary)] shadow-[var(--shadow-pop)]">
              <UserPlus className="h-6 w-6 text-white" strokeWidth={2.5} />
            </div>

            <h1 className="mt-4 font-[var(--font-display)] text-3xl font-extrabold text-[var(--foreground)]">
              Join LexiForm!
            </h1>
            <p className="mt-1 text-sm text-[var(--foreground-muted)]">
              Create a free account to save quizzes and track progress.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Name */}
              <div>
                <label htmlFor="name" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--foreground-muted)]">
                  Name <span className="text-[var(--foreground-muted)] opacity-60">(optional)</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--foreground-muted)]" strokeWidth={2.5} />
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-lg border-2 border-[var(--border-input)] bg-[var(--bg-input)] py-3 pl-10 pr-4 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] placeholder:opacity-60 transition-all duration-300 ease-[var(--ease-bounce)] focus:border-[var(--accent)] focus:outline-none focus:shadow-[var(--shadow-focus)]"
                  />
                </div>
              </div>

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
                    minLength={6}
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
                    : 'bg-[var(--quaternary)] text-[var(--border-strong)] shadow-[var(--shadow-pop)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[var(--shadow-pop-active)]'
                  }
                `}
              >
                {loading ? 'Creating account…' : (
                  <>
                    Create Account
                    <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                  </>
                )}
              </button>
            </form>

            <div className="my-6 flex items-center gap-3">
              <div className="h-0.5 flex-1 bg-[var(--border)]" />
              <span className="text-xs font-bold text-[var(--foreground-muted)]">OR</span>
              <div className="h-0.5 flex-1 bg-[var(--border)]" />
            </div>

            <p className="text-center text-sm text-[var(--foreground-muted)]">
              Already have an account?{' '}
              <Link href="/login" className="font-bold text-[var(--accent)] hover:underline">
                Login
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
