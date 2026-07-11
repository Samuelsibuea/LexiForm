'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, X, ThumbsUp, ThumbsDown } from 'lucide-react';
import type { TrueFalseQuestion } from '../../lib/types';

export function TrueFalse({
  question,
  onAnswered,
  readOnly = false,
}: {
  question: TrueFalseQuestion;
  onAnswered: (correct: boolean) => void;
  readOnly?: boolean;
}) {
  const [selected, setSelected] = useState<boolean | null>(null);
  const [submitted, setSubmitted] = useState(!!readOnly);

  const correct = selected === question.correctAnswer;

  const handleSubmit = (val: boolean) => {
    if (readOnly) return;
    setSelected(val);
    setSubmitted(true);
    onAnswered(val === question.correctAnswer);
  };

  return (
    <div className="space-y-4">
      <h3 className="font-[var(--font-display)] text-lg font-bold leading-snug text-[var(--foreground)]">
        {question.prompt}
      </h3>

      <div className="flex gap-4">
        {[true, false].map((val) => {
          const isSelected = selected === val;
          const showCorrect = submitted && val === question.correctAnswer;
          const showWrong = submitted && isSelected && !correct;
          const Icon = val ? ThumbsUp : ThumbsDown;

          return (
            <button
              key={String(val)}
              disabled={submitted || readOnly}
              onClick={() => handleSubmit(val)}
              className={`
                flex-1 flex-col items-center gap-2 rounded-xl border-2 p-5
                font-[var(--font-display)] text-base font-bold
                transition-all duration-300 ease-[var(--ease-bounce)]
                ${showCorrect
                  ? 'border-[var(--quaternary)] bg-[var(--quaternary-soft)] text-[var(--quaternary)] shadow-[var(--shadow-pop-active)]'
                  : showWrong
                  ? 'border-[var(--error)] bg-[var(--error-soft)] text-[var(--error)] shadow-[var(--shadow-pop-active)]'
                  : isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-[var(--shadow-pop-active)]'
                  : 'border-[var(--border-input)] bg-[var(--bg-surface)] text-[var(--foreground)] hover:border-[var(--accent)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop)]'
                }
                ${submitted || readOnly ? 'cursor-default' : 'cursor-pointer'}
              `.trim()}
            >
              <div className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--border-strong)] ${
                val ? 'bg-[var(--quaternary)]' : 'bg-[var(--secondary)]'
              }`}>
                <Icon className="h-5 w-5 text-white" strokeWidth={2.5} />
              </div>
              {val ? 'True' : 'False'}

              {showCorrect && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ease: [0.34, 1.56, 0.64, 1] }}
                  className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--quaternary)] border-2 border-[var(--border-strong)]">
                  <Check className="h-3 w-3 text-white" strokeWidth={2.5} />
                </motion.div>
              )}
              {showWrong && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ease: [0.34, 1.56, 0.64, 1] }}
                  className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--error)] border-2 border-[var(--border-strong)]">
                  <X className="h-3 w-3 text-white" strokeWidth={2.5} />
                </motion.div>
              )}
            </button>
          );
        })}
      </div>

      {submitted && question.explanation && (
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
      )}
    </div>
  );
}
