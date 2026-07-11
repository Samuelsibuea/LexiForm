import { generateMockQuiz } from '../lib/generator';
import { QuizResponseSchema } from '../quiz-types';

const SAMPLE =
  'Photosynthesis is the process by which plants convert sunlight into chemical energy. ' +
  'Mitochondria are the powerhouses of the cell and produce ATP. ' +
  'The water cycle describes evaporation, condensation, and precipitation. ' +
  'Newton formulated the laws of motion that govern classical mechanics. ' +
  'DNA carries the genetic instructions used in growth and reproduction.';

describe('mock generator', () => {
  it('produces deterministic content for the same input', () => {
    const a = generateMockQuiz({ content: SAMPLE, options: { questionCount: 7 } });
    const b = generateMockQuiz({ content: SAMPLE, options: { questionCount: 7 } });
    expect(JSON.stringify(a.questions.map((q) => q.prompt))).toEqual(
      JSON.stringify(b.questions.map((q) => q.prompt))
    );
  });

  it('respects questionCount', () => {
    const { questions } = generateMockQuiz({ content: SAMPLE, options: { questionCount: 5 } });
    expect(questions).toHaveLength(5);
  });

  it('emits only valid question types', () => {
    const { questions } = generateMockQuiz({
      content: SAMPLE,
      options: { questionCount: 12, typeRatios: { 'multiple-choice': 0.5, 'matcher': 0.25, 'fill-blank': 0.25 } },
    });
    const types = new Set(questions.map((q) => q.type));
    expect([...types].sort()).toEqual(['fill-blank', 'matcher', 'multiple-choice']);
  });

  it('outputs schema-valid questions (MCQ correctIndex in range)', () => {
    const { questions } = generateMockQuiz({ content: SAMPLE, options: { questionCount: 9 } });
    for (const q of questions) {
      if (q.type === 'multiple-choice') {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
      }
      if (q.type === 'matcher') {
        expect(q.matches.length).toBeGreaterThanOrEqual(1);
      }
      if (q.type === 'fill-blank') {
        expect(q.blanks[0].answer.length).toBeGreaterThan(0);
      }
    }
  });

  it('validates against QuizResponseSchema after wrapping', () => {
    const { questions } = generateMockQuiz({ content: SAMPLE, options: { questionCount: 4 } });
    const parsed = QuizResponseSchema.safeParse({
      id: '123e4567-e89b-12d3-a456-426614174000',
      questions,
      generatedAt: new Date().toISOString(),
      generator: 'mock',
    });
    expect(parsed.success).toBe(true);
  });
});
