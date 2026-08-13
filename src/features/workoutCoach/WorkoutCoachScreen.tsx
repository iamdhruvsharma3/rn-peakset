import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useAppData } from '@/data/AppDataProvider';
import { toLocalDateKey } from '@/domain/dates';
import type { Exercise, MuscleGroup } from '@/domain/models';
import { usePeakTheme } from '@/theme/ThemeProvider';
import { getMuscleSignals, getSubstitutions, recommendWorkout, WORKOUT_DURATION_LABELS, type WorkoutDuration } from './engine';

const READINESS: Record<string, { label: string; color: 'primary' | 'secondary' | 'muted' }> = {
  ready: { label: 'Ready', color: 'primary' },
  untrained: { label: 'Fresh', color: 'secondary' },
  recovering: { label: 'Recovering', color: 'muted' },
  high_volume: { label: 'High volume', color: 'muted' },
};

function muscleLabel(groups: MuscleGroup[]): string {
  return groups.length ? groups.join(' · ') : 'Balanced';
}

export default function WorkoutCoachScreen() {
  const {
    exercises, workoutTemplates, templateExercises, workoutSets, allPerformances,
    calorieEntries, waterEntries, dailyTargets, recommendationPlan, startWorkout, workoutSessions,
  } = useAppData();
  const { colors } = usePeakTheme();
  const [duration, setDuration] = useState<WorkoutDuration>('standard');
  const [selectedIds, setSelectedIds] = useState<string[] | null>(null);
  const [swapFor, setSwapFor] = useState<string | null>(null);
  const recommendation = useMemo(() => recommendWorkout({
    templates: workoutTemplates, templateExercises, exercises, workoutSets, performances: allPerformances,
    calories: calorieEntries, water: waterEntries, targets: dailyTargets, plan: recommendationPlan, duration,
  }), [allPerformances, calorieEntries, dailyTargets, duration, exercises, recommendationPlan, templateExercises, waterEntries, workoutSets, workoutTemplates]);
  const plannedIds = selectedIds ?? recommendation.exerciseIds;
  const planned = plannedIds.map((id) => exercises.find((item) => item.id === id)).filter((item): item is Exercise => Boolean(item));
  const signals = useMemo(() => getMuscleSignals(workoutSets, allPerformances), [allPerformances, workoutSets]);
  const week = useMemo(() => {
    const today = new Date();
    const mondayOffset = (today.getDay() + 6) % 7;
    const monday = new Date(today);
    monday.setDate(today.getDate() - mondayOffset);
    const todayKey = toLocalDateKey(today);
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      const dateKey = toLocalDateKey(date);
      const session = workoutSessions.find((item) => item.performedOn === dateKey);
      return {
        key: dateKey,
        short: new Intl.DateTimeFormat(undefined, { weekday: 'narrow' }).format(date),
        date: date.getDate(),
        isToday: dateKey === todayKey,
        session,
      };
    });
  }, [workoutSessions]);

  const changeDuration = (next: WorkoutDuration) => {
    setDuration(next);
    setSelectedIds(null);
    setSwapFor(null);
    void Haptics.selectionAsync();
  };

  const swapExercise = (currentId: string, nextId: string) => {
    setSelectedIds(plannedIds.map((id) => id === currentId ? nextId : id));
    setSwapFor(null);
    void Haptics.selectionAsync();
  };

  const start = async () => {
    if (!plannedIds.length) return;
    const session = await startWorkout({
      name: `${recommendation.title} · ${WORKOUT_DURATION_LABELS[duration]}`,
      templateId: recommendation.template?.id ?? null,
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({ pathname: '/workout/[id]', params: { id: session.id, suggestedIds: plannedIds.join(',') } });
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close Workout Coach" onPress={() => router.back()} style={styles.close}>
          <Ionicons name="chevron-back" color={colors.text} size={25} />
        </Pressable>
        <View style={styles.headerCopy}>
          <AppText variant="label" color={colors.primary} style={styles.eyebrow}>WORKOUT COACH</AppText>
          <AppText variant="heading">Your next session</AppText>
        </View>
        <View style={[styles.brain, { backgroundColor: `${colors.primary}18` }]}><Ionicons name="sparkles" color={colors.primary} size={20} /></View>
      </View>

      <AppText variant="display" style={styles.title}>Train the work that is ready.</AppText>
      <AppText color={colors.textMuted} style={styles.intro}>Your routines lead the plan; recent sessions and today’s Fuel log shape the suggestion.</AppText>

      <AppText variant="label" color={colors.textMuted} style={styles.sectionLabel}>TIME YOU HAVE</AppText>
      <SegmentedControl
        value={duration}
        options={(['express', 'standard', 'full'] as WorkoutDuration[]).map((value) => ({ value, label: WORKOUT_DURATION_LABELS[value] }))}
        onChange={changeDuration}
      />

      <GlassCard style={[styles.planCard, { borderColor: colors.borderStrong }]}>
        <View style={styles.planTop}>
          <View style={[styles.planIcon, { backgroundColor: `${colors.primary}18` }]}><Ionicons name="barbell-outline" color={colors.primary} size={25} /></View>
          <View style={styles.planMeta}><AppText variant="caption" color={colors.secondary}>{recommendation.estimatedMinutes} MIN · {planned.length} MOVEMENTS</AppText><AppText variant="title">{recommendation.title}</AppText><AppText color={colors.textMuted}>{muscleLabel(recommendation.muscleGroups)}</AppText></View>
        </View>
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <View style={styles.reasonList}>{recommendation.reasons.map((reason) => <View key={reason} style={styles.reason}><Ionicons name="checkmark-circle" color={colors.primary} size={17} /><AppText color={colors.textMuted} style={styles.reasonText}>{reason}</AppText></View>)}</View>
        <View style={[styles.fuel, { backgroundColor: `${colors.secondary}12`, borderColor: `${colors.secondary}33` }]}><Ionicons name="nutrition-outline" color={colors.secondary} size={19} /><View style={styles.fuelCopy}><AppText variant="caption" color={colors.secondary}>FUEL CHECK</AppText><AppText variant="caption" color={colors.textMuted}>{recommendation.fuelPrompt}</AppText></View></View>
      </GlassCard>

      <View style={styles.sectionHeader}><AppText variant="heading">Session plan</AppText><AppText variant="caption" color={colors.textMuted}>TAP SWAP FOR ALTERNATIVES</AppText></View>
      <View style={styles.exercises}>{planned.map((exercise, index) => {
        const alternatives = getSubstitutions(exercise, exercises, plannedIds);
        const expanded = swapFor === exercise.id;
        return <GlassCard key={exercise.id} style={styles.exerciseCard}>
          <View style={styles.exerciseTop}><View style={[styles.number, { backgroundColor: `${colors.primary}16` }]}><AppText variant="caption" color={colors.primary}>{index + 1}</AppText></View><View style={styles.exerciseCopy}><AppText variant="heading">{exercise.name}</AppText><AppText variant="caption" color={colors.textMuted}>{exercise.muscleGroup}</AppText></View><Pressable accessibilityRole="button" accessibilityLabel={`Swap ${exercise.name}`} onPress={() => { setSwapFor(expanded ? null : exercise.id); void Haptics.selectionAsync(); }} style={[styles.swapButton, { borderColor: colors.border }]}><Ionicons name="swap-horizontal" color={colors.secondary} size={18} /><AppText variant="caption" color={colors.secondary}>SWAP</AppText></Pressable></View>
          {expanded ? <View style={styles.alternatives}>{alternatives.length ? alternatives.map((option) => <Pressable key={option.id} accessibilityRole="button" onPress={() => swapExercise(exercise.id, option.id)} style={[styles.alternative, { backgroundColor: colors.backgroundAlt, borderColor: colors.border }]}><AppText variant="caption">{option.name}</AppText><Ionicons name="arrow-forward" color={colors.textFaint} size={15} /></Pressable>) : <AppText variant="caption" color={colors.textFaint}>No same-muscle alternatives in your library yet.</AppText>}</View> : null}
        </GlassCard>;
      })}</View>

      <GradientButton label={`Start ${WORKOUT_DURATION_LABELS[duration]} workout`} icon={<Ionicons name="play" color={colors.primaryText} size={19} />} onPress={() => void start()} disabled={!plannedIds.length} />

      <View style={styles.sectionHeader}><AppText variant="heading">Weekly balance</AppText><AppText variant="caption" color={colors.textMuted}>LAST 7 DAYS</AppText></View>
      <GlassCard style={styles.balanceCard}>{signals.filter((signal) => signal.muscleGroup !== 'Full Body').map((signal) => {
        const state = READINESS[signal.readiness] ?? { label: 'Ready', color: 'primary' as const };
        const fill = Math.min(1, signal.weeklySets / 12);
        const stateColor = state.color === 'primary' ? colors.primary : state.color === 'secondary' ? colors.secondary : colors.textFaint;
        return <View key={signal.muscleGroup} style={styles.balanceRow}><View style={styles.balanceLabel}><AppText variant="caption">{signal.muscleGroup}</AppText><AppText variant="caption" color={stateColor}>{state.label}</AppText></View><View style={[styles.barTrack, { backgroundColor: colors.backgroundAlt }]}><View style={[styles.barFill, { backgroundColor: stateColor, width: `${Math.max(fill * 100, signal.weeklySets ? 7 : 0)}%` }]} /></View><AppText variant="caption" color={colors.textMuted} style={styles.setCount}>{signal.weeklySets}</AppText></View>;
      })}</GlassCard>
      <AppText variant="caption" color={colors.textFaint} style={styles.balanceNote}>“Fresh” means no training has been logged for that muscle yet. This is a simple training-load signal, not medical or recovery advice.</AppText>

      <View style={styles.sectionHeader}><AppText variant="heading">Weekly rhythm</AppText><AppText variant="caption" color={colors.textMuted}>MON — SUN</AppText></View>
      <GlassCard style={styles.weekCard}><View style={styles.weekDays}>{week.map((day) => {
        const completed = Boolean(day.session?.completedAt);
        const active = day.isToday;
        return <View key={day.key} style={styles.weekDay}><AppText variant="caption" color={active ? colors.primary : colors.textMuted}>{day.short.toUpperCase()}</AppText><View style={[styles.dayCircle, { backgroundColor: completed ? colors.primary : active ? `${colors.secondary}22` : colors.backgroundAlt, borderColor: active ? colors.secondary : colors.border }]}><AppText variant="caption" color={completed ? colors.primaryText : active ? colors.secondary : colors.textFaint}>{day.date}</AppText></View><AppText variant="caption" color={completed ? colors.primary : active ? colors.secondary : colors.textFaint} style={styles.dayState}>{completed ? 'DONE' : active ? 'NEXT' : 'OPEN'}</AppText></View>;
      })}</View>
      <View style={[styles.weekPrompt, { borderTopColor: colors.border }]}><Ionicons name="calendar-outline" color={colors.secondary} size={18} /><AppText variant="caption" color={colors.textMuted} style={styles.weekPromptText}>{week.filter((day) => day.session?.completedAt).length} completed session{week.filter((day) => day.session?.completedAt).length === 1 ? '' : 's'} this week. Today’s recommendation keeps recently trained muscles in mind.</AppText></View></GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' }, close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -8 }, headerCopy: { flex: 1 }, eyebrow: { letterSpacing: 1.2, fontWeight: '700' }, brain: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, title: { marginTop: 26, maxWidth: 345 }, intro: { marginTop: 8, lineHeight: 22 }, sectionLabel: { marginTop: 26, marginBottom: 10, fontWeight: '700', letterSpacing: 1.2 }, planCard: { marginTop: 18, gap: 15, padding: 18 }, planTop: { flexDirection: 'row', gap: 13 }, planIcon: { width: 52, height: 52, borderRadius: 17, alignItems: 'center', justifyContent: 'center' }, planMeta: { flex: 1, gap: 2 }, rule: { height: 1 }, reasonList: { gap: 8 }, reason: { flexDirection: 'row', alignItems: 'center', gap: 8 }, reasonText: { flex: 1 }, fuel: { borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: 'row', gap: 9 }, fuelCopy: { flex: 1, gap: 3 }, sectionHeader: { marginTop: 30, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, exercises: { gap: 9 }, exerciseCard: { padding: 14 }, exerciseTop: { flexDirection: 'row', alignItems: 'center', gap: 10 }, number: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' }, exerciseCopy: { flex: 1, gap: 2 }, swapButton: { flexDirection: 'row', alignItems: 'center', gap: 3, borderWidth: 1, borderRadius: 10, minHeight: 34, paddingHorizontal: 9 }, alternatives: { marginTop: 12, gap: 7 }, alternative: { minHeight: 39, borderRadius: 11, borderWidth: 1, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, balanceCard: { gap: 14, padding: 16 }, balanceRow: { flexDirection: 'row', alignItems: 'center', gap: 9 }, balanceLabel: { width: 104, gap: 1 }, barTrack: { flex: 1, height: 7, borderRadius: 5, overflow: 'hidden' }, barFill: { height: '100%', borderRadius: 5 }, setCount: { width: 20, textAlign: 'right' }, balanceNote: { marginTop: 10, lineHeight: 17 }, weekCard: { padding: 14 }, weekDays: { flexDirection: 'row', justifyContent: 'space-between' }, weekDay: { alignItems: 'center', gap: 7 }, dayCircle: { width: 34, height: 34, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, dayState: { fontSize: 9, fontWeight: '700', letterSpacing: 0.4 }, weekPrompt: { marginTop: 15, paddingTop: 13, borderTopWidth: 1, flexDirection: 'row', gap: 8 }, weekPromptText: { flex: 1, lineHeight: 17 },
});
