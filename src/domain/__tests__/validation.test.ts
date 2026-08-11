import { performanceInputSchema } from '../validation';

describe('performance input validation', () => {
  it('accepts a realistic top set', () => {
    expect(
      performanceInputSchema.parse({
        exerciseId: 'bench-press',
        weight: 100,
        reps: 6,
        unit: 'kg',
        note: '',
      }),
    ).toMatchObject({ weight: 100, reps: 6 });
  });

  it.each([
    { weight: 0, reps: 6 },
    { weight: -20, reps: 6 },
    { weight: 100, reps: 0 },
    { weight: 100, reps: 101 },
    { weight: Number.NaN, reps: 5 },
  ])('rejects invalid values: %o', ({ weight, reps }) => {
    const result = performanceInputSchema.safeParse({
      exerciseId: 'bench-press',
      weight,
      reps,
      unit: 'kg',
      note: '',
    });
    expect(result.success).toBe(false);
  });
});
