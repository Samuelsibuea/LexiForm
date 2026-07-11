import { config } from '../config';
import { v4 as uuidv4 } from 'uuid';
import { Question, QuestionSchema, TopicGenerateRequest, QuizResponse, Difficulty } from '../quiz-types';
import { buildSystemPrompt, buildTopicPrompt, buildExplanationPrompt } from './prompt-templates';
import logger from './logger';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number; totalTokenCount?: number };
}

/**
 * Raw Gemini API call with retry + exponential backoff.
 * Retries on 429 (rate limit) and 503 (temporarily unavailable).
 */
async function callGemini(
  model: string,
  systemPrompt: string,
  userPrompt: string,
  retries = 2,
): Promise<string> {
  const url = `${GEMINI_BASE}/${model}:generateContent?key=${config.geminiApiKey}`;

  const body = {
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    systemInstruction: { parts: [{ text: systemPrompt }] },
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 4096,
      responseMimeType: 'application/json',
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
    ],
  };

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      });

      if (res.status === 429 || res.status === 503) {
        if (attempt < retries) {
          const delay = Math.pow(2, attempt) * 1000;
          logger.warn({ attempt, delay, status: res.status }, 'gemini rate limited, retrying');
          await new Promise((r) => setTimeout(r, delay));
          continue;
        }
        throw new Error(`GEMINI_RATE_LIMITED (${res.status})`);
      }

      if (!res.ok) {
        const errText = await res.text().catch(() => 'unknown');
        throw new Error(`GEMINI_HTTP_${res.status}: ${errText.slice(0, 200)}`);
      }

      const data = (await res.json()) as GeminiResponse;

      // Check for content blocking
      if (data.promptFeedback?.blockReason) {
        throw new Error(`GEMINI_BLOCKED: ${data.promptFeedback.blockReason}`);
      }

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        const finishReason = data.candidates?.[0]?.finishReason;
        throw new Error(`GEMINI_EMPTY_RESPONSE (finishReason: ${finishReason || 'unknown'})`);
      }

      logger.info(
        { usage: data.usageMetadata, model },
        'gemini response received',
      );

      return text;
    } catch (err: any) {
      if (attempt < retries && !err.message.startsWith('GEMINI_BLOCKED')) {
        const delay = Math.pow(2, attempt) * 1000;
        logger.warn({ attempt, err: err.message }, 'gemini call failed, retrying');
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
      throw err;
    }
  }

  throw new Error('GEMINI_MAX_RETRIES_EXCEEDED');
}

/**
 * Map raw LLM question output to our Question schema.
 * Handles both our type names and common variants.
 */
function mapQuestion(raw: any): Question | null {
  const base = { id: uuidv4() };
  let candidate: any;

  const type = raw.type;

  if (type === 'multiple-choice' || type === 'mcq') {
    candidate = {
      ...base,
      type: 'multiple-choice',
      prompt: String(raw.prompt || ''),
      explanation: String(raw.explanation || ''),
      options: Array.isArray(raw.options) ? raw.options.map(String) : [],
      correctIndex: Number(raw.correctIndex ?? 0),
    };
  } else if (type === 'true-false') {
    // Convert true-false to multiple-choice with 2 options
    const isCorrect = Boolean(raw.isCorrect);
    candidate = {
      ...base,
      type: 'multiple-choice',
      prompt: String(raw.prompt || ''),
      explanation: String(raw.explanation || ''),
      options: ['True', 'False'],
      correctIndex: isCorrect ? 0 : 1,
    };
  } else if (type === 'fill-blank' || type === 'fill') {
    candidate = {
      ...base,
      type: 'fill-blank',
      prompt: String(raw.prompt || ''),
      explanation: String(raw.explanation || ''),
      template: String(raw.template || ''),
      blanks: Array.isArray(raw.blanks) ? raw.blanks : [],
    };
  } else if (type === 'matcher') {
    candidate = {
      ...base,
      type: 'matcher',
      prompt: String(raw.prompt || ''),
      explanation: String(raw.explanation || ''),
      leftItems: Array.isArray(raw.leftItems) ? raw.leftItems.map(String) : [],
      rightItems: Array.isArray(raw.rightItems) ? raw.rightItems.map(String) : [],
      matches: Array.isArray(raw.matches) ? raw.matches : [],
    };
  } else {
    logger.warn({ type }, 'unknown question type from gemini');
    return null;
  }

  const parsed = QuestionSchema.safeParse(candidate);
  if (!parsed.success) {
    logger.warn({ type, errors: parsed.error.issues }, 'gemini question failed schema validation');
    return null;
  }
  return parsed.data;
}

/**
 * Generate quiz from a topic using Gemini API.
 * This is the main entry point for Phase 2A — AI topic-based generation.
 */
export async function generateQuizFromTopic(req: TopicGenerateRequest): Promise<QuizResponse> {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildTopicPrompt(req.topic, req.difficulty, req.count, req.questionTypes);

  const rawText = await callGemini(config.geminiModel, systemPrompt, userPrompt);

  // Parse JSON response
  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[1]);
    } else {
      throw new Error('GEMINI_INVALID_JSON');
    }
  }

  const rawQuestions = Array.isArray(parsed.questions) ? parsed.questions : [];
  const questions = rawQuestions
    .map(mapQuestion)
    .filter((q: Question | null): q is Question => q !== null);

  if (questions.length === 0) {
    throw new Error('GEMINI_EMPTY_QUESTIONS');
  }

  logger.info(
    { topic: req.topic, difficulty: req.difficulty, count: questions.length, model: config.geminiModel },
    'quiz generated from topic via gemini',
  );

  return {
    id: uuidv4(),
    questions,
    generatedAt: new Date().toISOString(),
    generator: 'llm',
    model: config.geminiModel,
  };
}

/**
 * Generate step-by-step explanation for an incorrect answer.
 * Phase 2B feature — adaptive learning.
 */
export async function generateExplanation(
  question: string,
  correctAnswer: string,
  userAnswer: string,
): Promise<{ steps: string[]; summary: string }> {
  if (!config.geminiApiKey) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const systemPrompt = 'You are an educational tutor. Provide clear, step-by-step explanations. Always respond in JSON.';
  const userPrompt = buildExplanationPrompt(question, correctAnswer, userAnswer);

  const rawText = await callGemini(config.geminiModel, systemPrompt, userPrompt);

  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[1]);
    } else {
      throw new Error('GEMINI_INVALID_JSON');
    }
  }

  return {
    steps: Array.isArray(parsed.steps) ? parsed.steps.map(String) : [],
    summary: String(parsed.summary || ''),
  };
}
