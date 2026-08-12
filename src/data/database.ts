import * as SQLite from 'expo-sqlite';

import { migrateDatabase } from './migrations';
import { seedExerciseCatalogue, seedSupplementCatalogue, seedWorkoutTemplates } from './repositories';

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = SQLite.openDatabaseAsync('peakset.db').then(async (db) => {
      await migrateDatabase(db);
      await seedExerciseCatalogue(db);
      await seedSupplementCatalogue(db);
      await seedWorkoutTemplates(db);
      return db;
    });
  }
  return databasePromise;
}
