import type { DailyPerformance, MuscleGroup, WorkoutSet } from '@/domain/models';

export function getWeekKey(date = new Date()): string {
  const copy = new Date(date); const day = copy.getDay() || 7;
  copy.setDate(copy.getDate() - day + 1);
  return copy.toISOString().slice(0, 10);
}

export function getWeeklyVolume(sets: WorkoutSet[], performances: DailyPerformance[]): { muscleGroup: MuscleGroup; sets: number; volumeKg: number }[] {
  const start = getWeekKey();
  const entries = sets.filter((item) => item.createdAt.slice(0, 10) >= start).map((item) => ({ muscleGroup: item.muscleGroup, weightKg: item.weightKg, reps: item.reps }));
  if (!entries.length) entries.push(...performances.filter((item) => item.performedOn >= start).map((item) => ({ muscleGroup: item.muscleGroup, weightKg: item.weightKg, reps: item.reps })));
  const totals = new Map<MuscleGroup, { sets: number; volumeKg: number }>();
  entries.forEach((item) => { const prior = totals.get(item.muscleGroup) ?? { sets: 0, volumeKg: 0 }; totals.set(item.muscleGroup, { sets: prior.sets + 1, volumeKg: prior.volumeKg + item.weightKg * item.reps }); });
  return [...totals.entries()].map(([muscleGroup, value]) => ({ muscleGroup, ...value })).sort((a, b) => b.sets - a.sets);
}

export function getOverloadSuggestion(item: DailyPerformance | undefined, deload: boolean): string {
  if (!item) return 'Log your first set to unlock a recommendation.';
  if (deload) return `Recovery week: keep it smooth at ${Math.max(0, item.weightKg * 0.8).toFixed(1)} kg × ${item.reps}.`;
  return item.reps >= 10 ? `You owned ${item.weightKg} kg × ${item.reps}. Try ${item.weightKg + 2.5} kg × 8 next.` : `Try ${item.weightKg} kg × ${item.reps + 1} next session.`;
}
