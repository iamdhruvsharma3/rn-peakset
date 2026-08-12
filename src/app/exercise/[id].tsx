import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import { Screen } from '@/components/ui/Screen';
import { useAppData } from '@/data/AppDataProvider';
import { calculateE1RM, findPersonalRecords } from '@/domain/strength';
import { getOverloadSuggestion } from '@/features/insights/analytics';
import { usePeakTheme } from '@/theme/ThemeProvider';

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { exercises, historyForExercise, dailyTargets, unit } = useAppData(); const { colors } = usePeakTheme();
  const exercise = exercises.find((item) => item.id === id); const history = useMemo(() => historyForExercise(id), [historyForExercise, id]); const records = findPersonalRecords(history); const last = history.at(-1);
  if (!exercise) return null;
  return <Screen><View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}><Ionicons name="arrow-back" color={colors.text} size={24} /></Pressable><AppText variant="label" color={colors.secondary} style={styles.eyebrow}>{exercise.muscleGroup.toUpperCase()} / MOVEMENT</AppText></View><AppText variant="display" style={styles.title}>{exercise.name}</AppText><GlassCard style={styles.suggestion}><Ionicons name="flash" color={colors.primary} size={23} /><View style={styles.suggestionCopy}><AppText variant="label" color={colors.primary}>NEXT-SESSION SUGGESTION</AppText><AppText variant="heading">{getOverloadSuggestion(last, dailyTargets.deload)}</AppText></View></GlassCard><View style={styles.prGrid}><GlassCard style={styles.pr}><AppText variant="metric">{records.maxWeightKg}</AppText><AppText variant="caption" color={colors.textMuted}>{unit} WEIGHT PR</AppText></GlassCard><GlassCard style={styles.pr}><AppText variant="metric">{Math.round(records.maxE1RMKg)}</AppText><AppText variant="caption" color={colors.textMuted}>{unit} EST. 1RM</AppText></GlassCard></View><View style={styles.sectionHeader}><AppText variant="heading">Technique cues</AppText><Ionicons name="bulb-outline" color={colors.secondary} size={19} /></View><GlassCard style={styles.cues}><AppText>• Control the lowering phase and keep the target muscle under tension.</AppText><AppText>• Use a stable range of motion you can repeat with good form.</AppText><AppText>• Stop the set if technique breaks down.</AppText></GlassCard><View style={styles.sectionHeader}><AppText variant="heading">Recent history</AppText><AppText variant="caption" color={colors.textMuted}>{history.length} POINTS</AppText></View><View style={styles.history}>{[...history].reverse().slice(0, 8).map((item) => <GlassCard key={item.id} style={styles.row}><View><AppText variant="heading">{item.weightKg} {unit} × {item.reps}</AppText><AppText variant="caption" color={colors.textMuted}>{item.performedOn} · {Math.round(calculateE1RM(item.weightKg, item.reps))} {unit} e1RM</AppText></View><AppText variant="caption" color={colors.secondary}>{item.note || 'Top set'}</AppText></GlassCard>)}</View></Screen>;
}
const styles = StyleSheet.create({ header: { flexDirection: 'row', alignItems: 'center', gap: 12 }, eyebrow: { fontWeight: '700', letterSpacing: 1.3 }, title: { marginTop: 18 }, suggestion: { marginTop: 24, flexDirection: 'row', gap: 12, alignItems: 'center' }, suggestionCopy: { flex: 1, gap: 5 }, prGrid: { flexDirection: 'row', gap: 10, marginTop: 12 }, pr: { flex: 1, padding: 14 }, sectionHeader: { marginTop: 28, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, cues: { gap: 9 }, history: { gap: 8 }, row: { minHeight: 64, padding: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 } });
