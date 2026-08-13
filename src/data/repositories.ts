import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  BodyMeasurement,
  CalorieEntry,
  DailyPerformance,
  Exercise,
  MuscleGroup,
  PerformancePoint,
  RecommendationCheckIn,
  RecommendationPlan,
  RecommendationProfile,
  Supplement,
  SupplementLog,
  WorkoutSession,
  WorkoutSet,
  WorkoutSetKind,
  WorkoutTemplate,
  WorkoutTemplateExercise,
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
  carbs_g: number;
  fats_g: number;
  is_shortcut: number;
  created_at: string;
}

interface WorkoutTemplateRow {
  id: string;
  name: string;
  description: string;
  color: string;
  is_built_in: number;
  created_at: string;
}

interface WorkoutTemplateExerciseRow {
  template_id: string;
  exercise_id: string;
  exercise_name: string;
  muscle_group: string;
  position: number;
}

interface WorkoutSessionRow {
  id: string;
  performed_on: string;
  template_id: string | null;
  name: string;
  completed_at: string | null;
  created_at: string;
}

interface WorkoutSetRow {
  id: string;
  session_id: string;
  exercise_id: string;
  exercise_name: string;
  muscle_group: string;
  set_number: number;
  kind: WorkoutSetKind;
  weight_kg: number;
  reps: number;
  created_at: string;
}

interface BodyMeasurementRow {
  id: string;
  measured_on: string;
  body_weight_kg: number | null;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
  created_at: string;
}

interface ProgressPhotoRow { id: string; measured_on: string; uri: string; note: string; created_at: string; }

interface RecommendationProfileRow {
  id: 'default'; age_years: number; height_cm: number; sex_for_energy_estimate: RecommendationProfile['sexForEnergyEstimate']; activity_level: RecommendationProfile['activityLevel']; training_days_per_week: number; diet_style: string; needs_clinical_review: number; clinician_guided: number; created_at: string; updated_at: string;
}

interface RecommendationPlanRow {
  id: string; goal: RecommendationPlan['goal']; pace: RecommendationPlan['pace']; source: RecommendationPlan['source']; bmr_kcal: number | null; maintenance_kcal: number | null; calorie_target: number; protein_target_g: number; carbs_target_g: number; fats_target_g: number; water_target_ml: number; is_active: number; created_at: string;
}

interface RecommendationCheckInRow {
  id: string; checked_on: string; weight_trend_kg: number | null; proposed_adjustment_kcal: number; decision: RecommendationCheckIn['decision']; rationale: string; created_at: string;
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
    carbsG: row.carbs_g,
    fatsG: row.fats_g,
    isShortcut: row.is_shortcut === 1,
    createdAt: row.created_at,
  };
}

function mapWorkoutTemplateRow(row: WorkoutTemplateRow): WorkoutTemplate {
  return { id: row.id, name: row.name, description: row.description, color: row.color, isBuiltIn: row.is_built_in === 1, createdAt: row.created_at };
}

function mapWorkoutTemplateExerciseRow(row: WorkoutTemplateExerciseRow): WorkoutTemplateExercise {
  return { templateId: row.template_id, exerciseId: row.exercise_id, exerciseName: row.exercise_name, muscleGroup: row.muscle_group as MuscleGroup, position: row.position };
}

function mapWorkoutSessionRow(row: WorkoutSessionRow): WorkoutSession {
  return { id: row.id, performedOn: row.performed_on, templateId: row.template_id, name: row.name, completedAt: row.completed_at, createdAt: row.created_at };
}

function mapWorkoutSetRow(row: WorkoutSetRow): WorkoutSet {
  return { id: row.id, sessionId: row.session_id, exerciseId: row.exercise_id, exerciseName: row.exercise_name, muscleGroup: row.muscle_group as MuscleGroup, setNumber: row.set_number, kind: row.kind, weightKg: row.weight_kg, reps: row.reps, createdAt: row.created_at };
}

function mapBodyMeasurementRow(row: BodyMeasurementRow): BodyMeasurement {
  return { id: row.id, measuredOn: row.measured_on, bodyWeightKg: row.body_weight_kg, waistCm: row.waist_cm, chestCm: row.chest_cm, armCm: row.arm_cm, thighCm: row.thigh_cm, createdAt: row.created_at };
}

function mapRecommendationProfileRow(row: RecommendationProfileRow): RecommendationProfile {
  return { id: row.id, ageYears: row.age_years, heightCm: row.height_cm, sexForEnergyEstimate: row.sex_for_energy_estimate, activityLevel: row.activity_level, trainingDaysPerWeek: row.training_days_per_week, dietStyle: row.diet_style, needsClinicalReview: row.needs_clinical_review === 1, clinicianGuided: row.clinician_guided === 1, createdAt: row.created_at, updatedAt: row.updated_at };
}

function mapRecommendationPlanRow(row: RecommendationPlanRow): RecommendationPlan {
  return { id: row.id, goal: row.goal, pace: row.pace, source: row.source, bmrKcal: row.bmr_kcal, maintenanceKcal: row.maintenance_kcal, calorieTarget: row.calorie_target, proteinTargetG: row.protein_target_g, carbsTargetG: row.carbs_target_g, fatsTargetG: row.fats_target_g, waterTargetMl: row.water_target_ml, isActive: row.is_active === 1, createdAt: row.created_at };
}

function mapRecommendationCheckInRow(row: RecommendationCheckInRow): RecommendationCheckIn {
  return { id: row.id, checkedOn: row.checked_on, weightTrendKg: row.weight_trend_kg, proposedAdjustmentKcal: row.proposed_adjustment_kcal, decision: row.decision, rationale: row.rationale, createdAt: row.created_at };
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

const DEFAULT_TEMPLATES: { id: string; name: string; description: string; color: string; exerciseIds: string[] }[] = [
  { id: 'template-push', name: 'Push', description: 'Chest, shoulders and triceps', color: '#B7F34A', exerciseIds: ['barbell-bench-press', 'incline-dumbbell-press', 'dumbbell-shoulder-press', 'lateral-raise', 'triceps-pushdown'] },
  { id: 'template-pull', name: 'Pull', description: 'Back and biceps', color: '#5AD7FF', exerciseIds: ['pull-up', 'barbell-row', 'lat-pulldown', 'face-pull', 'barbell-curl'] },
  { id: 'template-legs', name: 'Legs', description: 'Quads, hamstrings, glutes and calves', color: '#FFCF5A', exerciseIds: ['barbell-back-squat', 'romanian-deadlift', 'leg-press', 'leg-curl', 'standing-calf-raise'] },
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

export async function seedWorkoutTemplates(db: SQLiteDatabase): Promise<void> {
  const now = new Date().toISOString();
  await runDatabaseTransaction(db, async (txn) => {
    for (const template of DEFAULT_TEMPLATES) {
      await txn.runAsync(
        `INSERT OR IGNORE INTO workout_templates (id, name, description, color, is_built_in, created_at)
         VALUES (?, ?, ?, ?, 1, ?)`,
        template.id, template.name, template.description, template.color, now,
      );
      for (const [position, exerciseId] of template.exerciseIds.entries()) {
        await txn.runAsync(
          `INSERT OR IGNORE INTO workout_template_exercises (template_id, exercise_id, position)
           VALUES (?, ?, ?)`,
          template.id, exerciseId, position,
        );
      }
    }
  });
}

export async function listCalorieEntriesForDate(
  db: SQLiteDatabase,
  dateKey: string,
): Promise<CalorieEntry[]> {
  const rows = await db.getAllAsync<CalorieEntryRow>(
    `SELECT id, logged_on, name, calories, protein_g, carbs_g, fats_g, is_shortcut, created_at
     FROM calorie_entries
     WHERE logged_on = ?
     ORDER BY created_at DESC`,
    dateKey,
  );
  return rows.map(mapCalorieEntryRow);
}

export async function listAllCalorieEntries(db: SQLiteDatabase): Promise<CalorieEntry[]> {
  const rows = await db.getAllAsync<CalorieEntryRow>(
    `SELECT id, logged_on, name, calories, protein_g, carbs_g, fats_g, is_shortcut, created_at
     FROM calorie_entries
     ORDER BY logged_on ASC, created_at ASC`,
  );
  return rows.map(mapCalorieEntryRow);
}

export async function addCalorieEntry(
  db: SQLiteDatabase,
  input: { loggedOn: string; name: string; calories: number; proteinG?: number; carbsG?: number; fatsG?: number; isShortcut?: boolean },
): Promise<void> {
  await db.runAsync(
    `INSERT INTO calorie_entries (id, logged_on, name, calories, protein_g, carbs_g, fats_g, is_shortcut, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    createId('meal'),
    input.loggedOn,
    input.name.trim(),
    Math.round(input.calories),
    input.proteinG ?? 0,
    input.carbsG ?? 0,
    input.fatsG ?? 0,
    input.isShortcut ? 1 : 0,
    new Date().toISOString(),
  );
}

export async function toggleCalorieShortcut(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('UPDATE calorie_entries SET is_shortcut = CASE is_shortcut WHEN 1 THEN 0 ELSE 1 END WHERE id = ?', id);
}

export async function listFoodShortcuts(db: SQLiteDatabase): Promise<CalorieEntry[]> {
  const rows = await db.getAllAsync<CalorieEntryRow>(
    `SELECT id, logged_on, name, calories, protein_g, carbs_g, fats_g, is_shortcut, created_at
     FROM calorie_entries WHERE is_shortcut = 1 GROUP BY name COLLATE NOCASE ORDER BY created_at DESC LIMIT 8`,
  );
  return rows.map(mapCalorieEntryRow);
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

export async function listWorkoutTemplates(db: SQLiteDatabase): Promise<WorkoutTemplate[]> {
  const rows = await db.getAllAsync<WorkoutTemplateRow>(
    'SELECT id, name, description, color, is_built_in, created_at FROM workout_templates ORDER BY is_built_in DESC, name COLLATE NOCASE',
  );
  return rows.map(mapWorkoutTemplateRow);
}

export async function listTemplateExercises(db: SQLiteDatabase, templateId: string): Promise<WorkoutTemplateExercise[]> {
  const rows = await db.getAllAsync<WorkoutTemplateExerciseRow>(
    `SELECT te.template_id, te.exercise_id, e.name AS exercise_name, e.muscle_group, te.position
     FROM workout_template_exercises te JOIN exercises e ON e.id = te.exercise_id
     WHERE te.template_id = ? ORDER BY te.position`,
    templateId,
  );
  return rows.map(mapWorkoutTemplateExerciseRow);
}

export async function listAllTemplateExercises(db: SQLiteDatabase): Promise<WorkoutTemplateExercise[]> {
  const rows = await db.getAllAsync<WorkoutTemplateExerciseRow>(
    `SELECT te.template_id, te.exercise_id, e.name AS exercise_name, e.muscle_group, te.position
     FROM workout_template_exercises te JOIN exercises e ON e.id = te.exercise_id
     ORDER BY te.template_id, te.position`,
  );
  return rows.map(mapWorkoutTemplateExerciseRow);
}

export async function createWorkoutTemplate(
  db: SQLiteDatabase,
  input: { name: string; description?: string; exerciseIds: string[]; color?: string },
): Promise<void> {
  const id = createId('template');
  await runDatabaseTransaction(db, async (txn) => {
    await txn.runAsync(
      `INSERT INTO workout_templates (id, name, description, color, is_built_in, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`,
      id, input.name.trim(), input.description?.trim() ?? '', input.color ?? '#B7F34A', new Date().toISOString(),
    );
    for (const [position, exerciseId] of input.exerciseIds.entries()) {
      await txn.runAsync('INSERT INTO workout_template_exercises (template_id, exercise_id, position) VALUES (?, ?, ?)', id, exerciseId, position);
    }
  });
}

export async function deleteWorkoutTemplate(db: SQLiteDatabase, templateId: string): Promise<void> {
  await db.runAsync('DELETE FROM workout_templates WHERE id = ?', templateId);
}

export async function startWorkoutSession(
  db: SQLiteDatabase,
  input: { name: string; templateId?: string | null; performedOn: string },
): Promise<WorkoutSession> {
  const id = createId('workout');
  const createdAt = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO workout_sessions (id, performed_on, template_id, name, completed_at, created_at)
     VALUES (?, ?, ?, ?, NULL, ?)`, id, input.performedOn, input.templateId ?? null, input.name.trim(), createdAt,
  );
  return { id, performedOn: input.performedOn, templateId: input.templateId ?? null, name: input.name.trim(), completedAt: null, createdAt };
}

export async function completeWorkoutSession(db: SQLiteDatabase, sessionId: string): Promise<void> {
  await db.runAsync('UPDATE workout_sessions SET completed_at = ? WHERE id = ?', new Date().toISOString(), sessionId);
}

export async function listWorkoutSessions(db: SQLiteDatabase): Promise<WorkoutSession[]> {
  const rows = await db.getAllAsync<WorkoutSessionRow>(
    'SELECT id, performed_on, template_id, name, completed_at, created_at FROM workout_sessions ORDER BY performed_on DESC, created_at DESC',
  );
  return rows.map(mapWorkoutSessionRow);
}

export async function listWorkoutSets(db: SQLiteDatabase, sessionId?: string): Promise<WorkoutSet[]> {
  const where = sessionId ? 'WHERE s.session_id = ?' : '';
  const rows = await db.getAllAsync<WorkoutSetRow>(
    `SELECT s.id, s.session_id, s.exercise_id, e.name AS exercise_name, e.muscle_group,
            s.set_number, s.kind, s.weight_kg, s.reps, s.created_at
     FROM workout_sets s JOIN exercises e ON e.id = s.exercise_id ${where}
     ORDER BY s.created_at ASC`,
    ...(sessionId ? [sessionId] : []),
  );
  return rows.map(mapWorkoutSetRow);
}

export async function addWorkoutSet(
  db: SQLiteDatabase,
  input: { sessionId: string; exerciseId: string; kind: WorkoutSetKind; weightKg: number; reps: number },
): Promise<void> {
  const last = await db.getFirstAsync<{ set_number: number }>(
    'SELECT set_number FROM workout_sets WHERE session_id = ? AND exercise_id = ? ORDER BY set_number DESC LIMIT 1', input.sessionId, input.exerciseId,
  );
  await db.runAsync(
    `INSERT INTO workout_sets (id, session_id, exercise_id, set_number, kind, weight_kg, reps, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    createId('workset'), input.sessionId, input.exerciseId, (last?.set_number ?? 0) + 1, input.kind, input.weightKg, input.reps, new Date().toISOString(),
  );
}

export async function deleteWorkoutSet(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM workout_sets WHERE id = ?', id);
}

export async function listBodyMeasurements(db: SQLiteDatabase): Promise<BodyMeasurement[]> {
  const rows = await db.getAllAsync<BodyMeasurementRow>(
    `SELECT id, measured_on, body_weight_kg, waist_cm, chest_cm, arm_cm, thigh_cm, created_at
     FROM body_measurements ORDER BY measured_on ASC`,
  );
  return rows.map(mapBodyMeasurementRow);
}

export async function upsertBodyMeasurement(
  db: SQLiteDatabase,
  input: Omit<BodyMeasurement, 'id' | 'createdAt'>,
): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO body_measurements
     (id, measured_on, body_weight_kg, waist_cm, chest_cm, arm_cm, thigh_cm, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(measured_on) DO UPDATE SET
       body_weight_kg = excluded.body_weight_kg, waist_cm = excluded.waist_cm,
       chest_cm = excluded.chest_cm, arm_cm = excluded.arm_cm, thigh_cm = excluded.thigh_cm`,
    createId('measure'), input.measuredOn, input.bodyWeightKg, input.waistCm, input.chestCm, input.armCm, input.thighCm, now,
  );
}

export async function listProgressPhotos(db: SQLiteDatabase): Promise<{ id: string; measuredOn: string; uri: string; note: string; createdAt: string }[]> {
  const rows = await db.getAllAsync<ProgressPhotoRow>('SELECT id, measured_on, uri, note, created_at FROM progress_photos ORDER BY measured_on DESC, created_at DESC');
  return rows.map((row) => ({ id: row.id, measuredOn: row.measured_on, uri: row.uri, note: row.note, createdAt: row.created_at }));
}

export async function addProgressPhoto(db: SQLiteDatabase, input: { measuredOn: string; uri: string; note?: string }): Promise<void> {
  await db.runAsync('INSERT INTO progress_photos (id, measured_on, uri, note, created_at) VALUES (?, ?, ?, ?, ?)', createId('photo'), input.measuredOn, input.uri, input.note?.trim() ?? '', new Date().toISOString());
}

export async function deleteProgressPhoto(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM progress_photos WHERE id = ?', id);
}

export async function getRecommendationProfile(db: SQLiteDatabase): Promise<RecommendationProfile | null> {
  const row = await db.getFirstAsync<RecommendationProfileRow>('SELECT id, age_years, height_cm, sex_for_energy_estimate, activity_level, training_days_per_week, diet_style, needs_clinical_review, clinician_guided, created_at, updated_at FROM recommendation_profile WHERE id = ?', 'default');
  return row ? mapRecommendationProfileRow(row) : null;
}

export async function upsertRecommendationProfile(db: SQLiteDatabase, input: Omit<RecommendationProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO recommendation_profile (id, age_years, height_cm, sex_for_energy_estimate, activity_level, training_days_per_week, diet_style, needs_clinical_review, clinician_guided, created_at, updated_at)
     VALUES ('default', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET age_years = excluded.age_years, height_cm = excluded.height_cm, sex_for_energy_estimate = excluded.sex_for_energy_estimate, activity_level = excluded.activity_level, training_days_per_week = excluded.training_days_per_week, diet_style = excluded.diet_style, needs_clinical_review = excluded.needs_clinical_review, clinician_guided = excluded.clinician_guided, updated_at = excluded.updated_at`,
    input.ageYears, input.heightCm, input.sexForEnergyEstimate, input.activityLevel, input.trainingDaysPerWeek, input.dietStyle.trim(), input.needsClinicalReview ? 1 : 0, input.clinicianGuided ? 1 : 0, now, now,
  );
}

export async function getActiveRecommendationPlan(db: SQLiteDatabase): Promise<RecommendationPlan | null> {
  const row = await db.getFirstAsync<RecommendationPlanRow>('SELECT id, goal, pace, source, bmr_kcal, maintenance_kcal, calorie_target, protein_target_g, carbs_target_g, fats_target_g, water_target_ml, is_active, created_at FROM recommendation_plans WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1');
  return row ? mapRecommendationPlanRow(row) : null;
}

export async function saveRecommendationPlan(db: SQLiteDatabase, input: Omit<RecommendationPlan, 'id' | 'createdAt' | 'isActive'>): Promise<void> {
  const now = new Date().toISOString();
  await runDatabaseTransaction(db, async (txn) => {
    await txn.runAsync('UPDATE recommendation_plans SET is_active = 0 WHERE is_active = 1');
    await txn.runAsync(
      `INSERT INTO recommendation_plans (id, goal, pace, source, bmr_kcal, maintenance_kcal, calorie_target, protein_target_g, carbs_target_g, fats_target_g, water_target_ml, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      createId('plan'), input.goal, input.pace, input.source, input.bmrKcal, input.maintenanceKcal, input.calorieTarget, input.proteinTargetG, input.carbsTargetG, input.fatsTargetG, input.waterTargetMl, now,
    );
  });
}

export async function listRecommendationCheckIns(db: SQLiteDatabase): Promise<RecommendationCheckIn[]> {
  const rows = await db.getAllAsync<RecommendationCheckInRow>('SELECT id, checked_on, weight_trend_kg, proposed_adjustment_kcal, decision, rationale, created_at FROM recommendation_checkins ORDER BY checked_on DESC');
  return rows.map(mapRecommendationCheckInRow);
}

export async function saveRecommendationCheckIn(db: SQLiteDatabase, input: Omit<RecommendationCheckIn, 'id' | 'createdAt'>): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO recommendation_checkins (id, checked_on, weight_trend_kg, proposed_adjustment_kcal, decision, rationale, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(checked_on) DO UPDATE SET weight_trend_kg = excluded.weight_trend_kg, proposed_adjustment_kcal = excluded.proposed_adjustment_kcal, decision = excluded.decision, rationale = excluded.rationale`,
    createId('checkin'), input.checkedOn, input.weightTrendKg, input.proposedAdjustmentKcal, input.decision, input.rationale, now,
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
    await txn.runAsync('DELETE FROM workout_sets');
    await txn.runAsync('DELETE FROM workout_sessions');
    await txn.runAsync('DELETE FROM workout_templates WHERE is_built_in = 0');
    await txn.runAsync('DELETE FROM body_measurements');
    await txn.runAsync('DELETE FROM progress_photos');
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
