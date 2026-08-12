import type { DailyPerformance, Exercise, MuscleGroup } from '@/domain/models';

export const MUSCLE_GROUP_ORDER: MuscleGroup[] = [
  'Chest',
  'Back',
  'Biceps',
  'Triceps',
  'Shoulders',
  'Legs',
  'Core',
  'Full Body',
];

export function searchExercises(exercises: Exercise[], query: string): Exercise[] {
  const normalized = query.trim().toLowerCase();
  return exercises
    .filter((exercise) => !normalized
      || exercise.name.toLowerCase().includes(normalized)
      || exercise.muscleGroup.toLowerCase().includes(normalized))
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name));
}

export function groupExercisesByMuscle(exercises: Exercise[]): { muscleGroup: MuscleGroup; exercises: Exercise[] }[] {
  const byGroup = new Map<MuscleGroup, Exercise[]>();
  exercises.forEach((exercise) => {
    const bucket = byGroup.get(exercise.muscleGroup) ?? [];
    bucket.push(exercise);
    byGroup.set(exercise.muscleGroup, bucket);
  });
  return MUSCLE_GROUP_ORDER
    .filter((muscleGroup) => byGroup.has(muscleGroup))
    .map((muscleGroup) => ({
      muscleGroup,
      exercises: [...(byGroup.get(muscleGroup) ?? [])].sort((a, b) =>
        Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name)),
    }));
}

export function groupPerformancesByMuscle(
  performances: DailyPerformance[],
): { muscleGroup: MuscleGroup; performances: DailyPerformance[] }[] {
  const byGroup = new Map<MuscleGroup, DailyPerformance[]>();
  performances.forEach((performance) => {
    const bucket = byGroup.get(performance.muscleGroup) ?? [];
    bucket.push(performance);
    byGroup.set(performance.muscleGroup, bucket);
  });
  return MUSCLE_GROUP_ORDER
    .filter((muscleGroup) => byGroup.has(muscleGroup))
    .map((muscleGroup) => ({
      muscleGroup,
      performances: byGroup.get(muscleGroup) ?? [],
    }));
}

export function selectRecentExerciseIds(performances: DailyPerformance[]): string[] {
  const sorted = [...performances].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return [...new Set(sorted.map((item) => item.exerciseId))];
}

export function selectExerciseHistory(
  performances: DailyPerformance[],
  exerciseId: string,
): DailyPerformance[] {
  return performances
    .filter((item) => item.exerciseId === exerciseId)
    .sort((a, b) => a.performedOn.localeCompare(b.performedOn));
}
