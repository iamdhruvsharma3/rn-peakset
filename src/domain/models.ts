export type WeightUnit = 'kg' | 'lb';
export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Legs'
  | 'Core'
  | 'Full Body';

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  isCustom: boolean;
  isFavorite: boolean;
  isArchived: boolean;
}

export interface DailyPerformance {
  id: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  performedOn: string;
  weightKg: number;
  reps: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface PerformancePoint {
  performedOn: string;
  weightKg: number;
  reps: number;
}

export type RecordType = 'weight' | 'repsAtWeight' | 'estimatedStrength';

export interface PersonalRecords {
  maxWeightKg: number;
  maxE1RMKg: number;
  bestRepsByWeight: Record<number, number>;
}

export interface CalorieEntry {
  id: string;
  loggedOn: string;
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  isShortcut: boolean;
  createdAt: string;
}

export interface WaterEntry {
  id: string;
  loggedOn: string;
  amountMl: number;
  createdAt: string;
}

export interface Supplement {
  id: string;
  name: string;
  dosage: string;
  isCustom: boolean;
  isArchived: boolean;
  createdAt: string;
}

export interface SupplementLog {
  supplementId: string;
  loggedOn: string;
  takenAt: string;
}

export interface DailyTargets {
  calories: number;
  waterMl: number;
}

export interface MacroTargets extends DailyTargets {
  proteinG: number;
  carbsG: number;
  fatsG: number;
  deload: boolean;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  description: string;
  color: string;
  isBuiltIn: boolean;
  createdAt: string;
}

export interface WorkoutTemplateExercise {
  templateId: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  position: number;
}

export type WorkoutSetKind = 'Warm-up' | 'Working' | 'Back-off';

export interface WorkoutSet {
  id: string;
  sessionId: string;
  exerciseId: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  setNumber: number;
  kind: WorkoutSetKind;
  weightKg: number;
  reps: number;
  createdAt: string;
}

export interface WorkoutSession {
  id: string;
  performedOn: string;
  templateId: string | null;
  name: string;
  completedAt: string | null;
  createdAt: string;
}

export interface BodyMeasurement {
  id: string;
  measuredOn: string;
  bodyWeightKg: number | null;
  waistCm: number | null;
  chestCm: number | null;
  armCm: number | null;
  thighCm: number | null;
  createdAt: string;
}

export interface ProgressPhoto {
  id: string;
  measuredOn: string;
  uri: string;
  note: string;
  createdAt: string;
}

export type RecommendationGoal = 'fat_loss' | 'maintenance' | 'muscle_gain' | 'weight_gain' | 'clinician_guided';
export type RecommendationPace = 'conservative' | 'standard';
export type ActivityLevel = 'low' | 'light' | 'moderate' | 'high';
export type EnergyEstimateSex = 'female' | 'male' | 'not_specified';

export interface RecommendationProfile {
  id: 'default';
  ageYears: number;
  heightCm: number;
  sexForEnergyEstimate: EnergyEstimateSex;
  activityLevel: ActivityLevel;
  trainingDaysPerWeek: number;
  dietStyle: string;
  needsClinicalReview: boolean;
  clinicianGuided: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecommendationPlan {
  id: string;
  goal: RecommendationGoal;
  pace: RecommendationPace;
  source: 'calculated' | 'clinician_guided';
  bmrKcal: number | null;
  maintenanceKcal: number | null;
  calorieTarget: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatsTargetG: number;
  waterTargetMl: number;
  createdAt: string;
  isActive: boolean;
}

export interface RecommendationCheckIn {
  id: string;
  checkedOn: string;
  weightTrendKg: number | null;
  proposedAdjustmentKcal: number;
  decision: 'pending' | 'accepted' | 'kept';
  rationale: string;
  createdAt: string;
}

export interface WeeklyMuscleVolume {
  muscleGroup: MuscleGroup;
  sets: number;
  volumeKg: number;
}
