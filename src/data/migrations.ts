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

export const MIGRATION_4 = `
ALTER TABLE calorie_entries ADD COLUMN carbs_g REAL NOT NULL DEFAULT 0;
ALTER TABLE calorie_entries ADD COLUMN fats_g REAL NOT NULL DEFAULT 0;
ALTER TABLE calorie_entries ADD COLUMN is_shortcut INTEGER NOT NULL DEFAULT 0 CHECK (is_shortcut IN (0, 1));

CREATE TABLE IF NOT EXISTS workout_templates (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL COLLATE NOCASE,
  description TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '#B7F34A',
  is_built_in INTEGER NOT NULL DEFAULT 0 CHECK (is_built_in IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS workout_templates_name_unique
ON workout_templates(name COLLATE NOCASE);

CREATE TABLE IF NOT EXISTS workout_template_exercises (
  template_id TEXT NOT NULL REFERENCES workout_templates(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
  position INTEGER NOT NULL,
  PRIMARY KEY(template_id, exercise_id)
);

CREATE TABLE IF NOT EXISTS workout_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  performed_on TEXT NOT NULL,
  template_id TEXT REFERENCES workout_templates(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  completed_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS workout_sessions_date
ON workout_sessions(performed_on DESC);

CREATE TABLE IF NOT EXISTS workout_sets (
  id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
  set_number INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('Warm-up', 'Working', 'Back-off')),
  weight_kg REAL NOT NULL CHECK (weight_kg > 0),
  reps INTEGER NOT NULL CHECK (reps > 0 AND reps <= 100),
  created_at TEXT NOT NULL,
  UNIQUE(session_id, exercise_id, set_number)
);

CREATE INDEX IF NOT EXISTS workout_sets_session
ON workout_sets(session_id, created_at);

CREATE INDEX IF NOT EXISTS workout_sets_exercise
ON workout_sets(exercise_id, created_at DESC);

CREATE TABLE IF NOT EXISTS body_measurements (
  id TEXT PRIMARY KEY NOT NULL,
  measured_on TEXT NOT NULL UNIQUE,
  body_weight_kg REAL,
  waist_cm REAL,
  chest_cm REAL,
  arm_cm REAL,
  thigh_cm REAL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS progress_photos (
  id TEXT PRIMARY KEY NOT NULL,
  measured_on TEXT NOT NULL,
  uri TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
`;

export const MIGRATION_5 = `
CREATE TABLE IF NOT EXISTS recommendation_profile (
  id TEXT PRIMARY KEY NOT NULL CHECK (id = 'default'),
  age_years INTEGER NOT NULL CHECK (age_years >= 18 AND age_years <= 120),
  height_cm REAL NOT NULL CHECK (height_cm >= 120 AND height_cm <= 250),
  sex_for_energy_estimate TEXT NOT NULL CHECK (sex_for_energy_estimate IN ('female', 'male', 'not_specified')),
  activity_level TEXT NOT NULL CHECK (activity_level IN ('low', 'light', 'moderate', 'high')),
  training_days_per_week INTEGER NOT NULL CHECK (training_days_per_week >= 0 AND training_days_per_week <= 7),
  diet_style TEXT NOT NULL DEFAULT '',
  needs_clinical_review INTEGER NOT NULL DEFAULT 0 CHECK (needs_clinical_review IN (0, 1)),
  clinician_guided INTEGER NOT NULL DEFAULT 0 CHECK (clinician_guided IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS recommendation_plans (
  id TEXT PRIMARY KEY NOT NULL,
  goal TEXT NOT NULL CHECK (goal IN ('fat_loss', 'maintenance', 'muscle_gain', 'weight_gain', 'clinician_guided')),
  pace TEXT NOT NULL CHECK (pace IN ('conservative', 'standard')),
  source TEXT NOT NULL CHECK (source IN ('calculated', 'clinician_guided')),
  bmr_kcal REAL,
  maintenance_kcal REAL,
  calorie_target INTEGER NOT NULL CHECK (calorie_target >= 500 AND calorie_target <= 10000),
  protein_target_g INTEGER NOT NULL CHECK (protein_target_g >= 1 AND protein_target_g <= 1000),
  carbs_target_g INTEGER NOT NULL CHECK (carbs_target_g >= 1 AND carbs_target_g <= 1000),
  fats_target_g INTEGER NOT NULL CHECK (fats_target_g >= 1 AND fats_target_g <= 1000),
  water_target_ml INTEGER NOT NULL CHECK (water_target_ml >= 250 AND water_target_ml <= 15000),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS recommendation_plans_active ON recommendation_plans(is_active, created_at DESC);

CREATE TABLE IF NOT EXISTS recommendation_checkins (
  id TEXT PRIMARY KEY NOT NULL,
  checked_on TEXT NOT NULL,
  weight_trend_kg REAL,
  proposed_adjustment_kcal INTEGER NOT NULL DEFAULT 0,
  decision TEXT NOT NULL CHECK (decision IN ('pending', 'accepted', 'kept')),
  rationale TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(checked_on)
);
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
  if (version < 4) {
    await db.execAsync(MIGRATION_4);
    await db.execAsync('PRAGMA user_version = 4');
  }
  if (version < 5) {
    await db.execAsync(MIGRATION_5);
    await db.execAsync('PRAGMA user_version = 5');
  }
}
