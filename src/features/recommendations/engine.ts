import type {
  BodyMeasurement,
  RecommendationGoal,
  RecommendationPace,
  RecommendationPlan,
  RecommendationProfile,
} from '@/domain/models';

const ACTIVITY_MULTIPLIERS = { low: 1.2, light: 1.35, moderate: 1.5, high: 1.7 } as const;

export function calculateBmi(weightKg: number, heightCm: number): number {
  return weightKg / ((heightCm / 100) ** 2);
}

function calculateBmr(profile: RecommendationProfile, weightKg: number): number {
  const base = (10 * weightKg) + (6.25 * profile.heightCm) - (5 * profile.ageYears);
  if (profile.sexForEnergyEstimate === 'male') return base + 5;
  if (profile.sexForEnergyEstimate === 'female') return base - 161;
  return base - 78;
}

function calorieAdjustment(goal: RecommendationGoal, pace: RecommendationPace): number {
  if (goal === 'fat_loss') return pace === 'standard' ? -0.15 : -0.1;
  if (goal === 'muscle_gain') return pace === 'standard' ? 0.1 : 0.05;
  if (goal === 'weight_gain') return pace === 'standard' ? 0.15 : 0.1;
  return 0;
}

export function buildRecommendationPlan(
  profile: RecommendationProfile,
  weightKg: number,
  goal: Exclude<RecommendationGoal, 'clinician_guided'>,
  pace: RecommendationPace,
): Omit<RecommendationPlan, 'id' | 'createdAt' | 'isActive'> {
  const bmr = calculateBmr(profile, weightKg);
  const maintenance = Math.round(bmr * ACTIVITY_MULTIPLIERS[profile.activityLevel]);
  const calories = Math.max(1_200, Math.round(maintenance * (1 + calorieAdjustment(goal, pace)) / 25) * 25);
  const proteinPerKg = goal === 'fat_loss' ? 2 : 1.8;
  const protein = Math.max(60, Math.round(weightKg * proteinPerKg));
  const fats = Math.max(Math.round(weightKg * 0.7), Math.round((calories * 0.25) / 9));
  const carbs = Math.max(40, Math.round((calories - (protein * 4) - (fats * 9)) / 4));
  const baseWater = profile.sexForEnergyEstimate === 'female' ? 2_200 : profile.sexForEnergyEstimate === 'male' ? 3_000 : 2_600;
  const water = Math.round((baseWater + (profile.trainingDaysPerWeek * 150)) / 100) * 100;
  return { goal, pace, source: 'calculated', bmrKcal: Math.round(bmr), maintenanceKcal: maintenance, calorieTarget: calories, proteinTargetG: protein, carbsTargetG: carbs, fatsTargetG: fats, waterTargetMl: water };
}

export function getWeightTrend(measurements: BodyMeasurement[]): { latestKg: number | null; weeklyChangeKg: number | null; sampleSize: number } {
  const weights = measurements.filter((item) => item.bodyWeightKg !== null).map((item) => item.bodyWeightKg as number);
  if (!weights.length) return { latestKg: null, weeklyChangeKg: null, sampleSize: 0 };
  const latest = weights.slice(-7);
  const previous = weights.slice(-14, -7);
  const average = (items: number[]) => items.reduce((total, item) => total + item, 0) / items.length;
  return { latestKg: weights.at(-1) ?? null, weeklyChangeKg: previous.length >= 3 && latest.length >= 3 ? average(latest) - average(previous) : null, sampleSize: weights.length };
}

export function getTrendSuggestion(plan: RecommendationPlan, measurements: BodyMeasurement[]): { adjustmentKcal: number; rationale: string } {
  if (plan.source === 'clinician_guided') return { adjustmentKcal: 0, rationale: 'Clinician-guided plans stay manual. Track consistency here and follow your professional’s targets.' };
  const trend = getWeightTrend(measurements);
  if (trend.sampleSize < 6 || trend.weeklyChangeKg === null) return { adjustmentKcal: 0, rationale: 'Log at least six weigh-ins across two weeks before PeakSet suggests a change.' };
  if (plan.goal === 'fat_loss' && trend.weeklyChangeKg >= 0) return { adjustmentKcal: -100, rationale: 'Your two-week weight trend is holding steady. A small 100 kcal reduction is available if you want to continue your fat-loss goal.' };
  if ((plan.goal === 'muscle_gain' || plan.goal === 'weight_gain') && trend.weeklyChangeKg <= 0) return { adjustmentKcal: 100, rationale: 'Your two-week weight trend is holding steady. A small 100 kcal increase is available if you want to continue your gain goal.' };
  return { adjustmentKcal: 0, rationale: 'Your recent trend is compatible with the plan. Keep targets steady and review again next week.' };
}

export function labelForGoal(goal: RecommendationGoal): string {
  return { fat_loss: 'Lose fat', maintenance: 'Maintain / recomp', muscle_gain: 'Build muscle', weight_gain: 'Gain weight', clinician_guided: 'Clinician-guided' }[goal];
}
