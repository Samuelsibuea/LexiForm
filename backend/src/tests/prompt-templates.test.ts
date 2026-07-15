import {
  buildSystemPrompt,
  buildTopicPrompt,
  buildExplanationPrompt,
} from '../lib/prompt-templates';

describe('prompt-templates', () => {
  it('buildSystemPrompt returns JSON shape rules', () => {
    const p = buildSystemPrompt();
    expect(p).toContain('multiple-choice');
    expect(p).toContain('true-false');
    expect(p).toContain('fill-blank');
  });

  it('buildTopicPrompt includes topic/difficulty/types', () => {
    const p = buildTopicPrompt('Photosynthesis', 'hard', 7, ['multiple-choice', 'fill-blank']);
    expect(p).toContain('Photosynthesis');
    expect(p).toContain('hard');
    expect(p).toContain('exactly 7');
    expect(p).toContain('multiple-choice, fill-blank');
    expect(p).toContain('edge cases');
  });

  it('buildTopicPrompt easy/medium guides differ', () => {
    const easy = buildTopicPrompt('X', 'easy', 3, ['multiple-choice']);
    const med = buildTopicPrompt('X', 'medium', 3, ['multiple-choice']);
    expect(easy).toContain('beginners');
    expect(med).toContain('intermediate');
  });

  it('buildExplanationPrompt embeds Q/A', () => {
    const p = buildExplanationPrompt('What is ATP?', 'energy', 'sugar');
    expect(p).toContain('What is ATP?');
    expect(p).toContain('energy');
    expect(p).toContain('sugar');
    expect(p).toContain('steps');
  });
});
