describe('config bool + defaults', () => {
  function loadWithEnv(env: Record<string, string>) {
    const saved: Record<string, string | undefined> = {};
    for (const k of Object.keys(env)) {
      saved[k] = process.env[k];
      process.env[k] = env[k];
    }
    jest.resetModules();
    const mod = require('../config');
    for (const k of Object.keys(env)) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
    return mod.config;
  }

  it('empty string / default → falls back to defaults', () => {
    const c = loadWithEnv({
      PORT: '',
      USE_PERSISTENCE: '',
      QUIZ_TTL_DAYS: '',
      RATE_LIMIT_MAX: '',
      RATE_LIMIT_WINDOW_MS: '',
      LLM_PROVIDER: '',
      GEMINI_MODEL: '',
    });
    expect(c.usePersistence).toBe(false);
    expect(c.port).toBe(3000);
    expect(c.quizTtlDays).toBe(7);
    expect(c.rateLimitMax).toBe(30);
    expect(c.rateLimitWindowMs).toBe(60000);
    expect(c.llmProvider).toBe('none');
    expect(c.geminiModel).toBe('gemini-flash-lite-latest');
  });

  it('bool true / 1 + numeric overrides', () => {
    const c = loadWithEnv({
      USE_PERSISTENCE: 'true',
      QUIZ_TTL_DAYS: '14',
      RATE_LIMIT_MAX: '100',
      RATE_LIMIT_WINDOW_MS: '30000',
      PORT: '4000',
      LLM_PROVIDER: 'groq',
    });
    expect(c.usePersistence).toBe(true);
    expect(c.quizTtlDays).toBe(14);
    expect(c.rateLimitMax).toBe(100);
    expect(c.rateLimitWindowMs).toBe(30000);
    expect(c.port).toBe(4000);
    expect(c.llmProvider).toBe('groq');
  });

  it('bool false / 0 / non-true', () => {
    const c = loadWithEnv({ USE_PERSISTENCE: 'false', GEMINI_MODEL: 'gemini-1.5-pro' });
    expect(c.usePersistence).toBe(false);
    expect(c.geminiModel).toBe('gemini-1.5-pro');
  });
});
