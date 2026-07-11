'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import type { FillInQuestion } from '../../lib/types';

export function FillIn({
  question,
  onAnswered,
  readOnly = false,
}: {
  question: FillInQuestion;
  onAnswered: (correct: boolean) => void;
  readOnly?: boolean;
}) {
  const [answers, setAnswers] = useState<string[]>(question.blanks.map(() => ''));
  const [validated, setValidated] = useState<boolean[]>(
    question.blanks.map(() => false)
  );

  const normalize = (s: string) => s.trim().toLowerCase();
  const isCorrect = (i: number) =>
    normalize(answers[i]) === normalize(question.blanks[i].answer);

  const allCorrect =
    question.blanks.length > 0 &&
    question.blanks.every((_, i) => isCorrect(i));

  useEffect(() => {
    if (allCorrect) onAnswered(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allCorrect]);

  const segments: Array<{ text: string; blankIndex?: number }> = [];
  const regex = /\{(\d+)\}/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(question.template)) !== null) {
    if (match.index > last) {
      segments.push({ text: question.template.slice(last, match.index) });
    }
    segments.push({ text: '', blankIndex: Number(match[1]) });
    last = regex.lastIndex;
  }
  if (last < question.template.length) {
    segments.push({ text: question.template.slice(last) });
  }

  const validateBlank = (i: number) => {
    setValidated((prev) => {
      const next = [...prev];
      next[i] = true;
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <h3 className="font-[var(--font-display)] text-lg font-bold leading-snug text-[var(--foreground)]">
        {question.prompt}
      </h3>
      <p className="text-sm text-[var(--foreground-muted)]">
        Fill in all blanks. Press Tab or Enter to validate each answer.
      </p>

      <div className="rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-muted)] p-5 text-base leading-relaxed text-[var(--foreground)]">
        {segments.map((seg, idx) => {
          if (seg.blankIndex === undefined) return <span key={idx}>{seg.text}</span>;
          const i = seg.blankIndex;
          const wrong = validated[i] && !isCorrect(i);
          const right = validated[i] && isCorrect(i);
          return (
            <span key={idx} className="inline-flex items-center gap-1 align-middle">
              <input
                type="text"
                value={answers[i]}
                disabled={right || readOnly}
                onChange={(e) =>
                  setAnswers((prev) => {
                    const next = [...prev];
                    next[i] = e.target.value;
                    return next;
                  })
                }
                onBlur={() => validateBlank(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') validateBlank(i);
                }}
                aria-label={`Blank ${i + 1}`}
                className={`
                  mx-1 inline-block w-32 rounded-lg border-2 px-2 py-1 text-center text-sm font-medium
                  transition-all duration-300 ease-[var(--ease-bounce)] focus:outline-none
                  ${wrong
                    ? 'border-[var(--error)] bg-[var(--error-soft)] text-[var(--error)] shadow-[4px_4px_0px_0px_var(--error)]'
                    : right
                    ? 'border-[var(--quaternary)] bg-[var(--quaternary-soft)] text-[var(--foreground)]'
                    : 'border-[var(--border-input)] bg-[var(--bg-surface)] text-[var(--foreground)] focus:border-[var(--accent)] focus:shadow-[var(--shadow-focus)]'
                  }
                `}
              />
              {right && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ease: [0.34, 1.56, 0.64, 1] }}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--quaternary)] border-2 border-[var(--border-strong)]">
                  <Check className="h-3 w-3 text-white" strokeWidth={2.5} />
                </motion.div>
              )}
              {wrong && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ease: [0.34, 1.56, 0.64, 1] }}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--error)] border-2 border-[var(--border-strong)]">
                  <X className="h-3 w-3 text-white" strokeWidth={2.5} />
                </motion.div>
              )}
            </span>
          );
        })}
      </div>

      {validated.some((v) => v) && question.explanation && (
        <div
          className={`
            rounded-lg border-2 p-3 text-sm font-medium
            ${allCorrect
              ? 'border-[var(--quaternary)] bg-[var(--quaternary-soft)] text-[var(--foreground)]'
              : 'border-[var(--error)] bg-[var(--error-soft)] text-[var(--foreground)]'
            }
          `}
          role="alert"
          aria-live="polite"
        >
          <strong className="font-bold">
            {allCorrect ? '✅ All blanks correct! ' : '❌ Some blanks need work. '}
          </strong>
          {question.explanation}
        </div>
      )}
    </div>
  );
}
