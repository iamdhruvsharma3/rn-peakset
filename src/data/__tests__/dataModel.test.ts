import { MIGRATION_1, MIGRATION_3, MIGRATION_4, MIGRATION_5 } from '../migrations';
import { mapExerciseRow, mapPerformanceRow } from '../repositories';
import { SEED_EXERCISES } from '../seedExercises';

describe('local data model', () => {
  it('ships a useful, uniquely identified exercise catalogue', () => {
    const ids = SEED_EXERCISES.map((exercise) => exercise.id);
    expect(SEED_EXERCISES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SEED_EXERCISES).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'barbell-bench-press', muscleGroup: 'Chest' }),
        expect.objectContaining({ id: 'barbell-back-squat', muscleGroup: 'Legs' }),
        expect.objectContaining({ id: 'deadlift', muscleGroup: 'Back' }),
      ]),
    );
  });

  it('enforces one performance per exercise and day', () => {
    expect(MIGRATION_1).toContain('UNIQUE(exercise_id, performed_on)');
    expect(MIGRATION_1).toContain('PRAGMA journal_mode = WAL');
    expect(MIGRATION_1).toContain('PRAGMA foreign_keys = ON');
  });

  it('persists daily fuel, water, and supplement tracking', () => {
    expect(MIGRATION_3).toContain('CREATE TABLE IF NOT EXISTS calorie_entries');
    expect(MIGRATION_3).toContain('CREATE TABLE IF NOT EXISTS water_entries');
    expect(MIGRATION_3).toContain('CREATE TABLE IF NOT EXISTS supplements');
    expect(MIGRATION_3).toContain('PRIMARY KEY(supplement_id, logged_on)');
  });

  it('adds routines, multi-set sessions, measurements, and macro data', () => {
    expect(MIGRATION_4).toContain('ALTER TABLE calorie_entries ADD COLUMN carbs_g');
    expect(MIGRATION_4).toContain('CREATE TABLE IF NOT EXISTS workout_templates');
    expect(MIGRATION_4).toContain('CREATE TABLE IF NOT EXISTS workout_sets');
    expect(MIGRATION_4).toContain("kind IN ('Warm-up', 'Working', 'Back-off')");
    expect(MIGRATION_4).toContain('CREATE TABLE IF NOT EXISTS body_measurements');
    expect(MIGRATION_4).toContain('CREATE TABLE IF NOT EXISTS progress_photos');
  });

  it('persists the recommendation profile, versioned plans, and check-ins locally', () => {
    expect(MIGRATION_5).toContain('CREATE TABLE IF NOT EXISTS recommendation_profile');
    expect(MIGRATION_5).toContain('CREATE TABLE IF NOT EXISTS recommendation_plans');
    expect(MIGRATION_5).toContain('CREATE TABLE IF NOT EXISTS recommendation_checkins');
    expect(MIGRATION_5).toContain("goal IN ('fat_loss', 'maintenance', 'muscle_gain', 'weight_gain', 'clinician_guided')");
  });

  it('maps SQLite flags and snake-case columns to domain models', () => {
    expect(
      mapExerciseRow({
        id: 'bench',
        name: 'Bench Press',
        muscle_group: 'Chest',
        is_custom: 0,
        is_favorite: 1,
        is_archived: 0,
      }),
    ).toEqual({
      id: 'bench',
      name: 'Bench Press',
      muscleGroup: 'Chest',
      isCustom: false,
      isFavorite: true,
      isArchived: false,
    });

    expect(
      mapPerformanceRow({
        id: 'p1',
        exercise_id: 'bench',
        exercise_name: 'Bench Press',
        muscle_group: 'Chest',
        performed_on: '2026-08-07',
        weight_kg: 100,
        reps: 5,
        note: '',
        created_at: 'now',
        updated_at: 'now',
      }),
    ).toMatchObject({
      exerciseId: 'bench',
      exerciseName: 'Bench Press',
      performedOn: '2026-08-07',
      weightKg: 100,
      reps: 5,
    });
  });
});
