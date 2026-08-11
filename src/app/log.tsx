import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GradientButton } from '@/components/ui/GradientButton';
import { MetricPill } from '@/components/ui/MetricPill';
import { Screen } from '@/components/ui/Screen';
import { useAppData } from '@/data/AppDataProvider';
import type { Exercise } from '@/domain/models';
import { getRecordTypes } from '@/domain/strength';
import { convertForDisplay, toKilograms } from '@/domain/units';
import { performanceInputSchema } from '@/domain/validation';
import { ExercisePicker } from '@/features/logging/ExercisePicker';
import { NumberStepper } from '@/features/logging/NumberStepper';
import { usePeakTheme } from '@/theme/ThemeProvider';

export default function LogScreen() {
  const params = useLocalSearchParams<{ exerciseId?: string }>();
  const {
    exercises,
    recentExerciseIds,
    todayPerformances,
    historyForExercise,
    savePerformance,
    unit,
  } = useAppData();
  const { colors, font } = usePeakTheme();
  const initial = exercises.find((item) => item.id === params.exerciseId) ?? null;
  const initialSource = initial
    ? todayPerformances.find((item) => item.exerciseId === initial.id)
      ?? historyForExercise(initial.id).at(-1)
      ?? null
    : null;
  const [selected, setSelected] = useState<Exercise | null>(initial);
  const [weight, setWeight] = useState(() => initialSource ? convertForDisplay(initialSource.weightKg, unit) : unit === 'kg' ? 20 : 45);
  const [reps, setReps] = useState(() => initialSource?.reps ?? 8);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const chooseExercise = (exercise: Exercise) => {
    const source = todayPerformances.find((item) => item.exerciseId === exercise.id)
      ?? historyForExercise(exercise.id).at(-1)
      ?? null;
    setSelected(exercise);
    setWeight(source ? convertForDisplay(source.weightKg, unit) : unit === 'kg' ? 20 : 45);
    setReps(source?.reps ?? 8);
    setNote(source?.note ?? '');
    void Haptics.selectionAsync();
  };

  const history = selected ? historyForExercise(selected.id) : [];
  const existingToday = selected
    ? todayPerformances.find((item) => item.exerciseId === selected.id)
    : undefined;
  const comparisonHistory = history
    .filter((item) => item.id !== existingToday?.id)
    .map(({ weightKg, reps: historyReps, performedOn }) => ({ weightKg, reps: historyReps, performedOn }));
  const normalizedWeight = toKilograms(weight, unit);
  const recordTypes = useMemo(
    () => selected ? getRecordTypes({ weightKg: normalizedWeight, reps }, comparisonHistory) : [],
    [comparisonHistory, normalizedWeight, reps, selected],
  );

  const save = async (addNext: boolean) => {
    if (!selected) return;
    const result = performanceInputSchema.safeParse({ exerciseId: selected.id, weight, reps, unit, note });
    if (!result.success) {
      Alert.alert('Check this set', result.error.issues[0]?.message ?? 'Enter a valid weight and reps.');
      return;
    }
    setSaving(true);
    try {
      await savePerformance({ exerciseId: selected.id, weightKg: normalizedWeight, reps, note });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (addNext) {
        setSelected(null);
        setNote('');
      } else {
        router.back();
      }
    } catch {
      Alert.alert('Set not saved', 'Your local data could not be updated. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={styles.close}>
          <Ionicons name="close" color={colors.text} size={26} />
        </Pressable>
        <AppText variant="label" color={colors.textMuted} style={styles.eyebrow}>QUICK LOG</AppText>
        <View style={styles.close} />
      </View>

      {!selected ? (
        <>
          <AppText variant="title" style={styles.title}>Choose your lift.</AppText>
          <AppText color={colors.textMuted} style={styles.subtitle}>Favorites and recent exercises stay within reach.</AppText>
          <ExercisePicker exercises={exercises} recentExerciseIds={recentExerciseIds} onSelect={chooseExercise} />
        </>
      ) : (
        <>
          <Pressable accessibilityRole="button" onPress={() => setSelected(null)} style={styles.exerciseHeading}>
            <View style={styles.exerciseCopy}>
              <AppText variant="label" color={colors.secondary}>{selected.muscleGroup.toUpperCase()}</AppText>
              <AppText variant="title" style={styles.selectedName}>{selected.name}</AppText>
            </View>
            <AppText color={colors.textMuted}>Change</AppText>
          </Pressable>

          <View style={styles.prRow}>
            {recordTypes.includes('weight') ? <MetricPill label="Weight PR" tone="positive" /> : null}
            {recordTypes.includes('repsAtWeight') ? <MetricPill label="Rep PR" tone="positive" /> : null}
            {recordTypes.includes('estimatedStrength') ? <MetricPill label="Strength PR" tone="info" /> : null}
            {!recordTypes.length ? <MetricPill label={existingToday ? 'Updating today' : 'Building history'} /> : null}
          </View>

          <View style={styles.steppers}>
            <NumberStepper label="Weight" value={weight} step={unit === 'kg' ? 2.5 : 5} minimum={0.1} onChange={setWeight} suffix={unit} />
            <NumberStepper label="Reps" value={reps} step={1} minimum={1} maximum={100} integer onChange={setReps} />
          </View>

          <View style={[styles.noteWrap, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="create-outline" color={colors.textMuted} size={19} />
            <TextInput
              accessibilityLabel="Optional note"
              placeholder="Optional note"
              placeholderTextColor={colors.textFaint}
              value={note}
              onChangeText={setNote}
              maxLength={240}
              style={[styles.note, { color: colors.text, fontFamily: font.regular }]}
            />
          </View>

          <View style={styles.actions}>
            <GradientButton label={saving ? 'Saving…' : existingToday ? 'Update top set' : 'Save top set'} disabled={saving} onPress={() => void save(false)} />
            <Pressable accessibilityRole="button" onPress={() => void save(true)} disabled={saving} style={styles.nextButton}>
              <AppText variant="heading" color={colors.secondary}>Save & add next</AppText>
              <Ionicons name="arrow-forward" color={colors.secondary} size={20} />
            </Pressable>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontWeight: '700', letterSpacing: 1.8 },
  title: { marginTop: 18 },
  subtitle: { marginTop: 8, marginBottom: 24 },
  exerciseHeading: { marginTop: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 70 },
  exerciseCopy: { flex: 1 },
  selectedName: { marginTop: 3 },
  prRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 14 },
  steppers: { gap: 12, marginTop: 24 },
  noteWrap: { marginTop: 12, minHeight: 54, borderWidth: 1, borderRadius: 17, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, gap: 10 },
  note: { flex: 1, minHeight: 50, fontSize: 15 },
  actions: { marginTop: 22, gap: 10 },
  nextButton: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
