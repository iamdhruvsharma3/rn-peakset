import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassCard } from '@/components/ui/GlassCard';
import { MetricPill } from '@/components/ui/MetricPill';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useAppData } from '@/data/AppDataProvider';
import { groupExercisesByMuscle } from '@/data/selectors';
import { calculateE1RM, findPersonalRecords } from '@/domain/strength';
import { convertForDisplay, formatWeight } from '@/domain/units';
import { formatFriendlyDate } from '@/domain/dates';
import { buildChartData, filterByRange, type ProgressMetric, type ProgressRange } from '@/features/progress/chartData';
import { ProgressChart } from '@/features/progress/ProgressChart';
import { usePeakTheme } from '@/theme/ThemeProvider';

export default function ProgressScreen() {
  const { exercises, allPerformances, historyForExercise, recentExerciseIds, unit } = useAppData();
  const { colors } = usePeakTheme();
  const exercisesWithHistory = useMemo(() => {
    const ids = new Set(allPerformances.map((item) => item.exerciseId));
    const recentIndex = new Map(recentExerciseIds.map((id, index) => [id, index]));
    return exercises.filter((item) => ids.has(item.id)).sort((a, b) =>
      (recentIndex.get(a.id) ?? 999) - (recentIndex.get(b.id) ?? 999));
  }, [allPerformances, exercises, recentExerciseIds]);
  const groupedExercisesWithHistory = useMemo(
    () => groupExercisesByMuscle(exercisesWithHistory),
    [exercisesWithHistory],
  );
  const [selectedId, setSelectedId] = useState<string | null>(exercisesWithHistory[0]?.id ?? null);
  const [metric, setMetric] = useState<ProgressMetric>('e1rm');
  const [range, setRange] = useState<ProgressRange>('3M');
  const selected = exercises.find((item) => item.id === selectedId) ?? exercisesWithHistory[0] ?? null;
  const history = selected ? historyForExercise(selected.id) : [];
  const points = history.map(({ performedOn, weightKg, reps }) => ({ performedOn, weightKg, reps }));
  const filtered = filterByRange(points, range);
  const chartData = buildChartData(filtered, metric, unit);
  const records = findPersonalRecords(points);
  const last = history.at(-1);
  const first = history[0];
  const e1rmDelta = first && last
    ? calculateE1RM(last.weightKg, last.reps) - calculateE1RM(first.weightKg, first.reps)
    : 0;

  return (
    <Screen>
      <AppText variant="label" color={colors.primary} style={styles.eyebrow}>PROGRESS / SIGNAL</AppText>
      <Pressable accessibilityRole="button" accessibilityLabel="Open weekly insights" onPress={() => router.push('/insights')} style={[styles.insightsLink, { borderColor: colors.border }]}><Ionicons name="grid-outline" color={colors.secondary} size={17} /><AppText variant="caption" color={colors.secondary}>INSIGHTS</AppText></Pressable>
      <AppText variant="display" style={styles.title}>See what’s moving.</AppText>
      <AppText color={colors.textMuted} style={styles.subtitle}>A clear view of load, reps, and estimated strength.</AppText>

      {!exercisesWithHistory.length ? (
        <View style={styles.emptyWrap}>
          <EmptyState eyebrow="No signal yet" title="Log a lift to draw the first point" body="Your exercise charts are created automatically from top sets." />
          <Pressable accessibilityRole="button" onPress={() => router.push('/log')} style={[styles.emptyAction, { borderColor: colors.primary }]}>
            <AppText color={colors.primary} style={styles.emptyActionText}>LOG FIRST EXERCISE</AppText>
          </Pressable>
        </View>
      ) : (
        <>
          <AppText variant="label" color={colors.textMuted} style={styles.sectionLabel}>SELECT EXERCISE</AppText>
          <View style={styles.exerciseGroups}>
            {groupedExercisesWithHistory.map((section) => (
              <View key={section.muscleGroup}>
                <AppText variant="caption" color={colors.secondary} style={styles.exerciseGroupLabel}>{section.muscleGroup.toUpperCase()}</AppText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.exerciseChips}>
                  {section.exercises.map((exercise) => {
                    const active = exercise.id === selected?.id;
                    return (
                      <Pressable
                        key={exercise.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                  onPress={() => setSelectedId(exercise.id)}
                        style={[
                          styles.exerciseChip,
                          { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border },
                        ]}
                      >
                        <AppText color={active ? colors.primaryText : colors.text} style={styles.exerciseChipText}>{exercise.name}</AppText>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ))}
          </View>

          <View style={styles.exerciseHeader}>
            <View style={styles.exerciseHeaderCopy}>
              <AppText variant="label" color={colors.secondary}>{selected?.muscleGroup.toUpperCase()}</AppText>
              <AppText variant="title" style={styles.exerciseTitle}>{selected?.name}</AppText>
            </View>
            <MetricPill label={`${history.length} point${history.length === 1 ? '' : 's'}`} tone="info" />
          </View>

          <View style={styles.recordGrid}>
            <GlassCard style={styles.recordCard}>
              <Ionicons name="barbell" color={colors.primary} size={19} />
              <AppText variant="metric" style={styles.recordMetric}>{formatWeight(convertForDisplay(records.maxWeightKg, unit))}</AppText>
              <AppText variant="caption" color={colors.textMuted}>WEIGHT PR · {unit}</AppText>
            </GlassCard>
            <GlassCard style={styles.recordCard}>
              <Ionicons name="flash" color={colors.secondary} size={19} />
              <AppText variant="metric" style={styles.recordMetric}>{formatWeight(convertForDisplay(records.maxE1RMKg, unit))}</AppText>
              <AppText variant="caption" color={colors.textMuted}>BEST E1RM · {unit}</AppText>
            </GlassCard>
            <GlassCard style={styles.recordCard}>
              <Ionicons name={e1rmDelta >= 0 ? 'trending-up' : 'trending-down'} color={e1rmDelta >= 0 ? colors.primary : colors.warning} size={19} />
              <AppText variant="metric" style={styles.recordMetric}>{e1rmDelta >= 0 ? '+' : ''}{formatWeight(convertForDisplay(e1rmDelta, unit))}</AppText>
              <AppText variant="caption" color={colors.textMuted}>ALL-TIME CHANGE</AppText>
            </GlassCard>
          </View>

          <GlassCard style={styles.chartCard}>
            <SegmentedControl
              value={metric}
              options={[{ value: 'weight', label: 'Weight' }, { value: 'reps', label: 'Reps' }, { value: 'e1rm', label: 'Est. 1RM' }]}
              onChange={setMetric}
            />
            <View style={styles.rangeRow}>
              {(['1M', '3M', '6M', '1Y', 'ALL'] as ProgressRange[]).map((item) => {
                const active = item === range;
                return (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setRange(item)}
                    style={[styles.rangeButton, active && { backgroundColor: `${colors.secondary}18` }]}
                  >
                    <AppText variant="caption" color={active ? colors.secondary : colors.textFaint} style={styles.rangeText}>{item === 'ALL' ? 'All' : item}</AppText>
                  </Pressable>
                );
              })}
            </View>
            <ProgressChart data={chartData} metric={metric} unit={unit} />
          </GlassCard>

          <View style={styles.historyHeader}>
            <AppText variant="heading">Recent history</AppText>
            <AppText variant="caption" color={colors.textMuted}>TOP SETS</AppText>
          </View>
          <View style={styles.historyList}>
            {[...history].reverse().slice(0, 8).map((item, index) => (
              <View key={item.id} style={[styles.historyRow, index > 0 && { borderTopColor: colors.border, borderTopWidth: 1 }]}>
                <View style={[styles.timelineDot, { backgroundColor: index === 0 ? colors.primary : colors.borderStrong }]} />
                <View style={styles.historyCopy}>
                  <AppText>{formatFriendlyDate(item.performedOn)}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>{formatWeight(convertForDisplay(calculateE1RM(item.weightKg, item.reps), unit))} {unit} estimated</AppText>
                </View>
                <View style={styles.historyValue}>
                  <AppText variant="heading">{formatWeight(convertForDisplay(item.weightKg, unit))} {unit}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>{item.reps} reps</AppText>
                </View>
              </View>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontWeight: '700', letterSpacing: 1.8 },
  insightsLink: { position: 'absolute', top: 0, right: 0, minHeight: 34, borderWidth: 1, borderRadius: 11, paddingHorizontal: 9, flexDirection: 'row', gap: 4, alignItems: 'center' },
  title: { marginTop: 8 },
  subtitle: { marginTop: 7, maxWidth: 330 },
  emptyWrap: { marginTop: 32 },
  emptyAction: { marginTop: 14, minHeight: 52, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  emptyActionText: { fontWeight: '700', letterSpacing: 1 },
  sectionLabel: { marginTop: 28, marginBottom: 10, fontWeight: '700', letterSpacing: 1.3 },
  exerciseGroups: { gap: 12 },
  exerciseGroupLabel: { marginBottom: 6, fontWeight: '700', letterSpacing: 1.1 },
  exerciseChips: { gap: 8, paddingRight: 20 },
  exerciseChip: { minHeight: 42, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  exerciseChipText: { fontWeight: '600' },
  exerciseHeader: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 28 },
  exerciseHeaderCopy: { flex: 1 },
  exerciseTitle: { marginTop: 4 },
  recordGrid: { flexDirection: 'row', gap: 8, marginTop: 16 },
  recordCard: { flex: 1, padding: 13, minWidth: 0 },
  recordMetric: { marginTop: 9, fontSize: 22 },
  chartCard: { marginTop: 12, padding: 14, overflow: 'hidden' },
  rangeRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 12, gap: 3 },
  rangeButton: { minWidth: 44, minHeight: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rangeText: { fontWeight: '700' },
  historyHeader: { marginTop: 28, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  historyList: { marginTop: 10 },
  historyRow: { minHeight: 70, flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  timelineDot: { width: 9, height: 9, borderRadius: 5, marginRight: 12 },
  historyCopy: { flex: 1, gap: 2 },
  historyValue: { alignItems: 'flex-end', gap: 2 },
});
