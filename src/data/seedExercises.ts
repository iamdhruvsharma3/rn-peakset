import type { MuscleGroup } from '@/domain/models';

export interface SeedExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
}

export const SEED_EXERCISES: SeedExercise[] = [
  { id: 'barbell-bench-press', name: 'Barbell Bench Press', muscleGroup: 'Chest' },
  { id: 'incline-bench-press', name: 'Incline Bench Press', muscleGroup: 'Chest' },
  { id: 'dumbbell-bench-press', name: 'Dumbbell Bench Press', muscleGroup: 'Chest' },
  { id: 'incline-dumbbell-press', name: 'Incline Dumbbell Press', muscleGroup: 'Chest' },
  { id: 'chest-fly', name: 'Chest Fly', muscleGroup: 'Chest' },
  { id: 'cable-crossover', name: 'Cable Crossover', muscleGroup: 'Chest' },
  { id: 'pull-up', name: 'Pull-Up', muscleGroup: 'Back' },
  { id: 'lat-pulldown', name: 'Lat Pulldown', muscleGroup: 'Back' },
  { id: 'deadlift', name: 'Deadlift', muscleGroup: 'Back' },
  { id: 'barbell-row', name: 'Barbell Row', muscleGroup: 'Back' },
  { id: 'seated-cable-row', name: 'Seated Cable Row', muscleGroup: 'Back' },
  { id: 'single-arm-dumbbell-row', name: 'Single-Arm Dumbbell Row', muscleGroup: 'Back' },
  { id: 'barbell-overhead-press', name: 'Barbell Overhead Press', muscleGroup: 'Shoulders' },
  { id: 'dumbbell-shoulder-press', name: 'Dumbbell Shoulder Press', muscleGroup: 'Shoulders' },
  { id: 'lateral-raise', name: 'Lateral Raise', muscleGroup: 'Shoulders' },
  { id: 'rear-delt-fly', name: 'Rear Delt Fly', muscleGroup: 'Shoulders' },
  { id: 'face-pull', name: 'Face Pull', muscleGroup: 'Shoulders' },
  { id: 'barbell-curl', name: 'Barbell Curl', muscleGroup: 'Arms' },
  { id: 'dumbbell-curl', name: 'Dumbbell Curl', muscleGroup: 'Arms' },
  { id: 'hammer-curl', name: 'Hammer Curl', muscleGroup: 'Arms' },
  { id: 'triceps-pushdown', name: 'Triceps Pushdown', muscleGroup: 'Arms' },
  { id: 'skull-crusher', name: 'Skull Crusher', muscleGroup: 'Arms' },
  { id: 'dips', name: 'Dips', muscleGroup: 'Arms' },
  { id: 'barbell-back-squat', name: 'Barbell Back Squat', muscleGroup: 'Legs' },
  { id: 'front-squat', name: 'Front Squat', muscleGroup: 'Legs' },
  { id: 'leg-press', name: 'Leg Press', muscleGroup: 'Legs' },
  { id: 'romanian-deadlift', name: 'Romanian Deadlift', muscleGroup: 'Legs' },
  { id: 'leg-extension', name: 'Leg Extension', muscleGroup: 'Legs' },
  { id: 'leg-curl', name: 'Leg Curl', muscleGroup: 'Legs' },
  { id: 'bulgarian-split-squat', name: 'Bulgarian Split Squat', muscleGroup: 'Legs' },
  { id: 'hip-thrust', name: 'Hip Thrust', muscleGroup: 'Legs' },
  { id: 'standing-calf-raise', name: 'Standing Calf Raise', muscleGroup: 'Legs' },
  { id: 'cable-crunch', name: 'Cable Crunch', muscleGroup: 'Core' },
  { id: 'weighted-plank', name: 'Weighted Plank', muscleGroup: 'Core' },
  { id: 'hanging-leg-raise', name: 'Hanging Leg Raise', muscleGroup: 'Core' },
  { id: 'farmers-carry', name: "Farmer's Carry", muscleGroup: 'Full Body' },
  { id: 'clean-and-press', name: 'Clean and Press', muscleGroup: 'Full Body' },
];
