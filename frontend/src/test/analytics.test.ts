import { describe, it, expect } from 'vitest';
import { trackEvent } from '../lib/analytics';

describe('trackEvent', () => {
  it('does not throw in development', () => {
    expect(() => trackEvent('quiz_generated', { question_count: 5 })).not.toThrow();
  });

  it('does not throw without properties', () => {
    expect(() => trackEvent('quiz_started')).not.toThrow();
  });
});
