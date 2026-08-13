import type {
  CalorieEntry,
  DailyPerformance,
  Exercise,
  MacroTargets,
  MuscleGroup,
  RecommendationPlan,
  WaterEntry,
  WorkoutSet,
  WorkoutTemplate,
  WorkoutTemplateExercise,
} from '@/domain/models';

export type WorkoutDuration = 'express' | 'standard' | 'full';
export type Readiness = 'ready' | 'recovering' | 'high_volume' | 'untrained';

export interface MuscleSignal {
  muscleGroup: MuscleGroup;
  weeklySets: number;
  daysSinceTraining: number | null;
  readiness: Readiness;
}

export interface WorkoutRecommendation {
  template: WorkoutTemplate | null;
  exerciseIds: string[];
  muscleGroups: MuscleGroup[];
  duration: WorkoutDuration;
  estimatedMinutes: number;
  title: string;
  reasons: string[];
  fuelPrompt: string;
}

const GROUPS: MuscleGroup[] = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Core', 'Full Body'];
const MINUTES: Record<WorkoutDuration, number> = { express: 25, standard: 45, full: 65 };
const EXERCISE_COUNTS: Record<WorkoutDuration, number> = { express: 3, standard: 5, full: 7 };

function localDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dayNumber(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  return Math.floor(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12).getTime() / 86_400_000);
}

export function getMuscleSignals(
  workoutSets: WorkoutSet[],
  performances: DailyPerformance[],
  now: Date = new Date(),
): MuscleSignal[] {
  const today = dayNumber(localDate(now)) ?? 0;
  const logged = [
    ...workoutSets.map((set) => ({ muscleGroup: set.muscleGroup, date: set.createdAt.slice(0, 10), sets: 1 })),
    ...performances.map((item) => ({ muscleGroup: item.muscleGroup, date: item.performedOn, sets: 1 })),
  ];

  return GROUPS.map((muscleGroup) => {
    const entries = logged.filter((entry) => entry.muscleGroup === muscleGroup);
    const dates = entries.map((entry) => dayNumber(entry.date)).filter((value): value is number => value !== null);
    const lastDate = dates.length ? Math.max(...dates) : null;
    const since = lastDate === null ? null : Math.max(0, today - lastDate);
    const weeklySets = entries.filter((entry) => {
      const day = dayNumber(entry.date);
      return day !== null && day >= today - 6 && day <= today;
    }).reduce((total, entry) => total + entry.sets, 0);
    const readiness: Readiness = since === null ? 'untrained'
      : since <= 1 ? 'recovering'
        : weeklySets >= 14 ? 'high_volume'
          : 'ready';
    return { muscleGroup, weeklySets, daysSinceTraining: since, readiness };
  });
}

function templateScore(items: WorkoutTemplateExercise[], signals: MuscleSignal[]): number {
  const seen = [...new Set(items.map((item) => item.muscleGroup))];
  return seen.reduce((score, group) => {
    const signal = signals.find((item) => item.muscleGroup === group);
    if (!signal) return score;
    if (signal.readiness === 'untrained') return score + 5;
    if (signal.readiness === 'ready') return score + 3;
    if (signal.readiness === 'high_volume') return score - 2;
    return score - 5;
  }, 0);
}

function buildFuelPrompt(
  plan: RecommendationPlan | null,
  targets: MacroTargets,
  calories: CalorieEntry[],
  water: WaterEntry[],
  duration: WorkoutDuration,
): string {
  const caloriesLogged = calories.reduce((total, item) => total + item.calories, 0);
  const proteinLogged = calories.reduce((total, item) => total + item.proteinG, 0);
  const waterLogged = water.reduce((total, item) => total + item.amountMl, 0);
  const calorieTarget = plan?.calorieTarget ?? targets.calories;
  const proteinTarget = plan?.proteinTargetG ?? targets.proteinG;
  if (duration !== 'express' && caloriesLogged < calorieTarget * 0.25) {
    return `Only ${caloriesLogged} kcal is logged so far. A small meal first, or choosing Express, may feel better today.`;
  }
  const proteinRemaining = Math.max(0, proteinTarget - proteinLogged);
  if (proteinRemaining >= 25) return `Plan a meal with about ${Math.round(proteinRemaining)} g protein remaining after training.`;
  const waterRemaining = Math.max(0, (plan?.waterTargetMl ?? targets.waterMl) - waterLogged);
  if (waterRemaining >= 500) return `Bring water—about ${Math.round(waterRemaining / 250) * 250} ml remains on today’s target.`;
  return 'Fuel and hydration are on track for this session.';
}

export function recommendWorkout(input: {
  templates: WorkoutTemplate[];
  templateExercises: WorkoutTemplateExercise[];
  exercises: Exercise[];
  workoutSets: WorkoutSet[];
  performances: DailyPerformance[];
  calories: CalorieEntry[];
  water: WaterEntry[];
  targets: MacroTargets;
  plan: RecommendationPlan | null;
  duration: WorkoutDuration;
  now?: Date;
}): WorkoutRecommendation {
  const signals = getMuscleSignals(input.workoutSets, input.performances, input.now);
  const ranked = input.templates
    .map((template) => ({ template, items: input.templateExercises.filter((item) => item.templateId === template.id) }))
    .filter((entry) => entry.items.length > 0)
    .sort((a, b) => templateScore(b.items, signals) - templateScore(a.items, signals));
  const best = ranked[0] ?? null;
  const limit = EXERCISE_COUNTS[input.duration];
  const selectedItems = best?.items.slice(0, limit) ?? [];
  const muscleGroups = [...new Set(selectedItems.map((item) => item.muscleGroup))];
  const readyGroups = signals.filter((item) => item.readiness === 'ready' || item.readiness === 'untrained').map((item) => item.muscleGroup);
  const fallbackExercises = input.exercises
    .filter((exercise) => readyGroups.includes(exercise.muscleGroup))
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name))
    .slice(0, limit);
  const chosenGroups = muscleGroups.length ? muscleGroups : [...new Set(fallbackExercises.map((item) => item.muscleGroup))];
  const name = best?.template.name ?? (chosenGroups.length ? `${chosenGroups[0]} focus` : 'Balanced session');
  const recovered = signals.filter((item) => chosenGroups.includes(item.muscleGroup) && item.readiness !== 'recovering');
  const reasons = [
    best ? `Uses your ${best.template.name} routine first.` : 'Built from movements in your library.',
    recovered.length ? `${recovered.map((item) => item.muscleGroup).join(' + ')} look ready for work.` : 'Keeps today light around recently trained muscles.',
  ];
  return {
    template: best?.template ?? null,
    exerciseIds: selectedItems.length ? selectedItems.map((item) => item.exerciseId) : fallbackExercises.map((item) => item.id),
    muscleGroups: chosenGroups,
    duration: input.duration,
    estimatedMinutes: MINUTES[input.duration],
    title: name,
    reasons,
    fuelPrompt: buildFuelPrompt(input.plan, input.targets, input.calories, input.water, input.duration),
  };
}

export function getSubstitutions(exercise: Exercise, exercises: Exercise[], excludedIds: string[]): Exercise[] {
  return exercises
    .filter((item) => item.id !== exercise.id && !excludedIds.includes(item.id) && item.muscleGroup === exercise.muscleGroup)
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name))
    .slice(0, 3);
}

export const WORKOUT_DURATION_LABELS: Record<WorkoutDuration, string> = {
  express: 'Express',
  standard: 'Standard',
  full: 'Full',
};
