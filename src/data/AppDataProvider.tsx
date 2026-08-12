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
  CalorieEntry,
  DailyPerformance,
  DailyTargets,
  Exercise,
  MuscleGroup,
  Supplement,
  SupplementLog,
  WaterEntry,
  WeightUnit,
} from '@/domain/models';
import { toLocalDateKey } from '@/domain/dates';
import { getDatabase } from './database';
import {
  addCalorieEntry,
  addWaterEntry,
  archiveExercise,
  archiveSupplement,
  createSupplement,
  createCustomExercise,
  deleteCalorieEntry,
  deletePerformance,
  deleteWaterEntry,
  getPreference,
  listCalorieEntriesForDate,
  listAllCalorieEntries,
  listAllExercisesIncludingArchived,
  listAllPerformances,
  listAllSupplementLogs,
  listAllSupplementsIncludingArchived,
  listAllWaterEntries,
  listExercises,
  listPerformancesForDate,
  listSupplementLogsForDate,
  listSupplements,
  listWaterEntriesForDate,
  resetUserData,
  setPreference,
  toggleSupplementForDate,
  toggleExerciseFavorite,
  upsertPerformance,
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
  dailyTargets: DailyTargets;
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
  addCalorie: (input: { name: string; calories: number; proteinG?: number }) => Promise<void>;
  removeCalorie: (id: string) => Promise<void>;
  addWater: (amountMl: number) => Promise<void>;
  removeWater: (id: string) => Promise<void>;
  addSupplement: (input: { name: string; dosage?: string }) => Promise<void>;
  toggleSupplement: (supplementId: string) => Promise<void>;
  archiveCustomSupplement: (supplementId: string) => Promise<void>;
  setDailyTargets: (targets: DailyTargets) => Promise<void>;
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
  const [dailyTargets, setDailyTargetsState] = useState<DailyTargets>({ calories: 2200, waterMl: 3000 });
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
    setDailyTargetsState({
      calories: Number.isFinite(calories) && calories > 0 ? calories : 2200,
      waterMl: Number.isFinite(waterMl) && waterMl > 0 ? waterMl : 3000,
    });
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
      ]);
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
    load,
    ready,
    refresh,
    themePreference,
    todayPerformances,
    supplementLogs,
    supplements,
    unit,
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
