import type { DailyPerformance, Exercise, WorkoutSet } from '@/domain/models';
import { getMuscleSignals, getSubstitutions, recommendWorkout } from '../engine';

const exercise = (id: string, name: string, muscleGroup: Exercise['muscleGroup']): Exercise => ({ id, name, muscleGroup, isCustom: false, isFavorite: false, isArchived: false });

describe('workout coach engine', () => {
  it('marks a muscle trained yesterday as recovering and an untouched group as untrained', () => {
    const sets: WorkoutSet[] = [{ id: 's', sessionId: 'x', exerciseId: 'bench', exerciseName: 'Bench', muscleGroup: 'Chest', setNumber: 1, kind: 'Working', weightKg: 80, reps: 8, createdAt: '2026-08-11T09:00:00.000Z' }];
    const signals = getMuscleSignals(sets, [], new Date(2026, 7, 12, 12));
    expect(signals.find((item) => item.muscleGroup === 'Chest')?.readiness).toBe('recovering');
    expect(signals.find((item) => item.muscleGroup === 'Back')?.readiness).toBe('untrained');
  });

  it('prefers a routine whose muscles are recovered and respects the selected duration', () => {
    const exercises = [exercise('bench', 'Bench press', 'Chest'), exercise('row', 'Cable row', 'Back'), exercise('curl', 'Cable curl', 'Biceps')];
    const performances: DailyPerformance[] = [{ id: 'p', exerciseId: 'bench', exerciseName: 'Bench press', muscleGroup: 'Chest', performedOn: '2026-08-11', weightKg: 80, reps: 8, note: '', createdAt: '', updatedAt: '' }];
    const result = recommendWorkout({
      templates: [{ id: 'push', name: 'Push', description: '', color: '', isBuiltIn: true, createdAt: '' }, { id: 'pull', name: 'Pull', description: '', color: '', isBuiltIn: true, createdAt: '' }],
      templateExercises: [
        { templateId: 'push', exerciseId: 'bench', exerciseName: 'Bench press', muscleGroup: 'Chest', position: 0 },
        { templateId: 'pull', exerciseId: 'row', exerciseName: 'Cable row', muscleGroup: 'Back', position: 0 },
        { templateId: 'pull', exerciseId: 'curl', exerciseName: 'Cable curl', muscleGroup: 'Biceps', position: 1 },
      ], exercises, workoutSets: [], performances, calories: [], water: [],
      targets: { calories: 2200, proteinG: 160, carbsG: 250, fatsG: 70, waterMl: 3000, deload: false }, plan: null, duration: 'express', now: new Date(2026, 7, 12, 12),
    });
    expect(result.template?.id).toBe('pull');
    expect(result.exerciseIds).toEqual(['row', 'curl']);
    expect(result.estimatedMinutes).toBe(25);
  });

  it('only offers movement swaps from the same muscle group', () => {
    const bench = exercise('bench', 'Bench', 'Chest');
    expect(getSubstitutions(bench, [bench, exercise('fly', 'Fly', 'Chest'), exercise('row', 'Row', 'Back')], [])).toEqual([exercise('fly', 'Fly', 'Chest')]);
  });
});
