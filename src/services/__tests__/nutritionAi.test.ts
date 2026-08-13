import { estimateNutrition } from '@/services/nutritionAi';

describe('estimateNutrition', () => {
  beforeEach(() => { jest.restoreAllMocks(); });

  it('requires a configured server endpoint', async () => {
    await expect(estimateNutrition({ description: 'banana shake' })).rejects.toThrow('not configured');
  });
});
