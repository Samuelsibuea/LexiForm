'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { QuizResponse, Question, SubmitAnswer, SubmitQuizResponse } from '../lib/types';
import { MCQ } from './questions/MCQ';
import { TrueFalse } from './questions/TrueFalse';
import { Matcher } from './questions/Matcher';
import { FillIn } from './questions/FillIn';
import { ProgressBar } from './ProgressBar';
import { ScoreScreen } from './ScoreScreen';
import { submitQuiz, explainAnswer } from '../lib/api';
import { ArrowRight, BookOpen, Lightbulb, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';

// ─── Per-question answer tracking ────────────────────────────────────────────

interface QuestionAnswer {
  selectedIndex?: number;
  textAnswer?: string;
  correct?: boolean;
}

// ─── AI Explain panel ─────────────────────────────────────────────────────────

function ExplainPanel({
  question,
  correctAnswer,
  userAnswer,
}: {
  question: string;
  correctAnswer: string;
  userAnswer: string;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{ steps: string[]; summary: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    if (data) { setOpen(o => !o); return; }
    setOpen(true);
    setLoading(true); setErr(null);
    try {
      const res = await explainAnswer({ question, correctAnswer, userAnswer });
      setData(res);
    } catch (e: unknown) {
      setErr((e as { message?: string }).message ?? 'Failed to load explanation.');
    } finally { setLoading(false); }
  };

  return (
    <div className="mt-4">
      <button
        onClick={load}
        className="flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--secondary-soft)] px-4 py-2 text-sm font-bold text-[var(--foreground)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-active)]"
        style={{ boxShadow: '3px 3px 0 var(--border-strong)' }}
      >
        <Lightbulb className="h-4 w-4 text-[var(--secondary)]" strokeWidth={2.5} />
        Explain with AI
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="mt-3 rounded-xl border-2 border-[var(--secondary)] bg-[var(--secondary-soft)] p-4" style={{ boxShadow: '3px 3px 0 var(--secondary)' }}>
              {loading && (
                <div className="flex items-center gap-2 text-sm text-[var(--foreground-muted)]">
                  <Loader2 className="h-4 w-4 animate-spin" /> Generating explanation…
                </div>
              )}
              {err && <p className="text-sm text-[var(--error)]">{err}</p>}
              {data && (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{data.summary}</p>
                  {data.steps.length > 0 && (
                    <ol className="space-y-1.5 pl-2">
                      {data.steps.map((step, i) => (
                        <li key={i} className="flex gap-2 text-sm text-[var(--foreground)]">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--secondary)] text-xs font-bold text-white">{i + 1}</span>
                          {step}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getCorrectAnswerString(q: Question): string {
  if (q.type === 'multiple-choice') return q.options[q.correctIndex] ?? '';
  if (q.type === 'true-false') return q.correctAnswer ? 'True' : 'False';
  if (q.type === 'fill-blank') return q.blanks.map(b => b.answer).join(', ');
  if (q.type === 'matcher') return q.leftItems.map((l, i) => `${l} → ${q.rightItems[q.matches[i]?.rightIndex ?? i]}`).join('; ');
  return '';
}

function getUserAnswerString(q: Question, ans: QuestionAnswer): string {
  if (q.type === 'multiple-choice') return ans.selectedIndex != null ? (q.options[ans.selectedIndex] ?? '') : '';
  if (q.type === 'true-false') return ans.selectedIndex != null ? (ans.selectedIndex === 1 ? 'True' : 'False') : '';
  return ans.textAnswer ?? '';
}

function buildSubmitAnswer(q: Question, ans: QuestionAnswer): SubmitAnswer {
  if (q.type === 'multiple-choice' || q.type === 'true-false') {
    return { questionId: q.id, selectedIndex: ans.selectedIndex };
  }
  return { questionId: q.id, textAnswer: ans.textAnswer };
}

// ─── QuizPlayer ───────────────────────────────────────────────────────────────

export function QuizPlayer({
  quiz,
  readOnly = false,
  onNewQuiz,
}: {
  quiz: QuizResponse;
  readOnly?: boolean;
  onNewQuiz: () => void;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
  const [finished, setFinished] = useState(false);
  const [submitResult, setSubmitResult] = useState<SubmitQuizResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const total = quiz.questions.length;
  const question = quiz.questions[currentIndex];
  const currentAnswer = answers[question?.id ?? ''];
  const answered = currentAnswer !== undefined;

  // Called by each question component when user selects/submits answer
  const handleAnswered = useCallback((correct: boolean) => {
    setAnswers(prev => {
      if (prev[question.id]) return prev; // immutable once set
      return { ...prev, [question.id]: { correct } };
    });
  }, [question?.id]);

  const handleNext = () => {
    if (currentIndex < total - 1) {
      setCurrentIndex(i => i + 1);
    } else {
      handleFinish();
    }
  };

  const handleFinish = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload = {
        quizId: quiz.id,
        answers: quiz.questions.map(q => buildSubmitAnswer(q, answers[q.id] ?? {})),
      };
      const res = await submitQuiz(payload);
      setSubmitResult(res);
    } catch {
      // Fall back to local scoring if server submit fails
      setSubmitResult(null);
    } finally {
      setSubmitting(false);
      setFinished(true);
    }
  };

  const handleTryAgain = () => {
    setAnswers({});
    setCurrentIndex(0);
    setFinished(false);
    setSubmitResult(null);
    setSubmitError(null);
  };

  // ── Finished: show score screen ──
  if (finished && !readOnly) {
    const correctCount = submitResult
      ? submitResult.correctCount
      : Object.values(answers).filter(a => a.correct).length;

    const breakdown: Record<string, number> = {};
    quiz.questions.forEach((q, i) => {
      const ans = answers[q.id];
      const isCorrect = submitResult
        ? (submitResult.results.find(r => r.questionId === q.id)?.correct ?? false)
        : (ans?.correct ?? false);
      if (isCorrect) breakdown[q.type] = (breakdown[q.type] || 0) + 1;
      i; // suppress lint
    });

    return (
      <ScoreScreen
        correct={correctCount}
        total={total}
        breakdown={breakdown}
        quizId={quiz.id}
        nextDifficulty={submitResult?.nextDifficulty}
        onTryAgain={handleTryAgain}
        onNewQuiz={onNewQuiz}
      />
    );
  }

  // ── Read-only mode ──
  if (readOnly) {
    return (
      <div className="relative mx-auto max-w-2xl space-y-6 px-4 py-8">
        {quiz.title && (
          <h1 className="font-[var(--font-display)] text-3xl font-extrabold text-[var(--foreground)]">
            {quiz.title}
          </h1>
        )}
        <div className="flex items-center gap-2 rounded-lg border-2 border-[var(--border-strong)] bg-[var(--tertiary-soft)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)]">
          <BookOpen className="h-4 w-4" strokeWidth={2.5} />
          Read-only view — answers are visible but inputs are disabled.
        </div>
        {quiz.questions.map((q, i) => (
          <div key={q.id} className="rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)]">
            <div className="mb-3 text-xs font-bold uppercase tracking-wide text-[var(--foreground-muted)]">
              Question {i + 1} of {total}
            </div>
            {q.type === 'multiple-choice' && <MCQ question={q} onAnswered={() => {}} readOnly />}
            {q.type === 'true-false' && <TrueFalse question={q} onAnswered={() => {}} readOnly />}
            {q.type === 'matcher' && <Matcher question={q} onAnswered={() => {}} readOnly />}
            {q.type === 'fill-blank' && <FillIn question={q} onAnswered={() => {}} readOnly />}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-2xl px-4 py-8">
      {/* Progress */}
      <div className="mb-8">
        <ProgressBar current={currentIndex + 1} total={total} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
          className="relative rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card-violet)]"
        >
          {/* Question type badge */}
          <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--border-strong)] bg-[var(--tertiary)] px-3 py-1">
            <span className="text-xs font-bold uppercase tracking-wide text-[var(--border-strong)]">
              {question.type.replace(/-/g, ' ')}
            </span>
          </div>

          {question.type === 'multiple-choice' && (
            <MCQ question={question} onAnswered={(correct) => handleAnswered(correct)} />
          )}
          {question.type === 'true-false' && (
            <TrueFalse question={question} onAnswered={(correct) => handleAnswered(correct)} />
          )}
          {question.type === 'matcher' && (
            <Matcher question={question} onAnswered={(correct) => handleAnswered(correct)} />
          )}
          {question.type === 'fill-blank' && (
            <FillIn question={question} onAnswered={(correct) => handleAnswered(correct)} />
          )}

          {/* After answer: AI explain + Next button */}
          {answered && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-4"
            >
              {/* AI Explain panel */}
              <ExplainPanel
                question={question.prompt}
                correctAnswer={getCorrectAnswerString(question)}
                userAnswer={getUserAnswerString(question, currentAnswer)}
              />

              <div className="mt-4">
                <motion.button
                  whileHover={{ x: -1, y: -1 }}
                  whileTap={{ x: 1, y: 1 }}
                  onClick={handleNext}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)] px-6 py-3 text-sm font-bold text-white shadow-[var(--shadow-pop)] transition-all duration-300 ease-[var(--ease-bounce)] hover:shadow-[var(--shadow-pop-hover)] disabled:opacity-60"
                >
                  {submitting ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Submitting…</>
                  ) : currentIndex < total - 1 ? (
                    <>Next Question <ArrowRight className="h-4 w-4" strokeWidth={2.5} /></>
                  ) : (
                    <>See Score <ArrowRight className="h-4 w-4" strokeWidth={2.5} /></>
                  )}
                </motion.button>
              </div>

              {submitError && (
                <p className="mt-2 text-sm text-[var(--error)]">{submitError}</p>
              )}
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
