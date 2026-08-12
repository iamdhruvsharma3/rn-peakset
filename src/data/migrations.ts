import type { SQLiteDatabase } from 'expo-sqlite';

export const MIGRATION_1 = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS exercises (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE,
  muscle_group TEXT NOT NULL,
  is_custom INTEGER NOT NULL DEFAULT 0 CHECK (is_custom IN (0, 1)),
  is_favorite INTEGER NOT NULL DEFAULT 0 CHECK (is_favorite IN (0, 1)),
  is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS exercises_name_unique
ON exercises(name COLLATE NOCASE);

CREATE TABLE IF NOT EXISTS daily_performances (
  id TEXT PRIMARY KEY NOT NULL,
  exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
  performed_on TEXT NOT NULL,
  weight_kg REAL NOT NULL CHECK (weight_kg > 0),
  reps INTEGER NOT NULL CHECK (reps > 0 AND reps <= 100),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(exercise_id, performed_on)
);

CREATE INDEX IF NOT EXISTS performances_exercise_date
ON daily_performances(exercise_id, performed_on DESC);

CREATE INDEX IF NOT EXISTS performances_date
ON daily_performances(performed_on DESC);

CREATE TABLE IF NOT EXISTS preferences (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`;

export const MIGRATION_2 = `
UPDATE exercises SET muscle_group = 'Biceps'
WHERE muscle_group = 'Arms' AND id IN ('barbell-curl', 'dumbbell-curl', 'hammer-curl');

UPDATE exercises SET muscle_group = 'Triceps'
WHERE muscle_group = 'Arms' AND id IN ('triceps-pushdown', 'skull-crusher', 'dips');

UPDATE exercises SET muscle_group = 'Biceps'
WHERE muscle_group = 'Arms';
`;

export const MIGRATION_3 = `
CREATE TABLE IF NOT EXISTS calorie_entries (
  id TEXT PRIMARY KEY NOT NULL,
  logged_on TEXT NOT NULL,
  name TEXT NOT NULL,
  calories INTEGER NOT NULL CHECK (calories > 0 AND calories <= 10000),
  protein_g REAL NOT NULL DEFAULT 0 CHECK (protein_g >= 0 AND protein_g <= 1000),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS calorie_entries_date
ON calorie_entries(logged_on, created_at DESC);

CREATE TABLE IF NOT EXISTS water_entries (
  id TEXT PRIMARY KEY NOT NULL,
  logged_on TEXT NOT NULL,
  amount_ml INTEGER NOT NULL CHECK (amount_ml > 0 AND amount_ml <= 5000),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS water_entries_date
ON water_entries(logged_on, created_at DESC);

CREATE TABLE IF NOT EXISTS supplements (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE,
  dosage TEXT NOT NULL DEFAULT '',
  is_custom INTEGER NOT NULL DEFAULT 0 CHECK (is_custom IN (0, 1)),
  is_archived INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS supplements_name_unique
ON supplements(name COLLATE NOCASE);

CREATE TABLE IF NOT EXISTS supplement_logs (
  supplement_id TEXT NOT NULL REFERENCES supplements(id) ON DELETE CASCADE,
  logged_on TEXT NOT NULL,
  taken_at TEXT NOT NULL,
  PRIMARY KEY(supplement_id, logged_on)
);

CREATE INDEX IF NOT EXISTS supplement_logs_date
ON supplement_logs(logged_on);
`;

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = result?.user_version ?? 0;
  if (version < 1) {
    await db.execAsync(MIGRATION_1);
    await db.execAsync('PRAGMA user_version = 1');
  } else {
    await db.execAsync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  }
  if (version < 2) {
    await db.execAsync(MIGRATION_2);
    await db.execAsync('PRAGMA user_version = 2');
  }
  if (version < 3) {
    await db.execAsync(MIGRATION_3);
    await db.execAsync('PRAGMA user_version = 3');
  }
}
