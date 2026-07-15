import { config } from '../config';

const originalFetch = global.fetch;

function mockGeminiText(text: string, status = 200, extra: any = {}) {
  return jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    text: async () => 'err-body',
    json: async () => ({
      candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }],
      usageMetadata: { totalTokenCount: 10 },
      ...extra,
    }),
  }) as any;
}

describe('gemini.service', () => {
  afterEach(() => {
    (config as any).geminiApiKey = '';
    (config as any).geminiModel = 'gemini-flash-lite-latest';
    global.fetch = originalFetch;
    jest.useRealTimers();
  });

  it('generateQuizFromTopic throws when not configured', async () => {
    (config as any).geminiApiKey = '';
    const { generateQuizFromTopic } = await import('../lib/gemini.service');
    await expect(
      generateQuizFromTopic({
        topic: 'Python',
        difficulty: 'easy',
        count: 2,
        questionTypes: ['multiple-choice'],
      }),
    ).rejects.toThrow('GEMINI_NOT_CONFIGURED');
  });

  it('generateExplanation throws when not configured', async () => {
    (config as any).geminiApiKey = '';
    const { generateExplanation } = await import('../lib/gemini.service');
    await expect(generateExplanation('q', 'a', 'b')).rejects.toThrow('GEMINI_NOT_CONFIGURED');
  });

  it('maps all question types + returns quiz', async () => {
    (config as any).geminiApiKey = 'gk';
    const body = {
      questions: [
        {
          type: 'multiple-choice',
          prompt: 'MCQ?',
          explanation: 'e',
          options: ['a', 'b', 'c', 'd'],
          correctIndex: 0,
        },
        {
          type: 'true-false',
          prompt: 'TF?',
          explanation: 'e',
          isCorrect: false,
        },
        {
          type: 'fill-blank',
          prompt: 'Fill?',
          explanation: 'e',
          template: 'x {0}',
          blanks: [{ index: 0, answer: 'y' }],
        },
        {
          type: 'matcher',
          prompt: 'Match',
          explanation: 'e',
          leftItems: ['A', 'B'],
          rightItems: ['1', '2'],
          matches: [{ leftIndex: 0, rightIndex: 1 }],
        },
        { type: 'weird', prompt: 'drop' },
      ],
    };
    global.fetch = mockGeminiText(JSON.stringify(body));
    const { generateQuizFromTopic } = await import('../lib/gemini.service');
    const quiz = await generateQuizFromTopic({
      topic: 'Biology',
      difficulty: 'medium',
      count: 4,
      questionTypes: ['multiple-choice', 'true-false', 'fill-blank'],
    });
    expect(quiz.generator).toBe('llm');
    expect(quiz.questions.length).toBe(4);
    const tf = quiz.questions.find((q) => q.type === 'multiple-choice' && q.prompt === 'TF?') as any;
    expect(tf.options).toEqual(['True', 'False']);
    expect(tf.correctIndex).toBe(1);
  });

  it('parses fenced JSON fallback', async () => {
    (config as any).geminiApiKey = 'gk';
    const q = {
      questions: [
        {
          type: 'mcq',
          prompt: 'P?',
          explanation: 'e',
          options: ['a', 'b', 'c', 'd'],
          correctIndex: 2,
        },
      ],
    };
    global.fetch = mockGeminiText('```json\n' + JSON.stringify(q) + '\n```');
    const { generateQuizFromTopic } = await import('../lib/gemini.service');
    const quiz = await generateQuizFromTopic({
      topic: 'Chem',
      difficulty: 'hard',
      count: 1,
      questionTypes: ['multiple-choice'],
    });
    expect(quiz.questions).toHaveLength(1);
  });

  it('throws GEMINI_INVALID_JSON on garbage', async () => {
    (config as any).geminiApiKey = 'gk';
    global.fetch = mockGeminiText('not-json-at-all');
    const { generateQuizFromTopic } = await import('../lib/gemini.service');
    await expect(
      generateQuizFromTopic({
        topic: 'X',
        difficulty: 'easy',
        count: 1,
        questionTypes: ['multiple-choice'],
      }),
    ).rejects.toThrow('GEMINI_INVALID_JSON');
  });

  it('throws on empty questions', async () => {
    (config as any).geminiApiKey = 'gk';
    global.fetch = mockGeminiText(JSON.stringify({ questions: [] }));
    const { generateQuizFromTopic } = await import('../lib/gemini.service');
    await expect(
      generateQuizFromTopic({
        topic: 'X',
        difficulty: 'easy',
        count: 1,
        questionTypes: ['multiple-choice'],
      }),
    ).rejects.toThrow('GEMINI_EMPTY_QUESTIONS');
  });

  it('handles blockReason + empty candidates + HTTP error', async () => {
    (config as any).geminiApiKey = 'gk';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ promptFeedback: { blockReason: 'SAFETY' } }),
    }) as any;
    const { generateQuizFromTopic } = await import('../lib/gemini.service');
    await expect(
      generateQuizFromTopic({
        topic: 'X',
        difficulty: 'easy',
        count: 1,
        questionTypes: ['multiple-choice'],
      }),
    ).rejects.toThrow(/GEMINI_BLOCKED/);

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ finishReason: 'MAX_TOKENS' }] }),
    }) as any;
    await expect(
      generateQuizFromTopic({
        topic: 'X',
        difficulty: 'easy',
        count: 1,
        questionTypes: ['multiple-choice'],
      }),
    ).rejects.toThrow(/GEMINI_EMPTY_RESPONSE/);

    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      text: async () => 'bad request body',
    }) as any;
    await expect(
      generateQuizFromTopic({
        topic: 'X',
        difficulty: 'easy',
        count: 1,
        questionTypes: ['multiple-choice'],
      }),
    ).rejects.toThrow(/GEMINI_HTTP_400/);
  });

  it('retries on 429 then succeeds', async () => {
    (config as any).geminiApiKey = 'gk';
    jest.useFakeTimers();
    const good = {
      questions: [
        {
          type: 'multiple-choice',
          prompt: 'ok?',
          explanation: 'e',
          options: ['a', 'b', 'c', 'd'],
          correctIndex: 0,
        },
      ],
    };
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 429, text: async () => 'rl' })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: JSON.stringify(good) }] } }],
        }),
      }) as any;

    const p = import('../lib/gemini.service').then(({ generateQuizFromTopic }) =>
      generateQuizFromTopic({
        topic: 'Retry',
        difficulty: 'easy',
        count: 1,
        questionTypes: ['multiple-choice'],
      }),
    );
    // advance backoff timers
    await jest.runAllTimersAsync();
    const quiz = await p;
    expect(quiz.questions).toHaveLength(1);
  });

  it('generateExplanation parses steps', async () => {
    (config as any).geminiApiKey = 'gk';
    global.fetch = mockGeminiText(
      JSON.stringify({ steps: ['s1', 's2'], summary: 'got it' }),
    );
    const { generateExplanation } = await import('../lib/gemini.service');
    const exp = await generateExplanation('Q?', 'right', 'wrong');
    expect(exp.steps).toEqual(['s1', 's2']);
    expect(exp.summary).toBe('got it');
  });

  it('drops questions failing schema validation', async () => {
    (config as any).geminiApiKey = 'gk';
    const q = {
      questions: [
        {
          type: 'multiple-choice',
          prompt: 'Bad?',
          explanation: 'e',
          options: ['only-one'], // fails min(2)
          correctIndex: 0,
        },
        {
          type: 'mcq',
          prompt: 'Good?',
          explanation: 'e',
          options: ['a', 'b', 'c', 'd'],
          correctIndex: 1,
        },
      ],
    };
    global.fetch = mockGeminiText(JSON.stringify(q));
    const { generateQuizFromTopic } = await import('../lib/gemini.service');
    const quiz = await generateQuizFromTopic({
      topic: 'X',
      difficulty: 'easy',
      count: 1,
      questionTypes: ['multiple-choice'],
    });
    expect(quiz.questions).toHaveLength(1);
  });
});
