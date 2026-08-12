import type { BodyMeasurement, RecommendationPlan, RecommendationProfile } from '@/domain/models';
import { buildRecommendationPlan, calculateBmi, getTrendSuggestion, getWeightTrend } from '../engine';

const profile: RecommendationProfile = { id: 'default', ageYears: 28, heightCm: 180, sexForEnergyEstimate: 'male', activityLevel: 'moderate', trainingDaysPerWeek: 4, dietStyle: '', needsClinicalReview: false, clinicianGuided: false, createdAt: 'now', updatedAt: 'now' };

describe('recommendation engine', () => {
  it('calculates BMI and a transparent gain plan', () => {
    expect(calculateBmi(81, 180)).toBeCloseTo(25, 1);
    const plan = buildRecommendationPlan(profile, 80, 'muscle_gain', 'conservative');
    expect(plan.maintenanceKcal).toBeGreaterThan(2_000);
    expect(plan.calorieTarget).toBeGreaterThan(plan.maintenanceKcal ?? 0);
    expect(plan.proteinTargetG).toBe(144);
  });

  it('waits for enough body-weight history before suggesting an adjustment', () => {
    const plan: RecommendationPlan = { id: 'plan', ...buildRecommendationPlan(profile, 80, 'fat_loss', 'standard'), isActive: true, createdAt: 'now' };
    expect(getTrendSuggestion(plan, [])).toMatchObject({ adjustmentKcal: 0 });
  });

  it('suggests only a small change after a stable two-week trend', () => {
    const plan: RecommendationPlan = { id: 'plan', ...buildRecommendationPlan(profile, 80, 'fat_loss', 'standard'), isActive: true, createdAt: 'now' };
    const measurements = Array.from({ length: 14 }, (_, index): BodyMeasurement => ({ id: String(index), measuredOn: `2026-08-${String(index + 1).padStart(2, '0')}`, bodyWeightKg: 80, waistCm: null, chestCm: null, armCm: null, thighCm: null, createdAt: 'now' }));
    expect(getWeightTrend(measurements)).toMatchObject({ weeklyChangeKg: 0, sampleSize: 14 });
    expect(getTrendSuggestion(plan, measurements)).toMatchObject({ adjustmentKcal: -100 });
  });
});
