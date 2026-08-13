import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { Screen } from '@/components/ui/Screen';
import { useAppData } from '@/data/AppDataProvider';
import type { Exercise, WorkoutSetKind } from '@/domain/models';
import { scheduleRestComplete } from '@/services/notifications';
import { RestTimer } from '@/features/logging/RestTimer';
import { TrainingClock } from '@/features/logging/TrainingClock';
import { usePeakTheme } from '@/theme/ThemeProvider';

const KINDS: WorkoutSetKind[] = ['Warm-up', 'Working', 'Back-off'];

export default function WorkoutSessionScreen() {
  const { id, templateId, suggestedIds } = useLocalSearchParams<{ id: string; templateId?: string; suggestedIds?: string | string[] }>();
  const { exercises, workoutSessions, workoutSets, getTemplateExercises, addSetToWorkout, removeWorkoutSet, completeWorkout, historyForExercise, unit } = useAppData();
  const { colors, font } = usePeakTheme();
  const [templateExercises, setTemplateExercises] = useState<Exercise[]>([]);
  const [selected, setSelected] = useState<Exercise | null>(null);
  const [kind, setKind] = useState<WorkoutSetKind>('Working');
  const [weight, setWeight] = useState('20');
  const [reps, setReps] = useState('8');
  const [rest, setRest] = useState(0);
  const session = workoutSessions.find((item) => item.id === id);
  const sets = useMemo(() => workoutSets.filter((item) => item.sessionId === id), [id, workoutSets]);
  const suggestedExercises = useMemo(() => {
    const raw = Array.isArray(suggestedIds) ? suggestedIds.join(',') : suggestedIds;
    if (!raw) return [];
    return raw.split(',').map((exerciseId) => exercises.find((exercise) => exercise.id === exerciseId.trim())).filter((item): item is Exercise => Boolean(item));
  }, [exercises, suggestedIds]);
  useEffect(() => { if (!templateId) return; void getTemplateExercises(templateId).then((items) => setTemplateExercises(items.map((item) => exercises.find((exercise) => exercise.id === item.exerciseId)).filter((item): item is Exercise => Boolean(item)))); }, [exercises, getTemplateExercises, templateId]);
  const recommendation = selected ? historyForExercise(selected.id).at(-1) : null;
  const saveSet = async () => {
    if (!selected) { Alert.alert('Choose an exercise', 'Pick a movement before logging a set.'); return; }
    const load = Number(weight); const repsNumber = Number(reps);
    if (!Number.isFinite(load) || load <= 0 || !Number.isInteger(repsNumber) || repsNumber < 1) { Alert.alert('Check this set', 'Enter a valid weight and number of reps.'); return; }
    await addSetToWorkout({ sessionId: id, exerciseId: selected.id, kind, weightKg: load, reps: repsNumber });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setRest(kind === 'Warm-up' ? 60 : 120);
    void scheduleRestComplete(kind === 'Warm-up' ? 60 : 120);
  };
  return <Screen>
    <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Close workout" onPress={() => router.back()} style={styles.close}><Ionicons name="close" size={25} color={colors.text} /></Pressable><View style={styles.headerCopy}><AppText variant="label" color={colors.primary} style={styles.eyebrow}>LIVE WORKOUT</AppText><AppText variant="heading">{session?.name ?? 'Workout'}</AppText></View><Pressable accessibilityRole="button" accessibilityLabel="Finish workout" onPress={() => void completeWorkout(id).then(() => router.replace('/(tabs)/workouts'))} style={styles.finish}><AppText variant="caption" color={colors.primary}>FINISH</AppText></Pressable></View>
    <TrainingClock />
    {rest ? <View style={styles.timer}><RestTimer seconds={rest} onClose={() => setRest(0)} /></View> : null}
    <AppText variant="label" color={colors.secondary} style={styles.sectionLabel}>CHOOSE MOVEMENT</AppText>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.exerciseScroll}>{(suggestedExercises.length ? suggestedExercises : templateExercises.length ? templateExercises : exercises.slice(0, 18)).map((exercise) => <Pressable key={exercise.id} accessibilityRole="button" accessibilityState={{ selected: selected?.id === exercise.id }} onPress={() => { setSelected(exercise); const previous = historyForExercise(exercise.id).at(-1); if (previous) { setWeight(String(previous.weightKg)); setReps(String(previous.reps)); } }} style={[styles.exerciseChip, { backgroundColor: selected?.id === exercise.id ? colors.primary : colors.surface, borderColor: selected?.id === exercise.id ? colors.primary : colors.border }]}><AppText variant="caption" color={selected?.id === exercise.id ? colors.primaryText : colors.text}>{exercise.name}</AppText></Pressable>)}</ScrollView>
    {selected ? <GlassCard style={styles.logCard}><View style={styles.selectedHeading}><View><AppText variant="label" color={colors.secondary}>{selected.muscleGroup.toUpperCase()}</AppText><AppText variant="title">{selected.name}</AppText></View>{recommendation ? <View style={[styles.suggestion, { backgroundColor: `${colors.primary}16` }]}><Ionicons name="trending-up" color={colors.primary} size={15} /><AppText variant="caption" color={colors.primary}>Try {recommendation.weightKg + 2.5} {unit} × {recommendation.reps}</AppText></View> : null}</View><View style={styles.kindRow}>{KINDS.map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: kind === item }} onPress={() => setKind(item)} style={[styles.kind, { borderColor: kind === item ? colors.primary : colors.border, backgroundColor: kind === item ? `${colors.primary}18` : colors.backgroundAlt }]}><AppText variant="caption" color={kind === item ? colors.primary : colors.textMuted}>{item}</AppText></Pressable>)}</View><View style={styles.inputs}><View style={styles.inputWrap}><AppText variant="caption" color={colors.textMuted}>WEIGHT (KG)</AppText><TextInput accessibilityLabel="Set weight" keyboardType="decimal-pad" value={weight} onChangeText={setWeight} style={[styles.input, { color: colors.text, borderColor: colors.border, fontFamily: font.bold }]} /></View><View style={styles.inputWrap}><AppText variant="caption" color={colors.textMuted}>REPS</AppText><TextInput accessibilityLabel="Set reps" keyboardType="number-pad" value={reps} onChangeText={setReps} style={[styles.input, { color: colors.text, borderColor: colors.border, fontFamily: font.bold }]} /></View></View><GradientButton label="Log set & start rest" onPress={() => void saveSet()} /></GlassCard> : <GlassCard style={styles.empty}><Ionicons name="hand-left-outline" color={colors.secondary} size={26} /><AppText variant="heading">Pick a movement to begin</AppText><AppText color={colors.textMuted}>Your latest set becomes the starting point, then you can log every warm-up, working, or back-off set.</AppText></GlassCard>}
    <View style={styles.historyHeader}><AppText variant="heading">Workout sets</AppText><AppText variant="caption" color={colors.textMuted}>{sets.length} LOGGED</AppText></View><View style={styles.setList}>{sets.map((item) => <GlassCard key={item.id} style={styles.setRow}><View style={styles.setCopy}><AppText variant="caption" color={colors.secondary}>{item.kind.toUpperCase()} · {item.muscleGroup.toUpperCase()}</AppText><AppText variant="heading">{item.exerciseName}</AppText></View><AppText variant="heading">{item.weightKg} × {item.reps}</AppText><Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.exerciseName} set`} onPress={() => void removeWorkoutSet(item.id)} style={styles.remove}><Ionicons name="close" color={colors.textFaint} size={18} /></Pressable></GlassCard>)}</View>
  </Screen>;
}
const styles = StyleSheet.create({ header: { flexDirection: 'row', alignItems: 'center' }, close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, headerCopy: { flex: 1 }, eyebrow: { fontWeight: '700', letterSpacing: 1.3 }, finish: { minWidth: 58, height: 40, justifyContent: 'center', alignItems: 'center' }, timer: { marginTop: 14 }, sectionLabel: { marginTop: 24, marginBottom: 9, fontWeight: '700', letterSpacing: 1.2 }, exerciseScroll: { gap: 8, paddingRight: 20 }, exerciseChip: { maxWidth: 135, minHeight: 38, borderWidth: 1, borderRadius: 12, paddingHorizontal: 11, justifyContent: 'center' }, logCard: { marginTop: 18, gap: 16 }, selectedHeading: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 }, suggestion: { maxWidth: 140, borderRadius: 11, padding: 8, gap: 3, alignSelf: 'flex-start' }, kindRow: { flexDirection: 'row', gap: 7 }, kind: { flex: 1, minHeight: 39, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, inputs: { flexDirection: 'row', gap: 10 }, inputWrap: { flex: 1, gap: 6 }, input: { height: 54, borderWidth: 1, borderRadius: 14, paddingHorizontal: 13, fontSize: 22 }, empty: { marginTop: 18, minHeight: 155, alignItems: 'center', justifyContent: 'center', gap: 10 }, historyHeader: { marginTop: 27, marginBottom: 11, flexDirection: 'row', justifyContent: 'space-between' }, setList: { gap: 8 }, setRow: { minHeight: 70, padding: 13, flexDirection: 'row', alignItems: 'center' }, setCopy: { flex: 1, gap: 2 }, remove: { width: 34, height: 38, alignItems: 'center', justifyContent: 'center' } });
