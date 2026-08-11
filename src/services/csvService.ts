import type { DailyPerformance } from '@/domain/models';

function escapeCsv(value: string | number): string {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function createHistoryCsv(performances: DailyPerformance[]): string {
  const header = ['date', 'exercise', 'muscle_group', 'weight_kg', 'reps', 'estimated_1rm_kg', 'note'];
  const rows = [...performances]
    .sort((a, b) => a.performedOn.localeCompare(b.performedOn))
    .map((item) => [
      item.performedOn,
      item.exerciseName,
      item.muscleGroup,
      item.weightKg.toFixed(3).replace(/0+$/, '').replace(/\.$/, ''),
      item.reps,
      (item.weightKg * (1 + item.reps / 30)).toFixed(2),
      item.note,
    ].map(escapeCsv).join(','));
  return [header.join(','), ...rows].join('\n');
}
