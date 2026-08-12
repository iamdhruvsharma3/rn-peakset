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
