'use client';

import React, { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Check, X, GripVertical, ArrowUp, ArrowDown } from 'lucide-react';
import type { MatcherQuestion } from '../../lib/types';

export function Matcher({
  question,
  onAnswered,
  readOnly = false,
}: {
  question: MatcherQuestion;
  onAnswered: (correct: boolean) => void;
  readOnly?: boolean;
}) {
  const correctMap = new Map<number, number>();
  question.matches.forEach((m) => correctMap.set(m.leftIndex, m.rightIndex));

  const [selections, setSelections] = useState<(number | null)[]>(
    question.leftItems.map(() => null)
  );
  const [submitted, setSubmitted] = useState(false);
  const [draggedLeft, setDraggedLeft] = useState<number | null>(null);
  const [dragOverRight, setDragOverRight] = useState<number | null>(null);
  const [keyboardMode, setKeyboardMode] = useState(false);
  const [activeLeft, setActiveLeft] = useState<number | null>(null);
  const rightRefs = useRef<(HTMLDivElement | null)[]>([]);

  const allFilled = selections.every((s) => s !== null);
  const correctCount = selections.filter((s, i) => s === correctMap.get(i)).length;
  const isCorrect = correctCount === question.matches.length;

  const handleDragStart = useCallback((e: React.DragEvent, leftIdx: number) => {
    if (readOnly || submitted) return;
    setDraggedLeft(leftIdx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(leftIdx));
  }, [readOnly, submitted]);

  const handleDragOver = useCallback((e: React.DragEvent, rightIdx: number) => {
    if (readOnly || submitted) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverRight(rightIdx);
  }, [readOnly, submitted]);

  const handleDragLeave = useCallback(() => setDragOverRight(null), []);

  const handleDragEnd = useCallback(() => {
    setDraggedLeft(null);
    setDragOverRight(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, rightIdx: number) => {
    e.preventDefault();
    if (readOnly || submitted) return;
    const leftIdx = Number(e.dataTransfer.getData('text/plain'));
    if (isNaN(leftIdx)) return;
    setSelections((prev) => {
      const next = [...prev];
      next[leftIdx] = rightIdx;
      next.forEach((s, i) => {
        if (i !== leftIdx && s === rightIdx) next[i] = null;
      });
      return next;
    });
    setDraggedLeft(null);
    setDragOverRight(null);
  }, [readOnly, submitted]);

  const handleLeftKeyDown = useCallback((e: React.KeyboardEvent, leftIdx: number) => {
    if (readOnly || submitted) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (keyboardMode && activeLeft === leftIdx) {
        setKeyboardMode(false);
        setActiveLeft(null);
      } else {
        setKeyboardMode(true);
        setActiveLeft(leftIdx);
      }
    } else if (keyboardMode && activeLeft === leftIdx) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        setSelections((prev) => {
          const next = [...prev];
          const current = next[leftIdx] ?? 0;
          const max = question.rightItems.length - 1;
          next[leftIdx] = current >= max ? 0 : current + 1;
          next.forEach((s, i) => {
            if (i !== leftIdx && s === next[leftIdx]) next[i] = null;
          });
          return next;
        });
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setSelections((prev) => {
          const next = [...prev];
          const current = next[leftIdx] ?? 0;
          const max = question.rightItems.length - 1;
          next[leftIdx] = current <= 0 ? max : current - 1;
          next.forEach((s, i) => {
            if (i !== leftIdx && s === next[leftIdx]) next[i] = null;
          });
          return next;
        });
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setKeyboardMode(false);
        setActiveLeft(null);
      }
    }
  }, [readOnly, submitted, keyboardMode, activeLeft, question.rightItems.length]);

  const handleSubmit = () => {
    if (!allFilled || readOnly) return;
    setSubmitted(true);
    onAnswered(isCorrect);
  };

  const rightItems = question.rightItems;

  return (
    <div className="space-y-4">
      <h3 className="font-[var(--font-display)] text-lg font-bold leading-snug text-[var(--foreground)]">
        {question.prompt}
      </h3>
      <p className="text-sm text-[var(--foreground-muted)]">
        Drag items from the left to match with answers on the right.
        {keyboardMode && ' Use arrow keys to select, Enter to confirm.'}
      </p>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {/* Left column — draggable items */}
        {question.leftItems.map((left, i) => {
          const sel = selections[i];
          const expected = correctMap.get(i);
          const showCorrect = submitted && sel === expected;
          const showWrong = submitted && sel !== null && sel !== expected;
          const isActive = keyboardMode && activeLeft === i;

          return (
            <div
              key={`left-${i}`}
              draggable={!readOnly && !submitted}
              onDragStart={(e) => handleDragStart(e, i)}
              onDragEnd={handleDragEnd}
              onKeyDown={(e) => handleLeftKeyDown(e, i)}
              tabIndex={readOnly || submitted ? -1 : 0}
              role="button"
              aria-label={`Match item: ${left}. Press Enter to start keyboard matching.`}
              className={`
                group flex cursor-grab items-center gap-2.5 rounded-xl border-2 p-3.5
                transition-all duration-300 ease-[var(--ease-bounce)] focus:outline-none active:cursor-grabbing
                ${showCorrect
                  ? 'border-[var(--quaternary)] bg-[var(--quaternary-soft)]'
                  : showWrong
                  ? 'border-[var(--error)] bg-[var(--error-soft)]'
                  : isActive
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-[var(--shadow-pop-active)]'
                  : 'border-[var(--border-input)] bg-[var(--bg-surface)] hover:border-[var(--accent)] hover:shadow-[var(--shadow-pop-active)]'
                }
              `.trim()}
              style={{ opacity: draggedLeft === i ? 0.4 : 1 }}
            >
              <GripVertical
                className="h-4 w-4 shrink-0 opacity-30 transition-opacity group-hover:opacity-60"
                strokeWidth={2.5}
                aria-hidden="true"
              />
              <span className="flex-1 text-sm font-medium text-[var(--foreground)]">
                {left}
              </span>
              {sel !== null && (
                <span className="rounded-full border-2 border-[var(--border-strong)] bg-[var(--tertiary)] px-2 py-0.5 text-xs font-bold text-[var(--border-strong)]">
                  → {rightItems[sel]}
                </span>
              )}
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
            </div>
          );
        })}

        {/* Right column — drop zones */}
        {rightItems.map((right, j) => {
          const isDragOver = dragOverRight === j;
          const assignedLeft = selections.findIndex((s) => s === j);

          return (
            <div
              key={`right-${j}`}
              ref={(el) => { rightRefs.current[j] = el; }}
              onDragOver={(e) => handleDragOver(e, j)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, j)}
              className={`
                flex min-h-[3.5rem] items-center gap-2.5 rounded-xl border-2 border-dashed p-3.5
                transition-all duration-300 ease-[var(--ease-bounce)]
                ${isDragOver
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--border-input)] bg-[var(--bg-muted)]'
                }
              `.trim()}
            >
              <span
                className="flex-1 text-sm font-medium text-[var(--foreground-muted)]"
                style={{ opacity: assignedLeft !== -1 && submitted ? 0.5 : 1 }}
              >
                {right}
              </span>
              {assignedLeft !== -1 && !submitted && (
                <button
                  onClick={() => {
                    setSelections((prev) => {
                      const next = [...prev];
                      next[assignedLeft] = null;
                      return next;
                    });
                  }}
                  className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--border-strong)] bg-[var(--secondary)] text-white transition-all hover:scale-110"
                  aria-label="Remove match"
                >
                  <X className="h-3 w-3" strokeWidth={2.5} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Keyboard mode indicator */}
      {keyboardMode && activeLeft !== null && (
        <div
          className="flex items-center gap-2 rounded-lg border-2 border-[var(--accent)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-bold text-[var(--accent)]"
          role="status"
          aria-live="polite"
        >
          <ArrowUp className="h-3 w-3" strokeWidth={2.5} />
          <ArrowDown className="h-3 w-3" strokeWidth={2.5} />
          Arrow keys to select match. Enter to confirm. Esc to cancel.
        </div>
      )}

      {!submitted ? (
        <button
          onClick={handleSubmit}
          disabled={!allFilled}
          className={`
            inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] px-5 py-2.5 text-sm font-bold
            transition-all duration-300 ease-[var(--ease-bounce)]
            ${!allFilled
              ? 'bg-[var(--bg-muted)] text-[var(--foreground-muted)] cursor-not-allowed'
              : 'bg-[var(--accent)] text-white shadow-[var(--shadow-pop)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[var(--shadow-pop-active)]'
            }
          `}
        >
          Submit Matches
        </button>
      ) : (
        question.explanation && (
          <div
            className={`
              rounded-lg border-2 p-3 text-sm font-medium
              ${isCorrect
                ? 'border-[var(--quaternary)] bg-[var(--quaternary-soft)] text-[var(--foreground)]'
                : 'border-[var(--error)] bg-[var(--error-soft)] text-[var(--foreground)]'
              }
            `}
            role="alert"
            aria-live="polite"
          >
            <strong className="font-bold">
              {isCorrect ? '✅ All correct! ' : `❌ ${correctCount}/${question.matches.length} correct. `}
            </strong>
            {question.explanation}
          </div>
        )
      )}
    </div>
  );
}
