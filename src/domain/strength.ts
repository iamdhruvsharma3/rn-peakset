import type {
  PerformancePoint,
  PersonalRecords,
  RecordType,
  WeightUnit,
} from './models';
import { convertForDisplay, formatWeight } from './units';

export function calculateE1RM(weightKg: number, reps: number): number {
  return weightKg * (1 + reps / 30);
}

export function findPersonalRecords(history: PerformancePoint[]): PersonalRecords {
  const bestRepsByWeight: Record<number, number> = {};
  let maxWeightKg = 0;
  let maxE1RMKg = 0;

  history.forEach((entry) => {
    maxWeightKg = Math.max(maxWeightKg, entry.weightKg);
    maxE1RMKg = Math.max(maxE1RMKg, calculateE1RM(entry.weightKg, entry.reps));
    bestRepsByWeight[entry.weightKg] = Math.max(
      bestRepsByWeight[entry.weightKg] ?? 0,
      entry.reps,
    );
  });

  return { maxWeightKg, maxE1RMKg, bestRepsByWeight };
}

export function getRecordTypes(
  candidate: Pick<PerformancePoint, 'weightKg' | 'reps'>,
  history: PerformancePoint[],
): RecordType[] {
  if (history.length === 0) {
    return ['weight', 'repsAtWeight', 'estimatedStrength'];
  }

  const records = findPersonalRecords(history);
  const types: RecordType[] = [];
  if (candidate.weightKg > records.maxWeightKg) types.push('weight');
  const previousBestAtWeight = records.bestRepsByWeight[candidate.weightKg];
  if (previousBestAtWeight !== undefined && candidate.reps > previousBestAtWeight) {
    types.push('repsAtWeight');
  }
  if (calculateE1RM(candidate.weightKg, candidate.reps) > records.maxE1RMKg) {
    types.push('estimatedStrength');
  }
  return types;
}

export function comparePerformance(
  current: Pick<PerformancePoint, 'weightKg' | 'reps'>,
  previous: Pick<PerformancePoint, 'weightKg' | 'reps'> | null,
  unit: WeightUnit,
): string {
  if (!previous) return 'First result';

  const weightDelta = convertForDisplay(current.weightKg - previous.weightKg, unit);
  const repDelta = current.reps - previous.reps;
  const weightPart = weightDelta === 0
    ? 'same weight'
    : `${weightDelta > 0 ? '+' : ''}${formatWeight(weightDelta)} ${unit}`;
  const repPart = repDelta === 0
    ? 'same reps'
    : `${repDelta > 0 ? '+' : ''}${repDelta} rep${Math.abs(repDelta) === 1 ? '' : 's'}`;

  return `${weightPart} · ${repPart}`;
}
