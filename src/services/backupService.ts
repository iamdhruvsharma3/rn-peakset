import type { SQLiteDatabase } from 'expo-sqlite';

import type { DailyPerformance, Exercise } from '@/domain/models';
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

export interface BackupDocument {
  version: 1;
  exportedAt: string;
  exercises: Exercise[];
  performances: BackupPerformance[];
  preferences: Record<string, string>;
}

export function createBackupDocument(
  exercises: Exercise[],
  performances: DailyPerformance[],
  preferences: Record<string, string>,
  exportedAt: string = new Date().toISOString(),
): BackupDocument {
  return {
    version: 1,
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
  });
}
