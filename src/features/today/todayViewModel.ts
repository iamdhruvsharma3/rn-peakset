import type { DailyPerformance } from '@/domain/models';
import { calculateE1RM } from '@/domain/strength';

export function buildTodaySummary(performances: DailyPerformance[]) {
  return {
    topSets: performances.length,
    totalReps: performances.reduce((total, item) => total + item.reps, 0),
    strongestE1RMKg: Math.round(
      performances.reduce((best, item) => Math.max(best, calculateE1RM(item.weightKg, item.reps)), 0) * 10,
    ) / 10,
  };
}
