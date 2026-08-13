import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { MetricPill } from '@/components/ui/MetricPill';
import { Screen } from '@/components/ui/Screen';
import { useAppData } from '@/data/AppDataProvider';
import { groupPerformancesByMuscle } from '@/data/selectors';
import type { DailyPerformance } from '@/domain/models';
import { comparePerformance, getRecordTypes } from '@/domain/strength';
import { convertForDisplay, formatWeight } from '@/domain/units';
import { buildTodaySummary } from '@/features/today/todayViewModel';
import { recommendWorkout } from '@/features/workoutCoach/engine';
import { usePeakTheme } from '@/theme/ThemeProvider';

export default function TodayScreen() {
  const {
    todayPerformances,
    allPerformances,
    exercises,
    workoutTemplates,
    templateExercises,
    workoutSets,
    calorieEntries,
    waterEntries,
    dailyTargets,
    recommendationPlan,
    historyForExercise,
    removePerformance,
    savePerformance,
    unit,
    error,
  } = useAppData();
  const { colors } = usePeakTheme();
  const [deleted, setDeleted] = useState<DailyPerformance | null>(null);
  const summary = useMemo(() => buildTodaySummary(todayPerformances), [todayPerformances]);
  const groupedToday = useMemo(() => groupPerformancesByMuscle(todayPerformances), [todayPerformances]);
  const nextWorkout = useMemo(() => recommendWorkout({
    templates: workoutTemplates,
    templateExercises,
    exercises,
    workoutSets,
    performances: allPerformances,
    calories: calorieEntries,
    water: waterEntries,
    targets: dailyTargets,
    plan: recommendationPlan,
    duration: 'standard',
  }), [allPerformances, calorieEntries, dailyTargets, exercises, recommendationPlan, templateExercises, waterEntries, workoutSets, workoutTemplates]);
  const friendlyDate = new Intl.DateTimeFormat(undefined, {
    weekday: 'long', month: 'long', day: 'numeric',
  }).format(new Date());

  const askDelete = (item: DailyPerformance) => {
    Alert.alert('Remove top set?', `${item.exerciseName} will be removed from today.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive', onPress: () => {
          void removePerformance(item.id).then(() => setDeleted(item));
        },
      },
    ]);
  };

  const undoDelete = async () => {
    if (!deleted) return;
    await savePerformance({
      exerciseId: deleted.exerciseId,
      performedOn: deleted.performedOn,
      weightKg: deleted.weightKg,
      reps: deleted.reps,
      note: deleted.note,
    });
    setDeleted(null);
  };

  return (
    <Screen>
      <View style={styles.brandRow}>
        <View>
          <AppText variant="label" color={colors.primary} style={styles.brand}>PEAKSET / TODAY</AppText>
          <AppText variant="caption" color={colors.textMuted} style={styles.date}>{friendlyDate}</AppText>
        </View>
        <View style={[styles.avatar, { borderColor: colors.border }]}>
          <Ionicons name="pulse" color={colors.primary} size={21} />
        </View>
      </View>

      <AppText variant="display" style={styles.heroTitle}>
        {todayPerformances.length ? 'Momentum, locked.' : 'Build the trend.'}
      </AppText>
      <AppText color={colors.textMuted} style={styles.heroCopy}>
        {todayPerformances.length
          ? `${summary.topSets} top set${summary.topSets === 1 ? '' : 's'} captured today.`
          : 'Log the strongest set from each exercise. Nothing more.'}
      </AppText>

      <LinearGradient
        colors={colors.background === '#070B0F' ? ['#17251B', '#0E1C22'] : ['#E3F4C7', '#DDF2F7']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.summary, { borderColor: colors.border }]}
      >
        <View style={styles.summaryTop}>
          <View>
            <AppText variant="label" color={colors.textMuted} style={styles.summaryLabel}>STRONGEST ESTIMATE</AppText>
            <View style={styles.metricRow}>
              <AppText variant="display">{formatWeight(convertForDisplay(summary.strongestE1RMKg, unit))}</AppText>
              <AppText color={colors.textMuted} style={styles.metricUnit}>{unit} e1RM</AppText>
            </View>
          </View>
          <View style={[styles.signal, { backgroundColor: `${colors.primary}18` }]}>
            <Ionicons name="trending-up" color={colors.primary} size={24} />
          </View>
        </View>
        <View style={[styles.rule, { backgroundColor: colors.border }]} />
        <View style={styles.summaryStats}>
          <View style={styles.summaryStat}><AppText variant="metric">{summary.topSets}</AppText><AppText variant="caption" color={colors.textMuted}>TOP SETS</AppText></View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.summaryStat}><AppText variant="metric">{summary.totalReps}</AppText><AppText variant="caption" color={colors.textMuted}>WORKING REPS</AppText></View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.summaryStat}><AppText variant="metric">{todayPerformances.length ? 'LIVE' : 'READY'}</AppText><AppText variant="caption" color={colors.textMuted}>STATUS</AppText></View>
        </View>
      </LinearGradient>

      {error ? (
        <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}14`, borderColor: `${colors.danger}55` }]}>
          <Ionicons name="alert-circle" color={colors.danger} size={18} />
          <AppText color={colors.danger} style={styles.errorText}>{error}</AppText>
        </View>
      ) : null}

      <GlassCard style={[styles.coachCard, { borderColor: colors.borderStrong }]}>
        <View style={styles.coachTop}>
          <View style={[styles.coachIcon, { backgroundColor: `${colors.primary}18` }]}><Ionicons name="sparkles" color={colors.primary} size={22} /></View>
          <View style={styles.coachCopy}><AppText variant="caption" color={colors.primary} style={styles.coachEyebrow}>NEXT WORKOUT</AppText><AppText variant="heading">{nextWorkout.title}</AppText><AppText variant="caption" color={colors.textMuted}>{nextWorkout.estimatedMinutes} min · {nextWorkout.muscleGroups.join(' + ') || 'Balanced'} </AppText></View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open Workout Coach" onPress={() => router.push('/workout-coach')} style={[styles.coachArrow, { borderColor: colors.border }]}><Ionicons name="arrow-forward" color={colors.secondary} size={20} /></Pressable>
        </View>
        <View style={[styles.coachRule, { backgroundColor: colors.border }]} />
        <View style={styles.coachFooter}><AppText variant="caption" color={colors.textMuted} style={styles.coachFuel}>{nextWorkout.fuelPrompt}</AppText><Pressable accessibilityRole="button" onPress={() => router.push('/workout-coach')}><AppText variant="caption" color={colors.secondary} style={styles.coachAction}>VIEW PLAN</AppText></Pressable></View>
      </GlassCard>

      <View style={styles.sectionHeader}>
        <AppText variant="heading">Today’s lifts</AppText>
        {todayPerformances.length ? <MetricPill label={`${todayPerformances.length} logged`} tone="info" /> : null}
      </View>

      {!todayPerformances.length ? (
        <EmptyState eyebrow="Zero friction" title="Your first top set starts here" body="Pick an exercise, adjust the previous values, and save. It takes seconds." />
      ) : (
        <View style={styles.groups}>
          {groupedToday.map((section) => (
            <View key={section.muscleGroup}>
              <View style={styles.groupHeader}>
                <AppText variant="label" color={colors.secondary} style={styles.groupLabel}>{section.muscleGroup.toUpperCase()}</AppText>
                <AppText variant="caption" color={colors.textFaint}>{section.performances.length} {section.performances.length === 1 ? 'LIFT' : 'LIFTS'}</AppText>
              </View>
              <View style={styles.list}>
                {section.performances.map((item) => {
                  const history = historyForExercise(item.exerciseId);
                  const priorHistory = history.filter((entry) => entry.id !== item.id);
                  const previous = priorHistory.at(-1) ?? null;
                  const records = getRecordTypes(item, priorHistory);
                  const editLabel = `Edit ${item.exerciseName}, ${formatWeight(convertForDisplay(item.weightKg, unit))} ${unit} for ${item.reps} reps`;
                  const openEditor = () => router.push({ pathname: '/log', params: { exerciseId: item.exerciseId } });
                  return (
                    <GlassCard key={item.id} style={styles.performanceCard}>
                      <View style={styles.cardTop}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={editLabel}
                          onPress={openEditor}
                          style={({ pressed }) => [styles.exerciseInfo, pressed && styles.pressed]}
                        >
                          <AppText variant="heading" style={styles.exerciseName}>{item.exerciseName}</AppText>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${item.exerciseName}`}
                          hitSlop={8}
                          onPress={() => askDelete(item)}
                          style={styles.moreButton}
                        >
                          <Ionicons name="trash-outline" color={colors.textFaint} size={19} />
                        </Pressable>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={editLabel}
                        onPress={openEditor}
                        style={({ pressed }) => [pressed && styles.pressed]}
                      >
                        <View style={styles.setLine}>
                          <AppText variant="metric">{formatWeight(convertForDisplay(item.weightKg, unit))}</AppText>
                          <AppText color={colors.textMuted}>{unit}</AppText>
                          <AppText color={colors.textFaint} style={styles.multiply}>×</AppText>
                          <AppText variant="metric">{item.reps}</AppText>
                          <AppText color={colors.textMuted}>reps</AppText>
                        </View>
                        <View style={styles.cardFooter}>
                          <AppText variant="caption" color={colors.textMuted}>{comparePerformance(item, previous, unit)}</AppText>
                          <View style={styles.recordDots}>
                            {records.includes('weight') ? <MetricPill label="Weight PR" tone="positive" /> : null}
                            {records.includes('repsAtWeight') ? <MetricPill label="Rep PR" tone="positive" /> : null}
                            {records.includes('estimatedStrength') ? <MetricPill label="Strength PR" tone="info" /> : null}
                          </View>
                        </View>
                      </Pressable>
                    </GlassCard>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      )}

      <View style={styles.addButton}>
        <GradientButton
          label="Add exercise"
          accessibilityHint="Opens the fast top-set logger"
          icon={<Ionicons name="add" color={colors.primaryText} size={22} />}
          onPress={() => router.push('/log')}
        />
      </View>

      {deleted ? (
        <View accessibilityLiveRegion="polite" style={[styles.snackbar, { backgroundColor: colors.surfaceRaised, borderColor: colors.borderStrong }]}>
          <AppText style={styles.snackbarText}>{deleted.exerciseName} removed</AppText>
          <Pressable accessibilityRole="button" onPress={() => void undoDelete()}><AppText color={colors.primary} style={styles.undo}>UNDO</AppText></Pressable>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { letterSpacing: 1.8, fontWeight: '700' },
  date: { marginTop: 4 },
  avatar: { width: 44, height: 44, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { marginTop: 28, maxWidth: 330 },
  heroCopy: { marginTop: 8, maxWidth: 310 },
  summary: { marginTop: 26, padding: 20, borderRadius: 26, borderWidth: 1 },
  summaryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  summaryLabel: { fontWeight: '700', letterSpacing: 1.3 },
  metricRow: { flexDirection: 'row', alignItems: 'baseline', gap: 7, marginTop: 7 },
  metricUnit: { fontSize: 13 },
  signal: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  rule: { height: 1, marginVertical: 17 },
  summaryStats: { flexDirection: 'row', alignItems: 'center' },
  summaryStat: { flex: 1, gap: 2 },
  statDivider: { width: 1, height: 34, marginHorizontal: 10 },
  errorBanner: { marginTop: 14, borderWidth: 1, borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  errorText: { flex: 1 },
  coachCard: { marginTop: 18, padding: 16 },
  coachTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  coachIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  coachCopy: { flex: 1, gap: 2 },
  coachEyebrow: { fontWeight: '700', letterSpacing: 1.1 },
  coachArrow: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  coachRule: { height: 1, marginVertical: 13 },
  coachFooter: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  coachFuel: { flex: 1, lineHeight: 17 },
  coachAction: { fontWeight: '700', letterSpacing: 0.7 },
  sectionHeader: { marginTop: 30, marginBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  groups: { gap: 22 },
  groupHeader: { marginBottom: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  groupLabel: { fontWeight: '700', letterSpacing: 1.3 },
  list: { gap: 10 },
  performanceCard: { padding: 17 },
  pressed: { opacity: 0.7 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  exerciseInfo: { flex: 1 },
  exerciseName: { marginTop: 3 },
  moreButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  setLine: { marginTop: 15, flexDirection: 'row', alignItems: 'baseline', gap: 5 },
  multiply: { marginHorizontal: 7 },
  cardFooter: { marginTop: 12, gap: 9 },
  recordDots: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  addButton: { marginTop: 18 },
  snackbar: { marginTop: 12, borderRadius: 15, borderWidth: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  snackbarText: { flex: 1 },
  undo: { fontWeight: '700', letterSpacing: 1 },
});
