import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FillIn } from '../components/questions/FillIn';
import type { FillInQuestion } from '../lib/types';

const mockQuestion: FillInQuestion = {
  id: 'q3',
  type: 'fill-blank',
  prompt: 'What is the chemical symbol for gold?',
  template: 'The chemical symbol for gold is {0}.',
  blanks: [{ index: 0, answer: 'Au' }],
  explanation: 'Au comes from the Latin word "aurum".',
};

describe('FillIn Component', () => {
  it('renders template text', () => {
    render(<FillIn question={mockQuestion} onAnswered={vi.fn()} />);

    // Template is split into spans — check container text instead
    expect(screen.getAllByText(/chemical symbol for gold/i).length).toBeGreaterThan(0);
  });

  it('renders input field for blank', () => {
    render(<FillIn question={mockQuestion} onAnswered={vi.fn()} />);

    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('accepts correct answer and calls onAnswered with true', async () => {
    const user = userEvent.setup();
    const onAnswered = vi.fn();
    render(<FillIn question={mockQuestion} onAnswered={onAnswered} />);

    const input = screen.getByRole('textbox');
    await user.type(input, 'Au');
    await user.keyboard('{Enter}');

    // Wait for effect to fire
    await new Promise((r) => setTimeout(r, 50));

    expect(onAnswered).toHaveBeenCalledWith(true);
  });

  it('shows explanation after validation', async () => {
    const user = userEvent.setup();
    render(<FillIn question={mockQuestion} onAnswered={vi.fn()} />);

    const input = screen.getByRole('textbox');
    await user.type(input, 'Ag');
    await user.keyboard('{Enter}');

    expect(screen.getByText(/aurum/i)).toBeInTheDocument();
  });
});
