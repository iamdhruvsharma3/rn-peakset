import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  CalorieEntry,
  DailyPerformance,
  Exercise,
  MuscleGroup,
  PerformancePoint,
  Supplement,
  SupplementLog,
  WaterEntry,
} from '@/domain/models';
import { SEED_EXERCISES } from './seedExercises';
import { runDatabaseTransaction } from './transactions';

export interface ExerciseRow {
  id: string;
  name: string;
  muscle_group: string;
  is_custom: number;
  is_favorite: number;
  is_archived: number;
}

export interface PerformanceRow {
  id: string;
  exercise_id: string;
  exercise_name: string;
  muscle_group: string;
  performed_on: string;
  weight_kg: number;
  reps: number;
  note: string;
  created_at: string;
  updated_at: string;
}

interface CalorieEntryRow {
  id: string;
  logged_on: string;
  name: string;
  calories: number;
  protein_g: number;
  created_at: string;
}

interface WaterEntryRow {
  id: string;
  logged_on: string;
  amount_ml: number;
  created_at: string;
}

interface SupplementRow {
  id: string;
  name: string;
  dosage: string;
  is_custom: number;
  is_archived: number;
  created_at: string;
}

interface SupplementLogRow {
  supplement_id: string;
  logged_on: string;
  taken_at: string;
}

export function mapExerciseRow(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: row.name,
    muscleGroup: row.muscle_group as MuscleGroup,
    isCustom: row.is_custom === 1,
    isFavorite: row.is_favorite === 1,
    isArchived: row.is_archived === 1,
  };
}

export function mapPerformanceRow(row: PerformanceRow): DailyPerformance {
  return {
    id: row.id,
    exerciseId: row.exercise_id,
    exerciseName: row.exercise_name,
    muscleGroup: row.muscle_group as MuscleGroup,
    performedOn: row.performed_on,
    weightKg: row.weight_kg,
    reps: row.reps,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapCalorieEntryRow(row: CalorieEntryRow): CalorieEntry {
  return {
    id: row.id,
    loggedOn: row.logged_on,
    name: row.name,
    calories: row.calories,
    proteinG: row.protein_g,
    createdAt: row.created_at,
  };
}

export function mapWaterEntryRow(row: WaterEntryRow): WaterEntry {
  return {
    id: row.id,
    loggedOn: row.logged_on,
    amountMl: row.amount_ml,
    createdAt: row.created_at,
  };
}

export function mapSupplementRow(row: SupplementRow): Supplement {
  return {
    id: row.id,
    name: row.name,
    dosage: row.dosage,
    isCustom: row.is_custom === 1,
    isArchived: row.is_archived === 1,
    createdAt: row.created_at,
  };
}

export function mapSupplementLogRow(row: SupplementLogRow): SupplementLog {
  return {
    supplementId: row.supplement_id,
    loggedOn: row.logged_on,
    takenAt: row.taken_at,
  };
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function seedExerciseCatalogue(db: SQLiteDatabase): Promise<void> {
  const now = new Date().toISOString();
  await runDatabaseTransaction(db, async (txn) => {
    for (const exercise of SEED_EXERCISES) {
      await txn.runAsync(
        `INSERT OR IGNORE INTO exercises
          (id, name, muscle_group, is_custom, is_favorite, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, 0, 0, 0, ?, ?)`,
        exercise.id,
        exercise.name,
        exercise.muscleGroup,
        now,
        now,
      );
    }
  });
}

const DEFAULT_SUPPLEMENTS = [
  { id: 'supp-creatine', name: 'Creatine', dosage: '5 g' },
  { id: 'supp-protein', name: 'Protein', dosage: '1 serving' },
  { id: 'supp-multivitamin', name: 'Multivitamin', dosage: '1 serving' },
];

export async function seedSupplementCatalogue(db: SQLiteDatabase): Promise<void> {
  const now = new Date().toISOString();
  await runDatabaseTransaction(db, async (txn) => {
    for (const supplement of DEFAULT_SUPPLEMENTS) {
      await txn.runAsync(
        `INSERT OR IGNORE INTO supplements
          (id, name, dosage, is_custom, is_archived, created_at)
         VALUES (?, ?, ?, 0, 0, ?)`,
        supplement.id,
        supplement.name,
        supplement.dosage,
        now,
      );
    }
  });
}

export async function listCalorieEntriesForDate(
  db: SQLiteDatabase,
  dateKey: string,
): Promise<CalorieEntry[]> {
  const rows = await db.getAllAsync<CalorieEntryRow>(
    `SELECT id, logged_on, name, calories, protein_g, created_at
     FROM calorie_entries
     WHERE logged_on = ?
     ORDER BY created_at DESC`,
    dateKey,
  );
  return rows.map(mapCalorieEntryRow);
}

export async function listAllCalorieEntries(db: SQLiteDatabase): Promise<CalorieEntry[]> {
  const rows = await db.getAllAsync<CalorieEntryRow>(
    `SELECT id, logged_on, name, calories, protein_g, created_at
     FROM calorie_entries
     ORDER BY logged_on ASC, created_at ASC`,
  );
  return rows.map(mapCalorieEntryRow);
}

export async function addCalorieEntry(
  db: SQLiteDatabase,
  input: { loggedOn: string; name: string; calories: number; proteinG?: number },
): Promise<void> {
  await db.runAsync(
    `INSERT INTO calorie_entries (id, logged_on, name, calories, protein_g, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    createId('meal'),
    input.loggedOn,
    input.name.trim(),
    Math.round(input.calories),
    input.proteinG ?? 0,
    new Date().toISOString(),
  );
}

export async function deleteCalorieEntry(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM calorie_entries WHERE id = ?', id);
}

export async function listWaterEntriesForDate(
  db: SQLiteDatabase,
  dateKey: string,
): Promise<WaterEntry[]> {
  const rows = await db.getAllAsync<WaterEntryRow>(
    `SELECT id, logged_on, amount_ml, created_at
     FROM water_entries
     WHERE logged_on = ?
     ORDER BY created_at DESC`,
    dateKey,
  );
  return rows.map(mapWaterEntryRow);
}

export async function listAllWaterEntries(db: SQLiteDatabase): Promise<WaterEntry[]> {
  const rows = await db.getAllAsync<WaterEntryRow>(
    `SELECT id, logged_on, amount_ml, created_at
     FROM water_entries
     ORDER BY logged_on ASC, created_at ASC`,
  );
  return rows.map(mapWaterEntryRow);
}

export async function addWaterEntry(
  db: SQLiteDatabase,
  input: { loggedOn: string; amountMl: number },
): Promise<void> {
  await db.runAsync(
    'INSERT INTO water_entries (id, logged_on, amount_ml, created_at) VALUES (?, ?, ?, ?)',
    createId('water'),
    input.loggedOn,
    Math.round(input.amountMl),
    new Date().toISOString(),
  );
}

export async function deleteWaterEntry(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM water_entries WHERE id = ?', id);
}

export async function listSupplements(db: SQLiteDatabase): Promise<Supplement[]> {
  const rows = await db.getAllAsync<SupplementRow>(
    `SELECT id, name, dosage, is_custom, is_archived, created_at
     FROM supplements
     WHERE is_archived = 0
     ORDER BY is_custom ASC, name COLLATE NOCASE ASC`,
  );
  return rows.map(mapSupplementRow);
}

export async function listAllSupplementsIncludingArchived(db: SQLiteDatabase): Promise<Supplement[]> {
  const rows = await db.getAllAsync<SupplementRow>(
    `SELECT id, name, dosage, is_custom, is_archived, created_at
     FROM supplements
     ORDER BY is_custom ASC, name COLLATE NOCASE ASC`,
  );
  return rows.map(mapSupplementRow);
}

export async function listSupplementLogsForDate(
  db: SQLiteDatabase,
  dateKey: string,
): Promise<SupplementLog[]> {
  const rows = await db.getAllAsync<SupplementLogRow>(
    `SELECT supplement_id, logged_on, taken_at
     FROM supplement_logs
     WHERE logged_on = ?`,
    dateKey,
  );
  return rows.map(mapSupplementLogRow);
}

export async function listAllSupplementLogs(db: SQLiteDatabase): Promise<SupplementLog[]> {
  const rows = await db.getAllAsync<SupplementLogRow>(
    `SELECT supplement_id, logged_on, taken_at
     FROM supplement_logs
     ORDER BY logged_on ASC, taken_at ASC`,
  );
  return rows.map(mapSupplementLogRow);
}

export async function createSupplement(
  db: SQLiteDatabase,
  input: { name: string; dosage?: string },
): Promise<void> {
  await db.runAsync(
    `INSERT INTO supplements (id, name, dosage, is_custom, is_archived, created_at)
     VALUES (?, ?, ?, 1, 0, ?)`,
    createId('supp'),
    input.name.trim(),
    input.dosage?.trim() ?? '',
    new Date().toISOString(),
  );
}

export async function toggleSupplementForDate(
  db: SQLiteDatabase,
  supplementId: string,
  dateKey: string,
): Promise<void> {
  const existing = await db.getFirstAsync<{ supplement_id: string }>(
    'SELECT supplement_id FROM supplement_logs WHERE supplement_id = ? AND logged_on = ?',
    supplementId,
    dateKey,
  );
  if (existing) {
    await db.runAsync(
      'DELETE FROM supplement_logs WHERE supplement_id = ? AND logged_on = ?',
      supplementId,
      dateKey,
    );
    return;
  }
  await db.runAsync(
    'INSERT INTO supplement_logs (supplement_id, logged_on, taken_at) VALUES (?, ?, ?)',
    supplementId,
    dateKey,
    new Date().toISOString(),
  );
}

export async function archiveSupplement(db: SQLiteDatabase, supplementId: string): Promise<void> {
  await db.runAsync(
    'UPDATE supplements SET is_archived = 1 WHERE id = ? AND is_custom = 1',
    supplementId,
  );
}

export async function listExercises(db: SQLiteDatabase): Promise<Exercise[]> {
  const rows = await db.getAllAsync<ExerciseRow>(`
    SELECT id, name, muscle_group, is_custom, is_favorite, is_archived
    FROM exercises
    WHERE is_archived = 0
    ORDER BY is_favorite DESC, name COLLATE NOCASE ASC
  `);
  return rows.map(mapExerciseRow);
}

export async function listAllExercisesIncludingArchived(db: SQLiteDatabase): Promise<Exercise[]> {
  const rows = await db.getAllAsync<ExerciseRow>(`
    SELECT id, name, muscle_group, is_custom, is_favorite, is_archived
    FROM exercises
    ORDER BY is_favorite DESC, name COLLATE NOCASE ASC
  `);
  return rows.map(mapExerciseRow);
}

export async function createCustomExercise(
  db: SQLiteDatabase,
  name: string,
  muscleGroup: MuscleGroup,
): Promise<Exercise> {
  const id = createId('custom');
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO exercises
      (id, name, muscle_group, is_custom, is_favorite, is_archived, created_at, updated_at)
     VALUES (?, ?, ?, 1, 1, 0, ?, ?)`,
    id,
    name.trim(),
    muscleGroup,
    now,
    now,
  );
  return {
    id,
    name: name.trim(),
    muscleGroup,
    isCustom: true,
    isFavorite: true,
    isArchived: false,
  };
}

export async function toggleExerciseFavorite(
  db: SQLiteDatabase,
  exerciseId: string,
): Promise<void> {
  await db.runAsync(
    `UPDATE exercises
     SET is_favorite = CASE is_favorite WHEN 1 THEN 0 ELSE 1 END, updated_at = ?
     WHERE id = ?`,
    new Date().toISOString(),
    exerciseId,
  );
}

export async function archiveExercise(db: SQLiteDatabase, exerciseId: string): Promise<void> {
  await db.runAsync(
    'UPDATE exercises SET is_archived = 1, updated_at = ? WHERE id = ? AND is_custom = 1',
    new Date().toISOString(),
    exerciseId,
  );
}

const PERFORMANCE_SELECT = `
  SELECT p.id, p.exercise_id, e.name AS exercise_name, e.muscle_group,
         p.performed_on, p.weight_kg, p.reps, p.note, p.created_at, p.updated_at
  FROM daily_performances p
  JOIN exercises e ON e.id = p.exercise_id
`;

export async function listPerformancesForDate(
  db: SQLiteDatabase,
  dateKey: string,
): Promise<DailyPerformance[]> {
  const rows = await db.getAllAsync<PerformanceRow>(
    `${PERFORMANCE_SELECT}
     WHERE p.performed_on = ?
     ORDER BY p.updated_at DESC`,
    dateKey,
  );
  return rows.map(mapPerformanceRow);
}

export async function listAllPerformances(db: SQLiteDatabase): Promise<DailyPerformance[]> {
  const rows = await db.getAllAsync<PerformanceRow>(
    `${PERFORMANCE_SELECT}
     ORDER BY p.performed_on DESC, p.updated_at DESC`,
  );
  return rows.map(mapPerformanceRow);
}

export async function getExerciseHistory(
  db: SQLiteDatabase,
  exerciseId: string,
): Promise<DailyPerformance[]> {
  const rows = await db.getAllAsync<PerformanceRow>(
    `${PERFORMANCE_SELECT}
     WHERE p.exercise_id = ?
     ORDER BY p.performed_on ASC`,
    exerciseId,
  );
  return rows.map(mapPerformanceRow);
}

export async function getPreviousPerformance(
  db: SQLiteDatabase,
  exerciseId: string,
  beforeDate: string,
): Promise<DailyPerformance | null> {
  const row = await db.getFirstAsync<PerformanceRow>(
    `${PERFORMANCE_SELECT}
     WHERE p.exercise_id = ? AND p.performed_on < ?
     ORDER BY p.performed_on DESC
     LIMIT 1`,
    exerciseId,
    beforeDate,
  );
  return row ? mapPerformanceRow(row) : null;
}

export async function getPerformanceForDate(
  db: SQLiteDatabase,
  exerciseId: string,
  dateKey: string,
): Promise<DailyPerformance | null> {
  const row = await db.getFirstAsync<PerformanceRow>(
    `${PERFORMANCE_SELECT}
     WHERE p.exercise_id = ? AND p.performed_on = ?
     LIMIT 1`,
    exerciseId,
    dateKey,
  );
  return row ? mapPerformanceRow(row) : null;
}

export async function upsertPerformance(
  db: SQLiteDatabase,
  input: {
    exerciseId: string;
    performedOn: string;
    weightKg: number;
    reps: number;
    note?: string;
  },
): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO daily_performances
      (id, exercise_id, performed_on, weight_kg, reps, note, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(exercise_id, performed_on) DO UPDATE SET
       weight_kg = excluded.weight_kg,
       reps = excluded.reps,
       note = excluded.note,
       updated_at = excluded.updated_at`,
    createId('set'),
    input.exerciseId,
    input.performedOn,
    input.weightKg,
    input.reps,
    input.note?.trim() ?? '',
    now,
    now,
  );
}

export async function deletePerformance(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM daily_performances WHERE id = ?', id);
}

export async function getProgressPoints(
  db: SQLiteDatabase,
  exerciseId: string,
): Promise<PerformancePoint[]> {
  return db.getAllAsync<PerformancePoint>(
    `SELECT performed_on AS performedOn, weight_kg AS weightKg, reps
     FROM daily_performances
     WHERE exercise_id = ?
     ORDER BY performed_on ASC`,
    exerciseId,
  );
}

export async function getPreference(
  db: SQLiteDatabase,
  key: string,
): Promise<string | null> {
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM preferences WHERE key = ?',
    key,
  );
  return row?.value ?? null;
}

export async function setPreference(
  db: SQLiteDatabase,
  key: string,
  value: string,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO preferences(key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    key,
    value,
  );
}

export async function resetUserData(db: SQLiteDatabase): Promise<void> {
  await runDatabaseTransaction(db, async (txn) => {
    await txn.runAsync('DELETE FROM supplement_logs');
    await txn.runAsync('DELETE FROM calorie_entries');
    await txn.runAsync('DELETE FROM water_entries');
    await txn.runAsync('DELETE FROM supplements WHERE is_custom = 1');
    await txn.runAsync('UPDATE supplements SET is_archived = 0');
    await txn.runAsync('DELETE FROM daily_performances');
    await txn.runAsync('DELETE FROM exercises WHERE is_custom = 1');
    await txn.runAsync('UPDATE exercises SET is_favorite = 0, is_archived = 0');
    await txn.runAsync('DELETE FROM preferences');
  });
}
