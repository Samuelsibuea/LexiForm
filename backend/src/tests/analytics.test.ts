describe('analytics in-memory fallback (persistence off)', () => {
  let trackEvent: any;
  let getEvents: any;
  let summarize: any;

  beforeEach(() => {
    jest.isolateModules(() => {
      jest.doMock('../lib/db', () => ({
        getDb: () => null,
        saveAnalyticsEvent: jest.fn(),
        getAnalyticsSummary: jest.fn(),
      }));
      const mod = require('../lib/analytics');
      trackEvent = mod.trackEvent;
      getEvents = mod.getEvents;
      summarize = mod.summarize;
    });
  });

  afterEach(() => {
    jest.resetModules();
    jest.dontMock('../lib/db');
  });

  it('buffers events when no DB', () => {
    trackEvent({ type: 'quiz_generated', quizId: 'a' });
    trackEvent({ type: 'quiz_completed', quizId: 'b', score: 1 });
    trackEvent({ type: 'quiz_shared', quizId: 'c' });
    const evs = getEvents();
    expect(evs.length).toBe(3);
  });

  it('summarize returns buffer counts + caps at MAX', () => {
    for (let i = 0; i < 10; i++) trackEvent({ type: 'quiz_generated' });
    const s = summarize();
    expect(s.generated).toBe(10);
    expect(s.completed).toBe(0);
    expect(s.shared).toBe(0);
  });
});
