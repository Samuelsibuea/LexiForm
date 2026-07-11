import { create } from 'zustand';
import type { QuizResponse } from '../lib/types';
import { getToken, setToken, removeToken, getMe } from '../lib/api';
import type { AuthUser } from '../lib/types';

interface QuizState {
  // Quiz
  quiz: QuizResponse | null;
  justGenerated: boolean;
  setQuiz: (quiz: QuizResponse, justGenerated: boolean) => void;
  clear: () => void;

  // Auth
  user: AuthUser | null;
  authLoading: boolean;
  isAuthenticated: boolean;
  initAuth: () => Promise<void>;
  setAuth: (token: string, user: AuthUser) => void;
  logout: () => void;
}

export const useQuizStore = create<QuizState>((set) => ({
  // ── Quiz ──
  quiz: null,
  justGenerated: false,
  setQuiz: (quiz, justGenerated) => {
    if (justGenerated) {
      try {
        localStorage.setItem(`lexiform:quiz:${quiz.id}`, JSON.stringify(quiz));
      } catch {
        /* ignore */
      }
    }
    set({ quiz, justGenerated });
  },
  clear: () => set({ quiz: null, justGenerated: false }),

  // ── Auth ──
  user: null,
  authLoading: true,
  isAuthenticated: false,

  initAuth: async () => {
    const token = getToken();
    if (!token) {
      set({ authLoading: false, isAuthenticated: false });
      return;
    }
    try {
      const user = await getMe();
      set({ user, authLoading: false, isAuthenticated: true });
    } catch {
      removeToken();
      set({ user: null, authLoading: false, isAuthenticated: false });
    }
  },

  setAuth: (token: string, user: AuthUser) => {
    setToken(token);
    set({ user, isAuthenticated: true });
  },

  logout: () => {
    removeToken();
    set({ user: null, isAuthenticated: false });
  },
}));
