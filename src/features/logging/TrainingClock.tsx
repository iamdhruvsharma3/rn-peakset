import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import { usePeakTheme } from '@/theme/ThemeProvider';
import { elapsedSince, formatTrainingTime, remainingSince } from './trainingClockUtils';

type ClockMode = 'stopwatch' | 'timer';

const PRESETS = [5, 10, 20, 30];

export function TrainingClock() {
  const { colors, font } = usePeakTheme();
  const [mode, setMode] = useState<ClockMode>('stopwatch');
  const [now, setNow] = useState(() => Date.now());
  const [stopwatchRunning, setStopwatchRunning] = useState(true);
  const [stopwatchStartedAt, setStopwatchStartedAt] = useState(() => Date.now());
  const [stopwatchBaseline, setStopwatchBaseline] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerStartedAt, setTimerStartedAt] = useState<number | null>(null);
  const [timerBaseline, setTimerBaseline] = useState(600);
  const [timerMinutes, setTimerMinutes] = useState('10');

  const stopwatchSeconds = stopwatchRunning ? stopwatchBaseline + elapsedSince(stopwatchStartedAt, now) : stopwatchBaseline;
  const timerSeconds = timerRunning && timerStartedAt ? remainingSince(timerStartedAt, timerBaseline, now) : timerBaseline;

  useEffect(() => {
    if (!stopwatchRunning && !timerRunning) return;
    const interval = setInterval(() => {
      const timestamp = Date.now();
      if (timerRunning && timerStartedAt && remainingSince(timerStartedAt, timerBaseline, timestamp) === 0) {
        setTimerRunning(false);
        setTimerStartedAt(null);
        setTimerBaseline(0);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setNow(timestamp);
    }, 250);
    return () => clearInterval(interval);
  }, [timerBaseline, timerRunning, timerStartedAt, stopwatchRunning]);

  const timerComplete = timerBaseline === 0 && !timerRunning;
  const timerLabel = useMemo(() => timerComplete ? 'Time block complete' : timerRunning ? 'Time block running' : 'Set a time block', [timerComplete, timerRunning]);

  const switchMode = (next: ClockMode) => {
    setMode(next);
    void Haptics.selectionAsync();
  };

  const toggleStopwatch = () => {
    if (stopwatchRunning) {
      setStopwatchBaseline(stopwatchSeconds);
      setStopwatchRunning(false);
      return;
    }
    setStopwatchStartedAt(Date.now());
    setStopwatchRunning(true);
  };

  const resetStopwatch = () => {
    setStopwatchBaseline(0);
    setStopwatchStartedAt(Date.now());
    setStopwatchRunning(false);
    void Haptics.selectionAsync();
  };

  const applyPreset = (minutes: number) => {
    setTimerMinutes(String(minutes));
    setTimerBaseline(minutes * 60);
    setTimerStartedAt(null);
    setTimerRunning(false);
    void Haptics.selectionAsync();
  };

  const toggleTimer = () => {
    if (timerRunning) {
      setTimerBaseline(timerSeconds);
      setTimerStartedAt(null);
      setTimerRunning(false);
      return;
    }
    const value = Number(timerMinutes);
    const seconds = timerBaseline || Math.round(value * 60);
    if (!Number.isFinite(value) || value <= 0 || value > 120 || seconds <= 0) {
      Alert.alert('Set a timer', 'Choose a length from 1 to 120 minutes.');
      return;
    }
    setTimerBaseline(seconds);
    setTimerStartedAt(Date.now());
    setTimerRunning(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const resetTimer = () => {
    const value = Number(timerMinutes);
    const seconds = Number.isFinite(value) && value > 0 ? Math.round(value * 60) : 600;
    setTimerBaseline(seconds);
    setTimerStartedAt(null);
    setTimerRunning(false);
    void Haptics.selectionAsync();
  };

  return <GlassCard style={[styles.card, { borderColor: mode === 'timer' && timerRunning ? colors.primary : colors.border }]}>
    <View style={styles.cardHeader}>
      <View><AppText variant="label" color={colors.secondary} style={styles.eyebrow}>TRAINING CLOCK</AppText><AppText variant="caption" color={colors.textMuted}>{mode === 'stopwatch' ? 'Track your full session' : timerLabel}</AppText></View>
      <View style={[styles.liveMark, { backgroundColor: `${mode === 'timer' && timerRunning ? colors.primary : colors.secondary}18` }]}><Ionicons name={mode === 'stopwatch' ? 'stopwatch-outline' : 'timer-outline'} color={mode === 'timer' && timerRunning ? colors.primary : colors.secondary} size={20} /></View>
    </View>
    <View style={[styles.modeRow, { backgroundColor: colors.backgroundAlt }]}>
      {(['stopwatch', 'timer'] as ClockMode[]).map((item) => { const active = mode === item; return <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => switchMode(item)} style={[styles.mode, active && { backgroundColor: colors.surface }]}><AppText variant="caption" color={active ? colors.text : colors.textMuted} style={styles.modeText}>{item === 'stopwatch' ? 'STOPWATCH' : 'COUNTDOWN'}</AppText></Pressable>; })}
    </View>
    {mode === 'stopwatch' ? <>
      <AppText accessibilityLabel={`Session elapsed time ${formatTrainingTime(stopwatchSeconds)}`} variant="display" style={styles.clockValue}>{formatTrainingTime(stopwatchSeconds)}</AppText>
      <View style={styles.actions}><Pressable accessibilityRole="button" accessibilityLabel={stopwatchRunning ? 'Pause workout stopwatch' : 'Start workout stopwatch'} onPress={toggleStopwatch} style={[styles.primaryAction, { backgroundColor: colors.primary }]}><Ionicons name={stopwatchRunning ? 'pause' : 'play'} color={colors.primaryText} size={19} /><AppText variant="heading" color={colors.primaryText}>{stopwatchRunning ? 'Pause' : 'Start'}</AppText></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Reset workout stopwatch" onPress={resetStopwatch} style={[styles.resetAction, { borderColor: colors.border }]}><Ionicons name="refresh" color={colors.textMuted} size={20} /></Pressable></View>
    </> : <>
      <AppText accessibilityLabel={`Countdown timer ${formatTrainingTime(timerSeconds)}`} variant="display" color={timerComplete ? colors.primary : colors.text} style={styles.clockValue}>{formatTrainingTime(timerSeconds)}</AppText>
      <View style={styles.timerSetup}><View style={styles.minutesInput}><TextInput accessibilityLabel="Countdown minutes" editable={!timerRunning} keyboardType="number-pad" value={timerMinutes} onChangeText={(value) => { setTimerMinutes(value); if (!timerRunning) setTimerBaseline(Math.max(0, Math.round(Number(value) * 60) || 0)); }} style={[styles.timerInput, { color: colors.text, borderColor: colors.border, fontFamily: font.bold }]} /><AppText variant="caption" color={colors.textMuted}>MINUTES</AppText></View><View style={styles.presets}>{PRESETS.map((preset) => <Pressable key={preset} accessibilityRole="button" accessibilityLabel={`Set ${preset} minute timer`} disabled={timerRunning} onPress={() => applyPreset(preset)} style={[styles.preset, { borderColor: Number(timerMinutes) === preset ? colors.primary : colors.border, backgroundColor: Number(timerMinutes) === preset ? `${colors.primary}18` : colors.backgroundAlt }, timerRunning && styles.disabled]}><AppText variant="caption" color={Number(timerMinutes) === preset ? colors.primary : colors.textMuted}>{preset}m</AppText></Pressable>)}</View></View>
      <View style={styles.actions}><Pressable accessibilityRole="button" accessibilityLabel={timerRunning ? 'Pause countdown timer' : 'Start countdown timer'} onPress={toggleTimer} style={[styles.primaryAction, { backgroundColor: colors.primary }]}><Ionicons name={timerRunning ? 'pause' : 'play'} color={colors.primaryText} size={19} /><AppText variant="heading" color={colors.primaryText}>{timerRunning ? 'Pause' : timerComplete ? 'Restart' : 'Start timer'}</AppText></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Reset countdown timer" onPress={resetTimer} style={[styles.resetAction, { borderColor: colors.border }]}><Ionicons name="refresh" color={colors.textMuted} size={20} /></Pressable></View>
    </>}
  </GlassCard>;
}

const styles = StyleSheet.create({
  card: { marginTop: 15, gap: 13, borderWidth: 1 }, cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, eyebrow: { fontWeight: '700', letterSpacing: 1.2 }, liveMark: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }, modeRow: { minHeight: 42, borderRadius: 13, padding: 3, flexDirection: 'row' }, mode: { flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, modeText: { fontWeight: '700', letterSpacing: 0.7 }, clockValue: { textAlign: 'center', fontSize: 45, lineHeight: 52, letterSpacing: -1.2 }, actions: { flexDirection: 'row', gap: 9 }, primaryAction: { flex: 1, minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }, resetAction: { width: 54, minHeight: 52, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, timerSetup: { flexDirection: 'row', alignItems: 'center', gap: 11 }, minutesInput: { width: 96, alignItems: 'center', gap: 3 }, timerInput: { width: '100%', height: 49, borderWidth: 1, borderRadius: 13, textAlign: 'center', fontSize: 22 }, presets: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, preset: { minWidth: 42, minHeight: 30, borderWidth: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7 }, disabled: { opacity: 0.45 },
});
