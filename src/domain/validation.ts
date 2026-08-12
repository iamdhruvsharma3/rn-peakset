import { z } from 'zod';

export const weightUnitSchema = z.enum(['kg', 'lb']);

export const performanceInputSchema = z.object({
  exerciseId: z.string().min(1),
  weight: z.number().finite().positive().max(1500),
  reps: z.number().int().min(1).max(100),
  unit: weightUnitSchema,
  note: z.string().trim().max(240).default(''),
});

export const customExerciseSchema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters').max(60),
  muscleGroup: z.enum([
    'Chest',
    'Back',
    'Shoulders',
    'Biceps',
    'Triceps',
    'Legs',
    'Core',
    'Full Body',
  ]),
});

const backupBaseSchema = z.object({
  exportedAt: z.string(),
  exercises: z.array(z.object({
    id: z.string(),
    name: z.string(),
    muscleGroup: z.string(),
    isCustom: z.boolean(),
    isFavorite: z.boolean(),
    isArchived: z.boolean(),
  })),
  performances: z.array(z.object({
    id: z.string(),
    exerciseId: z.string(),
    performedOn: z.string(),
    weightKg: z.number().positive(),
    reps: z.number().int().positive(),
    note: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })),
  preferences: z.record(z.string(), z.string()),
});

const legacyBackupSchema = backupBaseSchema.extend({
  version: z.literal(1),
});

const fuelBackupSchema = backupBaseSchema.extend({
  version: z.literal(2),
  calorieEntries: z.array(z.object({
    id: z.string(),
    name: z.string(),
    loggedOn: z.string(),
    calories: z.number().int().positive(),
    proteinG: z.number().nonnegative(),
    carbsG: z.number().nonnegative().default(0),
    fatsG: z.number().nonnegative().default(0),
    isShortcut: z.boolean().default(false),
    createdAt: z.string(),
  })),
  waterEntries: z.array(z.object({
    id: z.string(),
    loggedOn: z.string(),
    amountMl: z.number().int().positive(),
    createdAt: z.string(),
  })),
  supplements: z.array(z.object({
    id: z.string(),
    name: z.string(),
    dosage: z.string(),
    isCustom: z.boolean(),
    isArchived: z.boolean(),
    createdAt: z.string(),
  })),
  supplementLogs: z.array(z.object({
    supplementId: z.string(),
    loggedOn: z.string(),
    takenAt: z.string(),
  })),
});

export const backupSchema = z.discriminatedUnion('version', [legacyBackupSchema, fuelBackupSchema]);
