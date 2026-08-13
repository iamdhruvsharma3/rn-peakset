import type { SQLiteDatabase } from 'expo-sqlite';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import type {
  BodyMeasurement,
  CalorieEntry,
  DailyPerformance,
  MacroTargets,
  RecommendationCheckIn,
  RecommendationPlan,
  RecommendationProfile,
  Exercise,
  MuscleGroup,
  Supplement,
  SupplementLog,
  WorkoutSession,
  WorkoutSet,
  WorkoutSetKind,
  WorkoutTemplate,
  WorkoutTemplateExercise,
  WaterEntry,
  WeightUnit,
} from '@/domain/models';
import { toLocalDateKey } from '@/domain/dates';
import { getDatabase } from './database';
import {
  addCalorieEntry,
  addProgressPhoto,
  addWorkoutSet,
  addWaterEntry,
  archiveExercise,
  archiveSupplement,
  completeWorkoutSession,
  createSupplement,
  createWorkoutTemplate,
  createCustomExercise,
  deleteCalorieEntry,
  deleteProgressPhoto,
  deletePerformance,
  deleteWaterEntry,
  deleteWorkoutSet,
  deleteWorkoutTemplate,
  getPreference,
  getActiveRecommendationPlan,
  getRecommendationProfile,
  listCalorieEntriesForDate,
  listAllCalorieEntries,
  listAllExercisesIncludingArchived,
  listAllPerformances,
  listAllSupplementLogs,
  listAllTemplateExercises,
  listAllSupplementsIncludingArchived,
  listAllWaterEntries,
  listBodyMeasurements,
  listExercises,
  listFoodShortcuts,
  listPerformancesForDate,
  listProgressPhotos,
  listRecommendationCheckIns,
  listSupplementLogsForDate,
  listSupplements,
  listTemplateExercises,
  listWaterEntriesForDate,
  listWorkoutSessions,
  listWorkoutSets,
  listWorkoutTemplates,
  resetUserData,
  setPreference,
  saveRecommendationCheckIn,
  saveRecommendationPlan,
  toggleSupplementForDate,
  toggleCalorieShortcut,
  toggleExerciseFavorite,
  upsertPerformance,
  upsertBodyMeasurement,
  upsertRecommendationProfile,
  startWorkoutSession,
} from './repositories';
import { selectExerciseHistory, selectRecentExerciseIds } from './selectors';

export type ThemePreference = 'dark' | 'light' | 'system';

interface AppDataContextValue {
  ready: boolean;
  error: string | null;
  exercises: Exercise[];
  todayPerformances: DailyPerformance[];
  allPerformances: DailyPerformance[];
  calorieEntries: CalorieEntry[];
  waterEntries: WaterEntry[];
  supplements: Supplement[];
  supplementLogs: SupplementLog[];
  dailyTargets: MacroTargets;
  foodShortcuts: CalorieEntry[];
  workoutTemplates: WorkoutTemplate[];
  templateExercises: WorkoutTemplateExercise[];
  workoutSessions: WorkoutSession[];
  workoutSets: WorkoutSet[];
  bodyMeasurements: BodyMeasurement[];
  recommendationProfile: RecommendationProfile | null;
  recommendationPlan: RecommendationPlan | null;
  recommendationCheckIns: RecommendationCheckIn[];
  progressPhotos: { id: string; measuredOn: string; uri: string; note: string; createdAt: string }[];
  recentExerciseIds: string[];
  unit: WeightUnit;
  themePreference: ThemePreference;
  refresh: () => Promise<void>;
  savePerformance: (input: {
    exerciseId: string;
    performedOn?: string;
    weightKg: number;
    reps: number;
    note?: string;
  }) => Promise<void>;
  removePerformance: (id: string) => Promise<void>;
  addCalorie: (input: { name: string; calories: number; proteinG?: number; carbsG?: number; fatsG?: number; isShortcut?: boolean }) => Promise<void>;
  removeCalorie: (id: string) => Promise<void>;
  toggleFoodShortcut: (id: string) => Promise<void>;
  addWater: (amountMl: number) => Promise<void>;
  removeWater: (id: string) => Promise<void>;
  addSupplement: (input: { name: string; dosage?: string }) => Promise<void>;
  toggleSupplement: (supplementId: string) => Promise<void>;
  archiveCustomSupplement: (supplementId: string) => Promise<void>;
  setDailyTargets: (targets: MacroTargets) => Promise<void>;
  saveRecommendationProfile: (input: Omit<RecommendationProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  saveRecommendationPlan: (input: Omit<RecommendationPlan, 'id' | 'createdAt' | 'isActive'>) => Promise<void>;
  saveRecommendationCheckIn: (input: Omit<RecommendationCheckIn, 'id' | 'createdAt'>) => Promise<void>;
  getTemplateExercises: (templateId: string) => Promise<WorkoutTemplateExercise[]>;
  createTemplate: (input: { name: string; description?: string; exerciseIds: string[]; color?: string }) => Promise<void>;
  deleteTemplate: (templateId: string) => Promise<void>;
  startWorkout: (input: { name: string; templateId?: string | null }) => Promise<WorkoutSession>;
  completeWorkout: (sessionId: string) => Promise<void>;
  addSetToWorkout: (input: { sessionId: string; exerciseId: string; kind: WorkoutSetKind; weightKg: number; reps: number }) => Promise<void>;
  removeWorkoutSet: (id: string) => Promise<void>;
  saveBodyMeasurement: (input: Omit<BodyMeasurement, 'id' | 'createdAt'>) => Promise<void>;
  addBodyPhoto: (input: { uri: string; note?: string }) => Promise<void>;
  removeBodyPhoto: (id: string) => Promise<void>;
  addCustomExercise: (name: string, muscleGroup: MuscleGroup) => Promise<Exercise>;
  toggleFavorite: (exerciseId: string) => Promise<void>;
  archiveCustomExercise: (exerciseId: string) => Promise<void>;
  setUnit: (unit: WeightUnit) => Promise<void>;
  setThemePreference: (theme: ThemePreference) => Promise<void>;
  historyForExercise: (exerciseId: string) => DailyPerformance[];
  resetAllData: () => Promise<void>;
  database: SQLiteDatabase | null;
  getExercisesForBackup: () => Promise<Exercise[]>;
  getFuelForBackup: () => Promise<{
    calorieEntries: CalorieEntry[];
    waterEntries: WaterEntry[];
    supplements: Supplement[];
    supplementLogs: SupplementLog[];
  }>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [database, setDatabase] = useState<SQLiteDatabase | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [todayPerformances, setTodayPerformances] = useState<DailyPerformance[]>([]);
  const [allPerformances, setAllPerformances] = useState<DailyPerformance[]>([]);
  const [calorieEntries, setCalorieEntries] = useState<CalorieEntry[]>([]);
  const [waterEntries, setWaterEntries] = useState<WaterEntry[]>([]);
  const [supplements, setSupplements] = useState<Supplement[]>([]);
  const [supplementLogs, setSupplementLogs] = useState<SupplementLog[]>([]);
  const [dailyTargets, setDailyTargetsState] = useState<MacroTargets>({ calories: 2200, waterMl: 3000, proteinG: 160, carbsG: 250, fatsG: 70, deload: false });
  const [foodShortcuts, setFoodShortcuts] = useState<CalorieEntry[]>([]);
  const [workoutTemplates, setWorkoutTemplates] = useState<WorkoutTemplate[]>([]);
  const [templateExercises, setTemplateExercises] = useState<WorkoutTemplateExercise[]>([]);
  const [workoutSessions, setWorkoutSessions] = useState<WorkoutSession[]>([]);
  const [workoutSets, setWorkoutSets] = useState<WorkoutSet[]>([]);
  const [bodyMeasurements, setBodyMeasurements] = useState<BodyMeasurement[]>([]);
  const [recommendationProfile, setRecommendationProfile] = useState<RecommendationProfile | null>(null);
  const [recommendationPlan, setRecommendationPlan] = useState<RecommendationPlan | null>(null);
  const [recommendationCheckIns, setRecommendationCheckIns] = useState<RecommendationCheckIn[]>([]);
  const [progressPhotos, setProgressPhotos] = useState<{ id: string; measuredOn: string; uri: string; note: string; createdAt: string }[]>([]);
  const [unit, setUnitState] = useState<WeightUnit>('kg');
  const [themePreference, setThemeState] = useState<ThemePreference>('dark');

  const load = useCallback(async (db: SQLiteDatabase) => {
    const dateKey = toLocalDateKey();
    const [
      nextExercises,
      today,
      all,
      nextCalories,
      nextWater,
      nextSupplements,
      nextSupplementLogs,
      savedUnit,
      savedTheme,
      savedCalorieTarget,
      savedWaterTarget,
      savedProteinTarget,
      savedCarbsTarget,
      savedFatsTarget,
      savedDeload,
      nextShortcuts,
      nextTemplates,
      nextTemplateExercises,
      nextSessions,
      nextSets,
      nextMeasurements,
      nextPhotos,
      nextRecommendationProfile,
      nextRecommendationPlan,
      nextRecommendationCheckIns,
    ] = await Promise.all([
      listExercises(db),
      listPerformancesForDate(db, dateKey),
      listAllPerformances(db),
      listCalorieEntriesForDate(db, dateKey),
      listWaterEntriesForDate(db, dateKey),
      listSupplements(db),
      listSupplementLogsForDate(db, dateKey),
      getPreference(db, 'weightUnit'),
      getPreference(db, 'theme'),
      getPreference(db, 'calorieTarget'),
      getPreference(db, 'waterTargetMl'),
      getPreference(db, 'proteinTargetG'),
      getPreference(db, 'carbsTargetG'),
      getPreference(db, 'fatsTargetG'),
      getPreference(db, 'deloadMode'),
      listFoodShortcuts(db),
      listWorkoutTemplates(db),
      listAllTemplateExercises(db),
      listWorkoutSessions(db),
      listWorkoutSets(db),
      listBodyMeasurements(db),
      listProgressPhotos(db),
      getRecommendationProfile(db),
      getActiveRecommendationPlan(db),
      listRecommendationCheckIns(db),
    ]);
    setExercises(nextExercises);
    setTodayPerformances(today);
    setAllPerformances(all);
    setCalorieEntries(nextCalories);
    setWaterEntries(nextWater);
    setSupplements(nextSupplements);
    setSupplementLogs(nextSupplementLogs);
    const calories = Number(savedCalorieTarget);
    const waterMl = Number(savedWaterTarget);
    const proteinG = Number(savedProteinTarget);
    const carbsG = Number(savedCarbsTarget);
    const fatsG = Number(savedFatsTarget);
    setDailyTargetsState({
      calories: Number.isFinite(calories) && calories > 0 ? calories : 2200,
      waterMl: Number.isFinite(waterMl) && waterMl > 0 ? waterMl : 3000,
      proteinG: Number.isFinite(proteinG) && proteinG > 0 ? proteinG : 160,
      carbsG: Number.isFinite(carbsG) && carbsG > 0 ? carbsG : 250,
      fatsG: Number.isFinite(fatsG) && fatsG > 0 ? fatsG : 70,
      deload: savedDeload === 'true',
    });
    setFoodShortcuts(nextShortcuts);
    setWorkoutTemplates(nextTemplates);
    setTemplateExercises(nextTemplateExercises);
    setWorkoutSessions(nextSessions);
    setWorkoutSets(nextSets);
    setBodyMeasurements(nextMeasurements);
    setProgressPhotos(nextPhotos);
    setRecommendationProfile(nextRecommendationProfile);
    setRecommendationPlan(nextRecommendationPlan);
    setRecommendationCheckIns(nextRecommendationCheckIns);
    if (savedUnit === 'kg' || savedUnit === 'lb') setUnitState(savedUnit);
    if (savedTheme === 'dark' || savedTheme === 'light' || savedTheme === 'system') {
      setThemeState(savedTheme);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getDatabase()
      .then(async (db) => {
        if (!active) return;
        setDatabase(db);
        await load(db);
        if (active) setReady(true);
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Could not open local data');
          setReady(true);
        }
      });
    return () => { active = false; };
  }, [load]);

  const refresh = useCallback(async () => {
    if (!database) return;
    setError(null);
    try {
      await load(database);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not refresh workout data');
      throw cause;
    }
  }, [database, load]);

  const withRefresh = useCallback(async (operation: () => Promise<void>) => {
    setError(null);
    try {
      await operation();
      if (database) await load(database);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your change');
      throw cause;
    }
  }, [database, load]);

  const value = useMemo<AppDataContextValue>(() => ({
    ready,
    error,
    exercises,
    todayPerformances,
    allPerformances,
    calorieEntries,
    waterEntries,
    supplements,
    supplementLogs,
    dailyTargets,
    foodShortcuts,
    workoutTemplates,
    templateExercises,
    workoutSessions,
    workoutSets,
    bodyMeasurements,
    recommendationProfile,
    recommendationPlan,
    recommendationCheckIns,
    progressPhotos,
    recentExerciseIds: selectRecentExerciseIds(allPerformances),
    unit,
    themePreference,
    database,
    refresh,
    savePerformance: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => upsertPerformance(database, {
        ...input,
        performedOn: input.performedOn ?? toLocalDateKey(),
      }));
    },
    removePerformance: async (id) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => deletePerformance(database, id));
    },
    addCalorie: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => addCalorieEntry(database, { ...input, loggedOn: toLocalDateKey() }));
    },
    removeCalorie: async (id) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => deleteCalorieEntry(database, id));
    },
    toggleFoodShortcut: async (id) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => toggleCalorieShortcut(database, id));
    },
    addWater: async (amountMl) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => addWaterEntry(database, { amountMl, loggedOn: toLocalDateKey() }));
    },
    removeWater: async (id) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => deleteWaterEntry(database, id));
    },
    addSupplement: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => createSupplement(database, input));
    },
    toggleSupplement: async (supplementId) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => toggleSupplementForDate(database, supplementId, toLocalDateKey()));
    },
    archiveCustomSupplement: async (supplementId) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => archiveSupplement(database, supplementId));
    },
    setDailyTargets: async (targets) => {
      setDailyTargetsState(targets);
      if (!database) return;
      await Promise.all([
        setPreference(database, 'calorieTarget', String(targets.calories)),
        setPreference(database, 'waterTargetMl', String(targets.waterMl)),
        setPreference(database, 'proteinTargetG', String(targets.proteinG)),
        setPreference(database, 'carbsTargetG', String(targets.carbsG)),
        setPreference(database, 'fatsTargetG', String(targets.fatsG)),
        setPreference(database, 'deloadMode', String(targets.deload)),
      ]);
    },
    saveRecommendationProfile: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => upsertRecommendationProfile(database, input));
    },
    saveRecommendationPlan: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => saveRecommendationPlan(database, input));
    },
    saveRecommendationCheckIn: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => saveRecommendationCheckIn(database, input));
    },
    getTemplateExercises: async (templateId) => {
      if (!database) return [];
      return listTemplateExercises(database, templateId);
    },
    createTemplate: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => createWorkoutTemplate(database, input));
    },
    deleteTemplate: async (templateId) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => deleteWorkoutTemplate(database, templateId));
    },
    startWorkout: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      const session = await startWorkoutSession(database, { ...input, performedOn: toLocalDateKey() });
      await load(database);
      return session;
    },
    completeWorkout: async (sessionId) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => completeWorkoutSession(database, sessionId));
    },
    addSetToWorkout: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => addWorkoutSet(database, input));
    },
    removeWorkoutSet: async (id) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => deleteWorkoutSet(database, id));
    },
    saveBodyMeasurement: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => upsertBodyMeasurement(database, input));
    },
    addBodyPhoto: async (input) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => addProgressPhoto(database, { ...input, measuredOn: toLocalDateKey() }));
    },
    removeBodyPhoto: async (id) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => deleteProgressPhoto(database, id));
    },
    addCustomExercise: async (name, muscleGroup) => {
      if (!database) throw new Error('Local database is not ready');
      const created = await createCustomExercise(database, name, muscleGroup);
      await load(database);
      return created;
    },
    toggleFavorite: async (exerciseId) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => toggleExerciseFavorite(database, exerciseId));
    },
    archiveCustomExercise: async (exerciseId) => {
      if (!database) throw new Error('Local database is not ready');
      await withRefresh(() => archiveExercise(database, exerciseId));
    },
    setUnit: async (nextUnit) => {
      setUnitState(nextUnit);
      if (database) await setPreference(database, 'weightUnit', nextUnit);
    },
    setThemePreference: async (theme) => {
      setThemeState(theme);
      if (database) await setPreference(database, 'theme', theme);
    },
    historyForExercise: (exerciseId) => selectExerciseHistory(allPerformances, exerciseId),
    getExercisesForBackup: async () => {
      if (!database) throw new Error('Local database is not ready');
      return listAllExercisesIncludingArchived(database);
    },
    getFuelForBackup: async () => {
      if (!database) throw new Error('Local database is not ready');
      const [allCalories, allWater, allSupplements, allSupplementLogs] = await Promise.all([
        listAllCalorieEntries(database),
        listAllWaterEntries(database),
        listAllSupplementsIncludingArchived(database),
        listAllSupplementLogs(database),
      ]);
      return {
        calorieEntries: allCalories,
        waterEntries: allWater,
        supplements: allSupplements,
        supplementLogs: allSupplementLogs,
      };
    },
    resetAllData: async () => {
      if (!database) throw new Error('Local database is not ready');
      await resetUserData(database);
      await load(database);
    },
  }), [
    allPerformances,
    calorieEntries,
    database,
    dailyTargets,
    error,
    exercises,
    foodShortcuts,
    load,
    ready,
    refresh,
    themePreference,
    todayPerformances,
    supplementLogs,
    supplements,
    unit,
    workoutSessions,
    workoutSets,
    workoutTemplates,
    templateExercises,
    bodyMeasurements,
    recommendationCheckIns,
    recommendationPlan,
    recommendationProfile,
    progressPhotos,
    waterEntries,
    withRefresh,
  ]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error('useAppData must be used within AppDataProvider');
  return value;
}
