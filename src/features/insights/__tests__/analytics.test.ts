import type { DailyPerformance, WorkoutSet } from '@/domain/models';
import { getOverloadSuggestion, getWeeklyVolume } from '../analytics';

const performance: DailyPerformance = { id: 'p', exerciseId: 'bench', exerciseName: 'Bench', muscleGroup: 'Chest', performedOn: new Date().toISOString().slice(0, 10), weightKg: 80, reps: 8, note: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
const set: WorkoutSet = { id: 's', sessionId: 'session', exerciseId: 'bench', exerciseName: 'Bench', muscleGroup: 'Chest', setNumber: 1, kind: 'Working', weightKg: 80, reps: 8, createdAt: new Date().toISOString() };

describe('training insights', () => {
  it('maps working volume by muscle', () => {
    expect(getWeeklyVolume([set], []).find((item) => item.muscleGroup === 'Chest')).toEqual({ muscleGroup: 'Chest', sets: 1, volumeKg: 640 });
  });

  it('lightens the next target in deload mode', () => {
    expect(getOverloadSuggestion(performance, false)).toContain('9 next');
    expect(getOverloadSuggestion(performance, true)).toContain('64');
  });
});
