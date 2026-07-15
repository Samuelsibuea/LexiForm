import { recommendDifficulty, sm2 } from '../lib/adaptive';

describe('recommendDifficulty', () => {
  it('hard when score >= 0.8', () => {
    expect(recommendDifficulty(0.8).difficulty).toBe('hard');
    expect(recommendDifficulty(0.95).questionCount).toBe(12);
  });

  it('medium when 0.5 <= score < 0.8', () => {
    expect(recommendDifficulty(0.5).difficulty).toBe('medium');
    expect(recommendDifficulty(0.79).questionCount).toBe(8);
  });

  it('easy when score < 0.5', () => {
    expect(recommendDifficulty(0.49).difficulty).toBe('easy');
    expect(recommendDifficulty(0).typeRatios.mcq).toBe(0.7);
  });
});

describe('sm2', () => {
  it('quality 0 (Again) resets reps + lowers EF', () => {
    const r = sm2(0, 10, 5, 2.5);
    expect(r.interval).toBe(1);
    expect(r.repetitions).toBe(0);
    expect(r.easiness).toBeLessThan(2.5);
    expect(r.nextReview).toBeDefined();
  });

  it('quality 1 (Hard) maps to q=3 → still reset path (q<3 is only 0)', () => {
    // quality 1 → q=3 which is NOT < 3, so success path with EF update
    const r = sm2(1, 1, 0, 2.5);
    expect(r.repetitions).toBe(1);
    expect(r.interval).toBe(1);
  });

  it('quality 2 first rep → interval 1', () => {
    const r = sm2(2, 0, 0, 2.5);
    expect(r.repetitions).toBe(1);
    expect(r.interval).toBe(1);
  });

  it('quality 3 second rep → interval 6', () => {
    const r = sm2(3, 1, 1, 2.5);
    expect(r.repetitions).toBe(2);
    expect(r.interval).toBe(6);
  });

  it('quality 3 third+ rep → interval = round(prev * EF)', () => {
    const r = sm2(3, 6, 2, 2.5);
    expect(r.repetitions).toBe(3);
    expect(r.interval).toBe(Math.round(6 * r.easiness) || r.interval);
    expect(r.interval).toBeGreaterThanOrEqual(6);
  });

  it('EF floor is 1.3', () => {
    const r = sm2(0, 1, 0, 1.3);
    expect(r.easiness).toBeGreaterThanOrEqual(1.3);
  });
});
