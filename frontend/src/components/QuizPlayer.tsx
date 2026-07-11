'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { QuizResponse } from '../lib/types';
import { MCQ } from './questions/MCQ';
import { TrueFalse } from './questions/TrueFalse';
import { Matcher } from './questions/Matcher';
import { FillIn } from './questions/FillIn';
import { ProgressBar } from './ProgressBar';
import { ScoreScreen } from './ScoreScreen';
import { ArrowRight, BookOpen } from 'lucide-react';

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
  const [results, setResults] = useState<(boolean | null)[]>(
    quiz.questions.map(() => null)
  );
  const [finished, setFinished] = useState(false);

  const total = quiz.questions.length;
  const question = quiz.questions[currentIndex];
  const answered = results[currentIndex] !== null;

  const handleAnswered = (correct: boolean) => {
    setResults((prev) => {
      const next = [...prev];
      if (next[currentIndex] === null) next[currentIndex] = correct;
      return next;
    });
  };

  const handleNext = () => {
    if (currentIndex < total - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      setFinished(true);
    }
  };

  const handleTryAgain = () => {
    setResults(quiz.questions.map(() => null));
    setCurrentIndex(0);
    setFinished(false);
  };

  if (finished && !readOnly) {
    const correctCount = results.filter((r) => r === true).length;
    const breakdown: Record<string, number> = {};
    quiz.questions.forEach((q, i) => {
      if (results[i] === true) breakdown[q.type] = (breakdown[q.type] || 0) + 1;
    });

    return (
      <ScoreScreen
        correct={correctCount}
        total={total}
        breakdown={breakdown}
        quizId={quiz.id}
        onTryAgain={handleTryAgain}
        onNewQuiz={onNewQuiz}
      />
    );
  }

  // Read-only mode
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
          <div
            key={q.id}
            className="rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card)]"
          >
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
            <MCQ question={question} onAnswered={handleAnswered} />
          )}
          {question.type === 'true-false' && (
            <TrueFalse question={question} onAnswered={handleAnswered} />
          )}
          {question.type === 'matcher' && (
            <Matcher question={question} onAnswered={handleAnswered} />
          )}
          {question.type === 'fill-blank' && (
            <FillIn question={question} onAnswered={handleAnswered} />
          )}

          {answered && (
            <motion.button
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
              onClick={handleNext}
              className="mt-6 inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)] px-6 py-3 text-sm font-bold text-white shadow-[var(--shadow-pop)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[var(--shadow-pop-active)]"
            >
              {currentIndex < total - 1 ? (
                <>
                  Next Question
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </>
              ) : (
                <>
                  See Score
                  <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                </>
              )}
            </motion.button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
