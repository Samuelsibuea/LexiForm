'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Moon, Sun, Sparkles, User, LogOut, Link2, Trophy, Brain } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { useQuizStore } from '../store/quizStore';
import { useToast } from './Toast';

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, logout } = useQuizStore();
  const { showToast } = useToast();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    showToast('Logged out successfully', 'success');
    router.push('/');
  };

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      showToast('Link copied to clipboard!', 'success');
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b-2 border-[var(--border-strong)] bg-[var(--bg)]">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        {/* Logo */}
        <Link href="/" className="group flex items-center gap-2">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[var(--border-strong)] bg-[var(--accent)] shadow-[var(--shadow-pop)] transition-transform duration-300 ease-[var(--ease-bounce)] group-hover:rotate-[-6deg]"
          >
            <Sparkles className="h-5 w-5 text-white" strokeWidth={2.5} />
          </div>
          <span className="font-[var(--font-display)] text-xl font-extrabold tracking-tight text-[var(--foreground)]">
            Lexi<span className="text-[var(--accent)]">Form</span>
          </span>
        </Link>

        {/* Nav */}
        <nav className="flex items-center gap-2 sm:gap-3">
          {/* Authenticated nav links */}
          {isAuthenticated && (
            <>
              <Link
                href="/leaderboard"
                aria-label="Leaderboard"
                className="hidden sm:flex items-center gap-1.5 rounded-full border-2 border-[var(--border-strong)] bg-[var(--tertiary-soft)] px-3 py-1.5 text-sm font-bold text-[var(--foreground)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)]"
              >
                <Trophy className="h-3.5 w-3.5 text-[var(--tertiary)]" strokeWidth={2.5} />
                <span>Board</span>
              </Link>
              <Link
                href="/flashcards"
                aria-label="Flashcards"
                className="hidden sm:flex items-center gap-1.5 rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent-soft)] px-3 py-1.5 text-sm font-bold text-[var(--foreground)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)]"
              >
                <Brain className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={2.5} />
                <span>Cards</span>
              </Link>
            </>
          )}

          {/* Copy share link */}
          {pathname?.startsWith('/quiz/') && (
            <button
              onClick={handleCopyLink}
              aria-label="Copy share link"
              className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--border-strong)] bg-[var(--tertiary)] text-[var(--border-strong)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)]"
            >
              <Link2 className="h-4 w-4" strokeWidth={2.5} />
            </button>
          )}

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[var(--tertiary)]" strokeWidth={2.5} />
            ) : (
              <Moon className="h-4 w-4 text-[var(--accent)]" strokeWidth={2.5} />
            )}
          </button>

          {/* Auth */}
          {isAuthenticated ? (
            <>
              <Link
                href="/profile"
                aria-label="View profile"
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--border-strong)] bg-[var(--quaternary)] text-[var(--border-strong)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)]"
              >
                <User className="h-4 w-4" strokeWidth={2.5} />
              </Link>
              <button
                onClick={handleLogout}
                aria-label="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--border-strong)] bg-[var(--secondary)] text-white transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)]"
              >
                <LogOut className="h-4 w-4" strokeWidth={2.5} />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden rounded-full border-2 border-[var(--border-strong)] px-4 py-1.5 text-sm font-bold text-[var(--foreground)] transition-all duration-300 ease-[var(--ease-bounce)] hover:bg-[var(--tertiary)] hover:text-[var(--border-strong)] sm:inline-block"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)] px-4 py-1.5 text-sm font-bold text-white shadow-[var(--shadow-pop)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)]"
              >
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
