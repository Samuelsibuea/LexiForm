import { config } from '../config';
import { GenerateQuizRequest, QuizResponse, Question, QuestionSchema } from '../quiz-types';
import { generateMockQuiz } from './generator';
import { v4 as uuidv4 } from 'uuid';
import logger from './logger';

const SYSTEM_PROMPT = `You are a quiz generator. Given educational text, produce multiple-choice (mcq),
matching (matcher) and fill-in-the-blank (fill) questions.
Respond ONLY with a JSON object of shape:
{ "questions": [ { "type":"mcq","prompt":"...","explanation":"...","options":["...","...","...","..."],"correctIndex":0 },
                   { "type":"matcher","prompt":"...","explanation":"...","leftItems":["...","..."],"rightItems":["...","..."],"matches":[{"leftIndex":0,"rightIndex":0}] },
                   { "type":"fill","prompt":"...","explanation":"...","template":"... {0} ...","blanks":[{"index":0,"answer":"..."}] } ] }
All ids are assigned server-side; do not include an "id" field.`;

function providerBase(provider: string): string {
  switch (provider) {
    case 'openai':
      return 'https://api.openai.com/v1';
    case 'groq':
      return 'https://api.groq.com/openai/v1';
    case 'local':
      return process.env.LLM_BASE_URL || 'http://localhost:11434/v1';
    default:
      return process.env.LLM_BASE_URL || 'https://api.openai.com/v1';
  }
}

function mapQuestion(raw: any): Question | null {
  const base = { id: uuidv4() };
  let candidate: any;
  if (raw.type === 'mcq' || raw.type === 'multiple-choice') {
    candidate = {
      ...base,
      type: 'multiple-choice',
      prompt: String(raw.prompt || ''),
      explanation: String(raw.explanation || ''),
      options: Array.isArray(raw.options) ? raw.options.map(String) : [],
      correctIndex: Number(raw.correctIndex ?? 0),
    };
  } else if (raw.type === 'matcher') {
    candidate = {
      ...base,
      type: 'matcher',
      prompt: String(raw.prompt || ''),
      explanation: String(raw.explanation || ''),
      leftItems: Array.isArray(raw.leftItems) ? raw.leftItems.map(String) : [],
      rightItems: Array.isArray(raw.rightItems) ? raw.rightItems.map(String) : [],
      matches: Array.isArray(raw.matches) ? raw.matches : [],
    };
  } else if (raw.type === 'fill' || raw.type === 'fill-blank') {
    candidate = {
      ...base,
      type: 'fill-blank',
      prompt: String(raw.prompt || ''),
      explanation: String(raw.explanation || ''),
      template: String(raw.template || ''),
      blanks: Array.isArray(raw.blanks) ? raw.blanks : [],
    };
  } else {
    return null;
  }
  const parsed = QuestionSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}

/**
 * PHASE 2 — real LLM generator proxy.
 * Calls an OpenAI-compatible Chat Completions endpoint with JSON mode.
 * Throws LLM_PROVIDER_NOT_CONFIGURED when no key; throws on transport/parse
 * failure so the route can fall back to the mock generator.
 */
export async function generateWithLLM(req: GenerateQuizRequest): Promise<QuizResponse> {
  if (config.llmProvider === 'none' || !config.llmApiKey) {
    throw new Error('LLM_PROVIDER_NOT_CONFIGURED');
  }
  const base = providerBase(config.llmProvider);
  const count = req.options?.questionCount ?? 7;
  const userPrompt = `Generate ${count} questions from this text:\n\n${req.content}`;
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.llmApiKey}`,
    },
    body: JSON.stringify({
      model: config.llmModel,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    }),
  });
  if (!res.ok) throw new Error(`LLM_HTTP_${res.status}`);
  const data = (await res.json()) as any;
  const content: string = data?.choices?.[0]?.message?.content ?? '{}';
  const parsed = JSON.parse(content);
  const questions = (Array.isArray(parsed.questions) ? parsed.questions : [])
    .map(mapQuestion)
    .filter((q: Question | null): q is Question => q !== null);
  if (questions.length === 0) throw new Error('LLM_EMPTY_QUESTIONS');
  logger.info({ provider: config.llmProvider, count: questions.length }, 'llm generated');
  return {
    id: uuidv4(),
    questions,
    generatedAt: new Date().toISOString(),
    generator: 'llm',
    model: config.llmModel,
  };
}
