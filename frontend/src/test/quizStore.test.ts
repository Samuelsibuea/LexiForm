import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useQuizStore } from '../store/quizStore';
import type { QuizResponse, AuthUser } from '../lib/types';

// Mock api calls
vi.mock('../lib/api', () => ({
  getMe: vi.fn(),
  getToken: vi.fn(() => null),
  setToken: vi.fn(),
  removeToken: vi.fn(),
}));

const mockQuiz: QuizResponse = {
  id: 'quiz-1',
  title: 'Test Quiz',
  questions: [],
};

const mockUser: AuthUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
};

describe('quizStore', () => {
  beforeEach(() => {
    // Reset store to initial state
    useQuizStore.setState({
      quiz: null,
      justGenerated: false,
      user: null,
      authLoading: false,
      isAuthenticated: false,
    });
  });

  it('setQuiz updates quiz and justGenerated', () => {
    useQuizStore.getState().setQuiz(mockQuiz, true);
    const state = useQuizStore.getState();
    expect(state.quiz).toEqual(mockQuiz);
    expect(state.justGenerated).toBe(true);
  });

  it('clear resets quiz state', () => {
    useQuizStore.getState().setQuiz(mockQuiz, true);
    useQuizStore.getState().clear();
    const state = useQuizStore.getState();
    expect(state.quiz).toBeNull();
    expect(state.justGenerated).toBe(false);
  });

  it('setAuth sets user and isAuthenticated', () => {
    useQuizStore.getState().setAuth('token-123', mockUser);
    const state = useQuizStore.getState();
    expect(state.user).toEqual(mockUser);
    expect(state.isAuthenticated).toBe(true);
  });

  it('logout clears user and isAuthenticated', () => {
    useQuizStore.getState().setAuth('token-123', mockUser);
    useQuizStore.getState().logout();
    const state = useQuizStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it('initial state: quiz null, isAuthenticated false', () => {
    const state = useQuizStore.getState();
    expect(state.quiz).toBeNull();
    expect(state.isAuthenticated).toBe(false);
    expect(state.user).toBeNull();
  });
});
