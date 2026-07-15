import { config } from '../config';
import { generateWithLLM } from '../lib/llm';

const originalFetch = global.fetch;

const saved = {
  llmProvider: config.llmProvider,
  llmApiKey: config.llmApiKey,
  llmModel: config.llmModel,
};

afterEach(() => {
  config.llmProvider = saved.llmProvider;
  config.llmApiKey = saved.llmApiKey;
  config.llmModel = saved.llmModel;
  global.fetch = originalFetch;
});

describe('generateWithLLM', () => {
  it('throws LLM_PROVIDER_NOT_CONFIGURED when no key', async () => {
    config.llmProvider = 'none';
    config.llmApiKey = '';
    await expect(
      generateWithLLM({ content: 'hello world content enough' }),
    ).rejects.toThrow('LLM_PROVIDER_NOT_CONFIGURED');
  });

  it('maps mcq/matcher/fill + returns llm quiz (openai base)', async () => {
    config.llmProvider = 'openai';
    config.llmApiKey = 'sk-test';
    config.llmModel = 'gpt-4o-mini';

    const payload = {
      questions: [
        {
          type: 'mcq',
          prompt: 'Q1?',
          explanation: 'because',
          options: ['a', 'b', 'c', 'd'],
          correctIndex: 1,
        },
        {
          type: 'matcher',
          prompt: 'Match',
          explanation: 'pair',
          leftItems: ['L1', 'L2'],
          rightItems: ['R1', 'R2'],
          matches: [{ leftIndex: 0, rightIndex: 0 }],
        },
        {
          type: 'fill',
          prompt: 'Fill',
          explanation: 'blank',
          template: 'ATP is {0}',
          blanks: [{ index: 0, answer: 'energy' }],
        },
        { type: 'unknown', prompt: 'skip' },
      ],
    };

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify(payload) } }],
      }),
    }) as any;

    const quiz = await generateWithLLM({
      content: 'Photosynthesis converts light to chemical energy.',
      options: { questionCount: 3 },
    });
    expect(quiz.generator).toBe('llm');
    expect(quiz.questions.length).toBe(3);
    expect(quiz.model).toBe('gpt-4o-mini');
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toContain('api.openai.com');
  });

  it('uses groq base + HTTP error', async () => {
    config.llmProvider = 'groq';
    config.llmApiKey = 'gsk';
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 }) as any;
    await expect(
      generateWithLLM({ content: 'enough content for quiz generation here' }),
    ).rejects.toThrow('LLM_HTTP_500');
  });

  it('local provider uses LLM_BASE_URL env', async () => {
    process.env.LLM_BASE_URL = 'http://localhost:9999/v1';
    config.llmProvider = 'local';
    config.llmApiKey = 'local-key';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: JSON.stringify({ questions: [] }) } }],
      }),
    }) as any;
    await expect(
      generateWithLLM({ content: 'enough content for quiz generation here' }),
    ).rejects.toThrow('LLM_EMPTY_QUESTIONS');
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toContain('localhost:9999');
    delete process.env.LLM_BASE_URL;
  });

  it('default provider base when unknown provider string', async () => {
    config.llmProvider = 'custom-x';
    config.llmApiKey = 'k';
    delete process.env.LLM_BASE_URL;
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                questions: [
                  {
                    type: 'fill-blank',
                    prompt: 'P',
                    explanation: 'E',
                    template: '{0}',
                    blanks: [{ index: 0, answer: 'a' }],
                  },
                ],
              }),
            },
          },
        ],
      }),
    }) as any;
    const quiz = await generateWithLLM({
      content: 'enough content for quiz generation here',
    });
    expect(quiz.questions[0].type).toBe('fill-blank');
  });
});
