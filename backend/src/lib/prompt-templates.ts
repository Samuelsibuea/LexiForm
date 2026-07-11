import { Difficulty } from '../quiz-types';

/**
 * Prompt templates for AI quiz generation.
 * Carefully engineered to produce structured JSON that matches our Zod schemas.
 */

const DIFFICULTY_GUIDE: Record<Difficulty, string> = {
  easy: 'Use straightforward concepts, common terminology, and obvious distractors. Suitable for beginners.',
  medium: 'Mix basic and intermediate concepts. Distractors should be plausible but clearly wrong to someone who studied.',
  hard: 'Use edge cases, subtle distinctions, and tricky distractors that could fool someone who only skimmed the material.',
};

/**
 * Build the system prompt that defines the output format.
 * Gemini responds with JSON only (responseMimeType: application/json).
 */
export function buildSystemPrompt(): string {
  return `You are an expert quiz generator for educational purposes.
Generate high-quality quiz questions based on the given topic and difficulty.

Output format: a JSON object with a "questions" array.
Each question MUST follow one of these shapes:

1. Multiple choice:
   {"type":"multiple-choice","prompt":"...","explanation":"...","options":["A","B","C","D"],"correctIndex":0}

2. True/False:
   {"type":"true-false","prompt":"...","explanation":"...","isCorrect":true}

3. Fill in the blank:
   {"type":"fill-blank","prompt":"...","explanation":"...","template":"... {0} ...","blanks":[{"index":0,"answer":"..."}]}

Rules:
- Do NOT include "id" field (server assigns UUIDs).
- "explanation" must explain WHY the answer is correct.
- Options for multiple-choice must have exactly 4 choices.
- For fill-blank, use {0}, {1}, etc. as placeholders in template.
- Questions must be factually accurate.
- Distractors must be plausible, not absurd.
- Adapt difficulty to the specified level.
- Vary question style — don't make all questions the same pattern.`;
}

/**
 * Build the user prompt with topic, difficulty, and count.
 */
export function buildTopicPrompt(
  topic: string,
  difficulty: Difficulty,
  count: number,
  questionTypes: string[],
): string {
  const typesStr = questionTypes.join(', ');
  return `Generate exactly ${count} quiz questions about: "${topic}".

Difficulty: ${difficulty}
${DIFFICULTY_GUIDE[difficulty]}

Question types to include: ${typesStr}

Return a JSON object: {"questions": [...]} with exactly ${count} questions.`;
}

/**
 * Build prompt for step-by-step explanation when user answers incorrectly.
 */
export function buildExplanationPrompt(
  question: string,
  correctAnswer: string,
  userAnswer: string,
): string {
  return `A student answered a quiz question incorrectly. Generate a clear, step-by-step explanation.

Question: ${question}
Correct answer: ${correctAnswer}
Student's answer: ${userAnswer}

Provide a step-by-step explanation of how to arrive at the correct answer.
Format as JSON: {"steps": ["step 1...", "step 2...", "step 3..."], "summary": "one-line takeaway"}`;
}
