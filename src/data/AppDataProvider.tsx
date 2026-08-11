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
  DailyPerformance,
  Exercise,
  MuscleGroup,
  WeightUnit,
} from '@/domain/models';
import { toLocalDateKey } from '@/domain/dates';
import { getDatabase } from './database';
import {
  archiveExercise,
  createCustomExercise,
  deletePerformance,
  getPreference,
  listAllPerformances,
  listExercises,
  listPerformancesForDate,
  resetUserData,
  setPreference,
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
  addCustomExercise: (name: string, muscleGroup: MuscleGroup) => Promise<Exercise>;
  toggleFavorite: (exerciseId: string) => Promise<void>;
  archiveCustomExercise: (exerciseId: string) => Promise<void>;
  setUnit: (unit: WeightUnit) => Promise<void>;
  setThemePreference: (theme: ThemePreference) => Promise<void>;
  historyForExercise: (exerciseId: string) => DailyPerformance[];
  resetAllData: () => Promise<void>;
  database: SQLiteDatabase | null;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [database, setDatabase] = useState<SQLiteDatabase | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [todayPerformances, setTodayPerformances] = useState<DailyPerformance[]>([]);
  const [allPerformances, setAllPerformances] = useState<DailyPerformance[]>([]);
  const [unit, setUnitState] = useState<WeightUnit>('kg');
  const [themePreference, setThemeState] = useState<ThemePreference>('dark');

  const load = useCallback(async (db: SQLiteDatabase) => {
    const [nextExercises, today, all, savedUnit, savedTheme] = await Promise.all([
      listExercises(db),
      listPerformancesForDate(db, toLocalDateKey()),
      listAllPerformances(db),
      getPreference(db, 'weightUnit'),
      getPreference(db, 'theme'),
    ]);
    setExercises(nextExercises);
    setTodayPerformances(today);
    setAllPerformances(all);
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
    resetAllData: async () => {
      if (!database) throw new Error('Local database is not ready');
      await resetUserData(database);
      await load(database);
    },
  }), [
    allPerformances,
    database,
    error,
    exercises,
    load,
    ready,
    refresh,
    themePreference,
    todayPerformances,
    unit,
    withRefresh,
  ]);

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error('useAppData must be used within AppDataProvider');
  return value;
}
