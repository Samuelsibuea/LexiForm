/**
 * PHASE 2 — Adaptive difficulty.
 * Given a user's rolling score (0..1), recommend the next quiz profile.
 * Simple deterministic banding; replace with a real model later.
 */
export type Difficulty = 'easy' | 'medium' | 'hard';

export function recommendDifficulty(recentScore: number): {
  difficulty: Difficulty;
  questionCount: number;
  typeRatios: { mcq: number; matcher: number; fill: number };
} {
  if (recentScore >= 0.8) {
    return {
      difficulty: 'hard',
      questionCount: 12,
      typeRatios: { mcq: 0.4, matcher: 0.3, fill: 0.3 },
    };
  }
  if (recentScore >= 0.5) {
    return {
      difficulty: 'medium',
      questionCount: 8,
      typeRatios: { mcq: 0.5, matcher: 0.25, fill: 0.25 },
    };
  }
  return {
    difficulty: 'easy',
    questionCount: 5,
    typeRatios: { mcq: 0.7, matcher: 0.15, fill: 0.15 },
  };
}

/**
 * SM-2 Spaced Repetition Algorithm.
 * Given the current SM-2 state and a quality rating (0-3),
 * returns the next interval, repetitions, and easiness factor.
 *
 * Quality mapping (simplified from original 0-5):
 *   0 = "Again" (forgot)
 *   1 = "Hard" (struggled)
 *   2 = "Good" (correct with effort)
 *   3 = "Easy" (instant recall)
 *
 * @returns { interval, repetitions, easiness, nextReviewDate }
 */
export function sm2(
  quality: number,
  prevInterval: number,
  prevRepetitions: number,
  prevEasiness: number,
): {
  interval: number;
  repetitions: number;
  easiness: number;
  nextReview: string;
} {
  // Map 0-3 to 0-5 SM-2 scale
  const q = quality === 0 ? 0 : quality === 1 ? 3 : quality === 2 ? 4 : 5;

  // If quality < 3, reset repetitions
  if (q < 3) {
    return {
      interval: 1,
      repetitions: 0,
      easiness: Math.max(1.3, prevEasiness - 0.2),
      nextReview: new Date(Date.now() + 86400000).toISOString(),
    };
  }

  // Update easiness factor: EF' = EF + (0.1 - (5-q)*(0.08+(5-q)*0.02))
  const newEasiness = Math.max(
    1.3,
    prevEasiness + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
  );

  const newRepetitions = prevRepetitions + 1;
  let newInterval: number;
  if (newRepetitions === 1) {
    newInterval = 1;
  } else if (newRepetitions === 2) {
    newInterval = 6;
  } else {
    newInterval = Math.round(prevInterval * newEasiness);
  }

  return {
    interval: newInterval,
    repetitions: newRepetitions,
    easiness: Math.round(newEasiness * 100) / 100,
    nextReview: new Date(Date.now() + newInterval * 86400000).toISOString(),
  };
}
