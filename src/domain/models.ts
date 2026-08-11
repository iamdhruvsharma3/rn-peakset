export type WeightUnit = 'kg' | 'lb';
export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Arms'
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
