import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import { Screen } from '@/components/ui/Screen';
import { useAppData } from '@/data/AppDataProvider';
import { getWeeklyVolume } from '@/features/insights/analytics';
import { usePeakTheme } from '@/theme/ThemeProvider';

export default function InsightsScreen() {
  const { allPerformances, workoutSets, workoutSessions, bodyMeasurements, dailyTargets, setDailyTargets, calorieEntries, waterEntries, supplementLogs, supplements } = useAppData();
  const { colors } = usePeakTheme();
  const recapRef = React.useRef<View>(null);
  const volume = useMemo(() => getWeeklyVolume(workoutSets, allPerformances), [allPerformances, workoutSets]);
  const weightData = bodyMeasurements.filter((item) => item.bodyWeightKg != null).map((item) => ({ value: item.bodyWeightKg ?? 0, label: item.measuredOn.slice(5) }));
  const activeSessions = workoutSessions.filter((item) => item.completedAt).slice(0, 7);
  const calories = calorieEntries.reduce((sum, item) => sum + item.calories, 0);
  const water = waterEntries.reduce((sum, item) => sum + item.amountMl, 0);
  const shareRecap = async () => {
    if (!recapRef.current || !(await Sharing.isAvailableAsync())) return;
    const uri = await captureRef(recapRef, { format: 'png', quality: 0.95, result: 'tmpfile' });
    await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your PeakSet weekly recap' });
  };
  return <Screen>
    <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}><Ionicons name="arrow-back" color={colors.text} size={24} /></Pressable><AppText variant="label" color={colors.primary} style={styles.eyebrow}>WEEKLY / INSIGHTS</AppText></View>
    <AppText variant="display" style={styles.title}>Your trend, decoded.</AppText>
    <GlassCard style={styles.calendar}><View style={styles.calendarHeader}><AppText variant="heading">Training calendar</AppText><AppText variant="caption" color={colors.textMuted}>{activeSessions.length} SESSIONS</AppText></View><View style={styles.days}>{['M','T','W','T','F','S','S'].map((day, index) => <View key={`${day}-${index}`} style={styles.day}><AppText variant="caption" color={colors.textMuted}>{day}</AppText><View style={[styles.dayDot, { backgroundColor: activeSessions[index] ? colors.primary : colors.border }]} /></View>)}</View><AppText variant="caption" color={colors.textMuted}>Each active day represents a completed workout session. Muscle balance is below.</AppText></GlassCard>
    <View style={styles.sectionHeader}><AppText variant="heading">Muscle volume</AppText><AppText variant="caption" color={colors.textMuted}>THIS WEEK</AppText></View><GlassCard style={styles.volumeCard}>{volume.length ? volume.map((item) => { const status = item.sets < 6 ? 'BUILD' : item.sets > 18 ? 'HIGH' : 'BALANCED'; return <View key={item.muscleGroup} style={styles.volumeRow}><View style={styles.volumeTitle}><AppText variant="heading">{item.muscleGroup}</AppText><AppText variant="caption" color={colors.textMuted}>{item.sets} sets · {Math.round(item.volumeKg)} kg volume</AppText></View><AppText variant="caption" color={status === 'BALANCED' ? colors.primary : status === 'HIGH' ? colors.warning : colors.secondary}>{status}</AppText></View>; }) : <AppText color={colors.textMuted}>Complete a multi-set workout to map muscle volume.</AppText>}</GlassCard>
    <GlassCard style={styles.recovery}><View style={styles.recoveryCopy}><AppText variant="heading">Deload / recovery mode</AppText><AppText color={colors.textMuted}>Keep recommendations 20% lighter during a recovery week.</AppText></View><Pressable accessibilityRole="switch" accessibilityState={{ checked: dailyTargets.deload }} onPress={() => void setDailyTargets({ ...dailyTargets, deload: !dailyTargets.deload })} style={[styles.switch, { backgroundColor: dailyTargets.deload ? colors.primary : colors.border }]}><View style={[styles.switchDot, { alignSelf: dailyTargets.deload ? 'flex-end' : 'flex-start', backgroundColor: dailyTargets.deload ? colors.primaryText : colors.textFaint }]} /></Pressable></GlassCard>
    <View style={styles.sectionHeader}><AppText variant="heading">Body-weight trend</AppText><Pressable accessibilityRole="button" onPress={() => router.push('/measurements')}><AppText variant="caption" color={colors.secondary}>MEASUREMENTS</AppText></Pressable></View><GlassCard style={styles.chart}>{weightData.length > 1 ? <LineChart data={weightData} width={280} height={170} color={colors.secondary} thickness={3} areaChart startFillColor={colors.secondary} endFillColor={colors.background} startOpacity={0.2} endOpacity={0.01} dataPointsColor={colors.primary} /> : <AppText color={colors.textMuted}>Log two body-weight check-ins to draw your private trend line.</AppText>}</GlassCard>
    <View ref={recapRef} collapsable={false}><GlassCard style={styles.recap}><AppText variant="label" color={colors.primary} style={styles.eyebrow}>WEEKLY RECAP</AppText><AppText variant="title">{activeSessions.length} sessions. {allPerformances.length} strength points.</AppText><View style={styles.recapStats}><AppText color={colors.textMuted}>{calories} kcal logged</AppText><AppText color={colors.textMuted}>{(water / 1000).toFixed(1)}L water</AppText><AppText color={colors.textMuted}>{supplementLogs.length}/{supplements.length} supplements today</AppText></View><Pressable accessibilityRole="button" accessibilityLabel="Share weekly recap" onPress={() => void shareRecap()} style={[styles.share, { borderColor: `${colors.primary}88` }]}><Ionicons name="share-outline" color={colors.primary} size={18} /><AppText variant="label" color={colors.primary}>SHARE RECAP</AppText></Pressable></GlassCard></View>
  </Screen>;
}
const styles = StyleSheet.create({ header: { flexDirection: 'row', alignItems: 'center', gap: 12 }, eyebrow: { fontWeight: '700', letterSpacing: 1.4 }, title: { marginTop: 18 }, calendar: { marginTop: 22, gap: 15 }, calendarHeader: { flexDirection: 'row', justifyContent: 'space-between' }, days: { flexDirection: 'row', justifyContent: 'space-between' }, day: { alignItems: 'center', gap: 8 }, dayDot: { width: 28, height: 28, borderRadius: 14 }, sectionHeader: { marginTop: 28, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, volumeCard: { gap: 12 }, volumeRow: { flexDirection: 'row', alignItems: 'center' }, volumeTitle: { flex: 1, gap: 2 }, recovery: { marginTop: 18, flexDirection: 'row', alignItems: 'center' }, recoveryCopy: { flex: 1, gap: 5 }, switch: { width: 48, height: 29, borderRadius: 15, padding: 4 }, switchDot: { width: 21, height: 21, borderRadius: 11 }, chart: { minHeight: 200, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }, recap: { marginTop: 24, gap: 9 }, recapStats: { gap: 3 }, share: { alignSelf: 'flex-start', minHeight: 37, borderRadius: 11, borderWidth: 1, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6 } });
