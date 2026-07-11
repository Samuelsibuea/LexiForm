import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TrueFalse } from '../components/questions/TrueFalse';
import type { TrueFalseQuestion } from '../lib/types';

const mockQuestion: TrueFalseQuestion = {
  id: 'q2',
  type: 'true-false',
  prompt: 'The Earth is flat.',
  correctAnswer: false,
  explanation: 'The Earth is an oblate spheroid.',
};

describe('TrueFalse Component', () => {
  it('renders prompt and True/False buttons', () => {
    render(<TrueFalse question={mockQuestion} onAnswered={vi.fn()} />);

    expect(screen.getByText('The Earth is flat.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /true/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /false/i })).toBeInTheDocument();
  });

  it('calls onAnswered with true when correct (False) selected', async () => {
    const user = userEvent.setup();
    const onAnswered = vi.fn();
    render(<TrueFalse question={mockQuestion} onAnswered={onAnswered} />);

    await user.click(screen.getByRole('button', { name: /false/i }));

    expect(onAnswered).toHaveBeenCalledWith(true);
  });

  it('calls onAnswered with false when wrong (True) selected', async () => {
    const user = userEvent.setup();
    const onAnswered = vi.fn();
    render(<TrueFalse question={mockQuestion} onAnswered={onAnswered} />);

    await user.click(screen.getByRole('button', { name: /true/i }));

    expect(onAnswered).toHaveBeenCalledWith(false);
  });

  it('shows explanation after answering', async () => {
    const user = userEvent.setup();
    render(<TrueFalse question={mockQuestion} onAnswered={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /false/i }));

    expect(screen.getByText(/oblate spheroid/i)).toBeInTheDocument();
  });
});
