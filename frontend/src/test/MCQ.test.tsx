import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MCQ } from '../components/questions/MCQ';
import type { MCQQuestion } from '../lib/types';

const mockQuestion: MCQQuestion = {
  id: 'q1',
  type: 'multiple-choice',
  prompt: 'What is the capital of France?',
  options: ['London', 'Paris', 'Berlin', 'Madrid'],
  correctIndex: 1,
  explanation: 'Paris has been the capital of France since the 10th century.',
};

describe('MCQ Component', () => {
  it('renders prompt and all options', () => {
    render(<MCQ question={mockQuestion} onAnswered={vi.fn()} />);

    expect(screen.getByText('What is the capital of France?')).toBeInTheDocument();
    expect(screen.getByText('London')).toBeInTheDocument();
    expect(screen.getByText('Paris')).toBeInTheDocument();
    expect(screen.getByText('Berlin')).toBeInTheDocument();
    expect(screen.getByText('Madrid')).toBeInTheDocument();
  });

  it('disables submit until an option is selected', () => {
    render(<MCQ question={mockQuestion} onAnswered={vi.fn()} />);

    const submitButton = screen.getByRole('button', { name: /submit/i });
    expect(submitButton).toBeDisabled();
  });

  it('enables submit after selecting an option', async () => {
    const user = userEvent.setup();
    render(<MCQ question={mockQuestion} onAnswered={vi.fn()} />);

    await user.click(screen.getByText('Paris'));

    const submitButton = screen.getByRole('button', { name: /submit/i });
    expect(submitButton).toBeEnabled();
  });

  it('calls onAnswered with true when correct answer selected', async () => {
    const user = userEvent.setup();
    const onAnswered = vi.fn();
    render(<MCQ question={mockQuestion} onAnswered={onAnswered} />);

    await user.click(screen.getByText('Paris'));
    await user.click(screen.getByRole('button', { name: /submit/i }));

    expect(onAnswered).toHaveBeenCalledWith(true);
  });

  it('calls onAnswered with false when wrong answer selected', async () => {
    const user = userEvent.setup();
    const onAnswered = vi.fn();
    render(<MCQ question={mockQuestion} onAnswered={onAnswered} />);

    await user.click(screen.getByText('London'));
    await user.click(screen.getByRole('button', { name: /submit/i }));

    expect(onAnswered).toHaveBeenCalledWith(false);
  });

  it('shows explanation after submission', async () => {
    const user = userEvent.setup();
    render(<MCQ question={mockQuestion} onAnswered={vi.fn()} />);

    await user.click(screen.getByText('Paris'));
    await user.click(screen.getByRole('button', { name: /submit/i }));

    expect(screen.getByText(/Paris has been the capital/i)).toBeInTheDocument();
  });

  it('disables option buttons in read-only mode', () => {
    render(<MCQ question={mockQuestion} onAnswered={vi.fn()} readOnly />);

    const radioButtons = screen.getAllByRole('radio');
    radioButtons.forEach((btn) => expect(btn).toBeDisabled());
  });
});
