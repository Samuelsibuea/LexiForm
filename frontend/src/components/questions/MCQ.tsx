'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import type { MCQQuestion } from '../../lib/types';

export function MCQ({
  question,
  onAnswered,
  readOnly = false,
}: {
  question: MCQQuestion;
  onAnswered: (correct: boolean) => void;
  readOnly?: boolean;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(!!readOnly);

  const correct = selected === question.correctIndex;

  const handleSubmit = () => {
    if (selected === null || readOnly) return;
    setSubmitted(true);
    onAnswered(correct);
  };

  return (
    <div className="space-y-4">
      <h3 className="font-[var(--font-display)] text-lg font-bold leading-snug text-[var(--foreground)]">
        {question.prompt}
      </h3>

      <div role="radiogroup" aria-label={question.prompt} className="space-y-2.5">
        {question.options.map((opt, i) => {
          const isSelected = selected === i;
          const showCorrect = submitted && i === question.correctIndex;
          const showWrong = submitted && isSelected && !correct;

          return (
            <button
              key={i}
              role="radio"
              aria-checked={isSelected}
              disabled={submitted || readOnly}
              onClick={() => setSelected(i)}
              className={`
                flex w-full items-center gap-3 rounded-xl border-2 p-3.5 text-left
                transition-all duration-300 ease-[var(--ease-bounce)]
                ${showCorrect
                  ? 'border-[var(--quaternary)] bg-[var(--quaternary-soft)]'
                  : showWrong
                  ? 'border-[var(--error)] bg-[var(--error-soft)]'
                  : isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-[var(--shadow-pop-active)]'
                  : 'border-[var(--border-input)] bg-[var(--bg-surface)] hover:border-[var(--accent)] hover:shadow-[var(--shadow-pop-active)]'
                }
                ${submitted || readOnly ? 'cursor-default' : 'cursor-pointer'}
              `.trim()}
            >
              {/* Radio indicator circle */}
              <span
                className={`
                  flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all
                  ${showCorrect
                    ? 'border-[var(--quaternary)] bg-[var(--quaternary)]'
                    : showWrong
                    ? 'border-[var(--error)] bg-[var(--error)]'
                    : isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent)]'
                    : 'border-[var(--border-input)]'
                  }
                `}
              >
                {isSelected && !submitted && (
                  <span className="h-2.5 w-2.5 rounded-full bg-white" />
                )}
              </span>

              <span className="flex-1 text-sm font-medium text-[var(--foreground)]">
                {opt}
              </span>

              {showCorrect && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ease: [0.34, 1.56, 0.64, 1] }}>
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--quaternary)] border-2 border-[var(--border-strong)]">
                    <Check className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
                  </div>
                </motion.span>
              )}
              {showWrong && (
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ease: [0.34, 1.56, 0.64, 1] }}>
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--error)] border-2 border-[var(--border-strong)]">
                    <X className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
                  </div>
                </motion.span>
              )}
            </button>
          );
        })}
      </div>

      {!submitted ? (
        <button
          onClick={handleSubmit}
          disabled={selected === null}
          className={`
            inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] px-5 py-2.5 text-sm font-bold
            transition-all duration-300 ease-[var(--ease-bounce)]
            ${selected === null
              ? 'bg-[var(--bg-muted)] text-[var(--foreground-muted)] cursor-not-allowed'
              : 'bg-[var(--accent)] text-white shadow-[var(--shadow-pop)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[var(--shadow-pop-active)]'
            }
          `}
        >
          Submit Answer
        </button>
      ) : (
        question.explanation && (
          <div
            className={`
              rounded-lg border-2 p-3 text-sm font-medium
              ${correct
                ? 'border-[var(--quaternary)] bg-[var(--quaternary-soft)] text-[var(--foreground)]'
                : 'border-[var(--error)] bg-[var(--error-soft)] text-[var(--foreground)]'
              }
            `}
            role="alert"
            aria-live="polite"
          >
            <strong className="font-bold">
              {correct ? '✅ Correct! ' : '❌ Incorrect. '}
            </strong>
            {question.explanation}
          </div>
        )
      )}
    </div>
  );
}
