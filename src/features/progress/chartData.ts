import type { PerformancePoint, WeightUnit } from '@/domain/models';
import { calculateE1RM } from '@/domain/strength';
import { convertForDisplay } from '@/domain/units';

export type ProgressMetric = 'weight' | 'reps' | 'e1rm';
export type ProgressRange = '1M' | '3M' | '6M' | '1Y' | 'ALL';

export interface ChartDatum {
  value: number;
  date: string;
  label: string;
  weight: number;
  reps: number;
}

const RANGE_MONTHS: Record<Exclude<ProgressRange, 'ALL'>, number> = {
  '1M': 1,
  '3M': 3,
  '6M': 6,
  '1Y': 12,
};

export function filterByRange(
  history: PerformancePoint[],
  range: ProgressRange,
  now: Date = new Date(),
): PerformancePoint[] {
  if (range === 'ALL') return history;
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - RANGE_MONTHS[range]);
  const cutoffKey = cutoff.toISOString().slice(0, 10);
  return history.filter((item) => item.performedOn >= cutoffKey);
}

export function buildChartData(
  history: PerformancePoint[],
  metric: ProgressMetric,
  unit: WeightUnit,
): ChartDatum[] {
  return [...history]
    .sort((a, b) => a.performedOn.localeCompare(b.performedOn))
    .map((item) => {
      const displayWeight = convertForDisplay(item.weightKg, unit);
      const value = metric === 'weight'
        ? displayWeight
        : metric === 'reps'
          ? item.reps
          : convertForDisplay(calculateE1RM(item.weightKg, item.reps), unit);
      const [, month, day] = item.performedOn.split('-');
      return {
        value,
        date: item.performedOn,
        label: `${month}/${day}`,
        weight: displayWeight,
        reps: item.reps,
      };
    });
}
