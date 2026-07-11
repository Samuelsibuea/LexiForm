'use client';

import React, { useEffect } from 'react';
import { ThemeProvider } from './ThemeProvider';
import { ToastProvider } from './Toast';
import { useQuizStore } from '../store/quizStore';
import { Header } from './Header';

export function Providers({ children }: { children: React.ReactNode }) {
  const initAuth = useQuizStore((s) => s.initAuth);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return (
    <ThemeProvider>
      <ToastProvider>
        <a href="#main" className="skip-link">Skip to content</a>
        <Header />
        <div id="main">{children}</div>
      </ToastProvider>
    </ThemeProvider>
  );
}
