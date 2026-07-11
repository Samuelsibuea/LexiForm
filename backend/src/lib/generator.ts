import { v4 as uuidv4 } from 'uuid';
import { Question, QuestionType, GenerateQuizRequest } from '../quiz-types';

/** Split raw text into sentences, filtering very short fragments. */
function extractSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.split(' ').length >= 4);
}

/** Candidate "keywords": alphabetic words length >= 4, lowercased, unique. */
function keywords(sentence: string): string[] {
  const seen = new Set<string>();
  for (const w of sentence.split(/\s+/)) {
    const clean = w.replace(/[^A-Za-z]/g, '');
    if (clean.length >= 4) seen.add(clean.toLowerCase());
  }
  return [...seen];
}

/** Build a deterministic type plan from ratios. */
function buildTypePlan(count: number, ratios?: Partial<Record<QuestionType, number>>): QuestionType[] {
  const types: QuestionType[] = ['multiple-choice', 'matcher', 'fill-blank'];
  const norm: Record<string, number> = { 'multiple-choice': 0.5, 'matcher': 0.25, 'fill-blank': 0.25 };
  if (ratios) {
    let sum = 0;
    for (const t of types) sum += ratios[t] ?? 0;
    if (sum > 0) {
      for (const t of types) norm[t] = (ratios[t] ?? 0) / sum;
    }
  }
  const plan: QuestionType[] = [];
  for (let i = 0; i < count; i++) {
    const r = (i + 0.5) / count;
    let acc = 0;
    let chosen: QuestionType = 'multiple-choice';
    for (const t of types) {
      acc += norm[t];
      if (r <= acc) {
        chosen = t;
        break;
      }
    }
    plan.push(chosen);
  }
  return plan;
}

function makeMCQ(sentences: string[], pool: string[], idx: number): Question {
  const sentence = sentences[idx % sentences.length] || 'The quick brown fox jumps over the lazy dog.';
  const kws = keywords(sentence);
  const target = kws.length ? kws[idx % kws.length] : 'example';
  const prompt = sentence.replace(new RegExp(`\\b${target}\\b`, 'i'), '_____');
  const distractors = pool.filter((w) => w !== target).slice(0, 3);
  const options = [target, ...distractors];
  while (options.length < 4) options.push(`option${options.length}`);
  return {
    type: 'multiple-choice',
    id: uuidv4(),
    prompt,
    explanation: `The correct answer is "${target}".`,
    options,
    correctIndex: 0,
  };
}

function makeFill(sentences: string[], idx: number): Question {
  const sentence = sentences[idx % sentences.length] || 'Water boils at one hundred degrees Celsius.';
  const kws = keywords(sentence);
  const target = kws.length ? kws[idx % kws.length] : 'answer';
  const template = sentence.replace(new RegExp(`\\b${target}\\b`, 'i'), '{0}');
  return {
    type: 'fill-blank',
    id: uuidv4(),
    prompt: 'Fill in the blank to complete the sentence.',
    explanation: `The missing word is "${target}".`,
    template,
    blanks: [{ index: 0, answer: target }],
  };
}

function makeMatcher(sentences: string[], idx: number): Question {
  const a = sentences[(idx * 2) % sentences.length] || 'Photosynthesis converts light to energy.';
  const b = sentences[(idx * 2 + 1) % sentences.length] || 'Mitochondria produce cellular ATP.';
  const left = keywords(a).slice(0, 3);
  const right = keywords(b).slice(0, 3);
  const n = Math.min(left.length, right.length, 3) || 1;
  const matches = [];
  for (let i = 0; i < n; i++) matches.push({ leftIndex: i, rightIndex: i });
  return {
    type: 'matcher',
    id: uuidv4(),
    prompt: 'Match each term with its related concept.',
    explanation: 'Each left term pairs with the same-indexed right concept.',
    leftItems: left.length ? left : ['termA', 'termB', 'termC'],
    rightItems: right.length ? right : ['conceptA', 'conceptB', 'conceptC'],
    matches,
  };
}

/**
 * Deterministic mock generator. Same input (and options) always yields the
 * same question *content* (ids are random uuid v4, allowed by contract).
 */
export function generateMockQuiz(req: GenerateQuizRequest): { questions: Question[] } {
  const content = req.content;
  const opts: { questionCount?: number; typeRatios?: Partial<Record<QuestionType, number>>; generator?: 'mock' | 'llm' } =
    req.options ?? {};
  const count = opts.questionCount ?? 7;
  const sentences = extractSentences(content);
  const pool = [...new Set(sentences.flatMap(keywords))].filter((w) => w.length >= 4);

  const plan = buildTypePlan(count, opts.typeRatios);
  const questions: Question[] = plan.map((type, i) => {
    if (type === 'multiple-choice') return makeMCQ(sentences, pool, i);
    if (type === 'fill-blank') return makeFill(sentences, i);
    return makeMatcher(sentences, i);
  });

  return { questions };
}
