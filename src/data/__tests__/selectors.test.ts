import type { DailyPerformance, Exercise } from '@/domain/models';
import { selectExerciseHistory, selectRecentExerciseIds, searchExercises } from '../selectors';

const exercises: Exercise[] = [
  { id: 'row', name: 'Barbell Row', muscleGroup: 'Back', isCustom: false, isFavorite: false, isArchived: false },
  { id: 'bench', name: 'Bench Press', muscleGroup: 'Chest', isCustom: false, isFavorite: true, isArchived: false },
  { id: 'curl', name: 'Hammer Curl', muscleGroup: 'Arms', isCustom: false, isFavorite: false, isArchived: false },
];

const basePerformance: DailyPerformance = {
  id: '1',
  exerciseId: 'bench',
  exerciseName: 'Bench Press',
  muscleGroup: 'Chest',
  performedOn: '2026-08-01',
  weightKg: 80,
  reps: 8,
  note: '',
  createdAt: '2026-08-01T10:00:00Z',
  updatedAt: '2026-08-01T10:00:00Z',
};

describe('data selectors', () => {
  it('matches exercise name and muscle group while keeping favorites first', () => {
    expect(searchExercises(exercises, 'b').map((item) => item.id)).toEqual(['bench', 'row']);
    expect(searchExercises(exercises, 'arms').map((item) => item.id)).toEqual(['curl']);
  });

  it('returns unique exercise ids in most-recent order', () => {
    const performances = [
      { ...basePerformance, id: '3', exerciseId: 'row', updatedAt: '2026-08-03T10:00:00Z' },
      { ...basePerformance, id: '2', updatedAt: '2026-08-02T10:00:00Z' },
      basePerformance,
    ];
    expect(selectRecentExerciseIds(performances)).toEqual(['row', 'bench']);
  });

  it('sorts one exercise history chronologically', () => {
    const history = selectExerciseHistory([
      { ...basePerformance, id: '2', performedOn: '2026-08-02' },
      basePerformance,
    ], 'bench');
    expect(history.map((item) => item.performedOn)).toEqual(['2026-08-01', '2026-08-02']);
  });
});
