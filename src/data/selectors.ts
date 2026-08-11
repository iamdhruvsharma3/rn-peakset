import type { DailyPerformance, Exercise } from '@/domain/models';

export function searchExercises(exercises: Exercise[], query: string): Exercise[] {
  const normalized = query.trim().toLowerCase();
  return exercises
    .filter((exercise) => !normalized
      || exercise.name.toLowerCase().includes(normalized)
      || exercise.muscleGroup.toLowerCase().includes(normalized))
    .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name));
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
