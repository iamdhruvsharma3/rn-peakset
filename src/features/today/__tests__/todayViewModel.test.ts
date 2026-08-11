import type { DailyPerformance } from '@/domain/models';
import { buildTodaySummary } from '../todayViewModel';

const item = (overrides: Partial<DailyPerformance> = {}): DailyPerformance => ({
  id: 'p1', exerciseId: 'bench', exerciseName: 'Bench Press', muscleGroup: 'Chest',
  performedOn: '2026-08-07', weightKg: 100, reps: 5, note: '',
  createdAt: '2026-08-07T10:00:00Z', updatedAt: '2026-08-07T10:00:00Z', ...overrides,
});

describe('Today summary', () => {
  it('summarizes top sets, working reps, and strongest estimate', () => {
    expect(buildTodaySummary([
      item(),
      item({ id: 'p2', exerciseId: 'squat', weightKg: 140, reps: 3 }),
    ])).toEqual({ topSets: 2, totalReps: 8, strongestE1RMKg: 154 });
  });

  it('returns an empty summary without special cases in the screen', () => {
    expect(buildTodaySummary([])).toEqual({ topSets: 0, totalReps: 0, strongestE1RMKg: 0 });
  });
});
