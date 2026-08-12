import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  CalorieEntry,
  DailyPerformance,
  Exercise,
  Supplement,
  SupplementLog,
  WaterEntry,
} from '@/domain/models';
import { backupSchema } from '@/domain/validation';
import { runDatabaseTransaction } from '@/data/transactions';

export interface BackupPerformance {
  id: string;
  exerciseId: string;
  performedOn: string;
  weightKg: number;
  reps: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

interface BackupDocumentBase {
  exportedAt: string;
  exercises: Exercise[];
  performances: BackupPerformance[];
  preferences: Record<string, string>;
}

export interface LegacyBackupDocument extends BackupDocumentBase {
  version: 1;
}

export interface FuelBackupData {
  calorieEntries: CalorieEntry[];
  waterEntries: WaterEntry[];
  supplements: Supplement[];
  supplementLogs: SupplementLog[];
}

export interface BackupDocumentV2 extends BackupDocumentBase, FuelBackupData {
  version: 2;
}

export type BackupDocument = LegacyBackupDocument | BackupDocumentV2;

const EMPTY_FUEL_BACKUP: FuelBackupData = {
  calorieEntries: [],
  waterEntries: [],
  supplements: [],
  supplementLogs: [],
};

export function createBackupDocument(
  exercises: Exercise[],
  performances: DailyPerformance[],
  preferences: Record<string, string>,
  exportedAt: string = new Date().toISOString(),
  fuel: FuelBackupData = EMPTY_FUEL_BACKUP,
): BackupDocumentV2 {
  return {
    version: 2,
    exportedAt,
    exercises: exercises.map((item) => ({ ...item })),
    performances: performances.map((item) => ({
      id: item.id,
      exerciseId: item.exerciseId,
      performedOn: item.performedOn,
      weightKg: item.weightKg,
      reps: item.reps,
      note: item.note,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    })),
    preferences: { ...preferences },
    calorieEntries: fuel.calorieEntries.map((item) => ({ ...item })),
    waterEntries: fuel.waterEntries.map((item) => ({ ...item })),
    supplements: fuel.supplements.map((item) => ({ ...item })),
    supplementLogs: fuel.supplementLogs.map((item) => ({ ...item })),
  };
}

export function parseBackupDocument(content: string): BackupDocument {
  try {
    const parsed: unknown = JSON.parse(content);
    const result = backupSchema.safeParse(parsed);
    if (!result.success) throw new Error('schema mismatch');
    return result.data as BackupDocument;
  } catch {
    throw new Error('Invalid PeakSet backup');
  }
}

export async function restoreBackupDocument(
  db: SQLiteDatabase,
  document: BackupDocument,
): Promise<void> {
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

    const now = new Date().toISOString();
    for (const exercise of document.exercises) {
      await txn.runAsync(
        `INSERT INTO exercises
          (id, name, muscle_group, is_custom, is_favorite, is_archived, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           muscle_group = excluded.muscle_group,
           is_custom = excluded.is_custom,
           is_favorite = excluded.is_favorite,
           is_archived = excluded.is_archived,
           updated_at = excluded.updated_at`,
        exercise.id,
        exercise.name,
        exercise.muscleGroup,
        exercise.isCustom ? 1 : 0,
        exercise.isFavorite ? 1 : 0,
        exercise.isArchived ? 1 : 0,
        now,
        now,
      );
    }

    for (const item of document.performances) {
      await txn.runAsync(
        `INSERT INTO daily_performances
          (id, exercise_id, performed_on, weight_kg, reps, note, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        item.id,
        item.exerciseId,
        item.performedOn,
        item.weightKg,
        item.reps,
        item.note,
        item.createdAt,
        item.updatedAt,
      );
    }

    for (const [key, value] of Object.entries(document.preferences)) {
      await txn.runAsync('INSERT INTO preferences(key, value) VALUES (?, ?)', key, value);
    }

    if (document.version === 2) {
      for (const item of document.calorieEntries) {
        await txn.runAsync(
          `INSERT INTO calorie_entries (id, logged_on, name, calories, protein_g, carbs_g, fats_g, is_shortcut, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          item.id,
          item.loggedOn,
          item.name,
          item.calories,
          item.proteinG,
          item.carbsG,
          item.fatsG,
          item.isShortcut ? 1 : 0,
          item.createdAt,
        );
      }

      for (const item of document.waterEntries) {
        await txn.runAsync(
          'INSERT INTO water_entries (id, logged_on, amount_ml, created_at) VALUES (?, ?, ?, ?)',
          item.id,
          item.loggedOn,
          item.amountMl,
          item.createdAt,
        );
      }

      for (const item of document.supplements) {
        await txn.runAsync(
          `INSERT INTO supplements (id, name, dosage, is_custom, is_archived, created_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             name = excluded.name,
             dosage = excluded.dosage,
             is_custom = excluded.is_custom,
             is_archived = excluded.is_archived`,
          item.id,
          item.name,
          item.dosage,
          item.isCustom ? 1 : 0,
          item.isArchived ? 1 : 0,
          item.createdAt,
        );
      }

      for (const item of document.supplementLogs) {
        await txn.runAsync(
          'INSERT INTO supplement_logs (supplement_id, logged_on, taken_at) VALUES (?, ?, ?)',
          item.supplementId,
          item.loggedOn,
          item.takenAt,
        );
      }
    }
  });
}
