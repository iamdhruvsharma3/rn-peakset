import Ionicons from '@expo/vector-icons/Ionicons';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useAppData, type ThemePreference } from '@/data/AppDataProvider';
import { getPreference, setPreference } from '@/data/repositories';
import type { WeightUnit } from '@/domain/models';
import { createBackupDocument, parseBackupDocument, restoreBackupDocument } from '@/services/backupService';
import { createHistoryCsv } from '@/services/csvService';
import { cancelReminder, scheduleDailyReminder } from '@/services/notifications';
import { usePeakTheme } from '@/theme/ThemeProvider';

function SettingAction({
  icon,
  title,
  body,
  onPress,
  danger = false,
  disabled = false,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  body: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  const { colors } = usePeakTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={body}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <View style={[styles.actionIcon, { backgroundColor: `${danger ? colors.danger : colors.secondary}14` }]}>
        <Ionicons name={icon} color={danger ? colors.danger : colors.secondary} size={21} />
      </View>
      <View style={styles.actionCopy}>
        <AppText variant="heading" color={danger ? colors.danger : colors.text}>{title}</AppText>
        <AppText variant="caption" color={colors.textMuted}>{body}</AppText>
      </View>
      <Ionicons name="chevron-forward" color={colors.textFaint} size={18} />
    </Pressable>
  );
}

type ReminderKind = 'supplements' | 'water' | 'workout';
type ReminderConfig = { enabled: boolean; hour: number; minute: number };

const REMINDER_DETAILS: Record<ReminderKind, { title: string; body: string; icon: React.ComponentProps<typeof Ionicons>['name']; label: string }> = {
  supplements: { label: 'Supplement reminder', icon: 'medical-outline', title: 'PeakSet supplement check', body: 'Take a moment to complete today’s stack.' },
  water: { label: 'Hydration reminder', icon: 'water-outline', title: 'PeakSet hydration check', body: 'A glass of water keeps the day moving.' },
  workout: { label: 'Workout reminder', icon: 'barbell-outline', title: 'PeakSet workout check', body: 'Your training window is open.' },
};

const DEFAULT_REMINDERS: Record<ReminderKind, ReminderConfig> = {
  supplements: { enabled: false, hour: 9, minute: 0 },
  water: { enabled: false, hour: 14, minute: 0 },
  workout: { enabled: false, hour: 18, minute: 0 },
};

function formatReminderTime({ hour, minute }: ReminderConfig): string {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(2026, 0, 1, hour, minute));
}

export default function SettingsScreen() {
  const {
    exercises,
    allPerformances,
    dailyTargets,
    unit,
    setUnit,
    themePreference,
    setThemePreference,
    database,
    refresh,
    resetAllData,
    getExercisesForBackup,
    getFuelForBackup,
  } = useAppData();
  const { colors } = usePeakTheme();
  const [working, setWorking] = useState(false);
  const [reminderWorking, setReminderWorking] = useState(false);
  const [reminders, setReminders] = useState<Record<ReminderKind, ReminderConfig>>(DEFAULT_REMINDERS);
  const [expandedReminder, setExpandedReminder] = useState<ReminderKind | null>(null);

  useEffect(() => {
    if (!database) return;
    void Promise.all((Object.keys(DEFAULT_REMINDERS) as ReminderKind[]).map(async (kind) => {
      const saved = await getPreference(database, `reminder.${kind}.settings`);
      if (!saved) return [kind, DEFAULT_REMINDERS[kind]] as const;
      try { return [kind, { ...DEFAULT_REMINDERS[kind], ...JSON.parse(saved) } as ReminderConfig] as const; } catch { return [kind, DEFAULT_REMINDERS[kind]] as const; }
    })).then((entries) => setReminders(Object.fromEntries(entries) as Record<ReminderKind, ReminderConfig>));
  }, [database]);

  const saveReminder = async (kind: ReminderKind, next: ReminderConfig) => {
    if (!database) return;
    setReminderWorking(true);
    try {
      const existingId = await getPreference(database, `reminder.${kind}.notificationId`);
      await cancelReminder(existingId);
      const details = REMINDER_DETAILS[kind];
      const identifier = next.enabled ? await scheduleDailyReminder(next.hour, next.minute, details.title, details.body) : null;
      if (next.enabled && !identifier) {
        Alert.alert('Notifications unavailable', 'Enable notifications in system settings, then turn this reminder on again.');
        return;
      }
      await Promise.all([
        setPreference(database, `reminder.${kind}.settings`, JSON.stringify(next)),
        setPreference(database, `reminder.${kind}.notificationId`, identifier ?? ''),
      ]);
      setReminders((current) => ({ ...current, [kind]: next }));
    } finally { setReminderWorking(false); }
  };

  const adjustReminder = (kind: ReminderKind, field: 'hour' | 'minute', delta: number) => {
    const current = reminders[kind];
    const minutesFromStart = (current.hour * 60 + current.minute + delta + 1440) % 1440;
    const next = field === 'hour'
      ? { ...current, hour: Math.floor(minutesFromStart / 60), minute: current.minute }
      : { ...current, hour: Math.floor(minutesFromStart / 60), minute: minutesFromStart % 60 };
    void saveReminder(kind, next);
  };

  const shareFile = async (fileName: string, content: string, mimeType: string) => {
    if (!(await Sharing.isAvailableAsync())) {
      Alert.alert('Sharing unavailable', 'This device cannot open the system share sheet.');
      return;
    }
    const file = new File(Paths.cache, fileName);
    file.create({ overwrite: true });
    file.write(content);
    await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: 'Export from PeakSet' });
  };

  const exportBackup = async () => {
    setWorking(true);
    try {
      const backupExercises = await getExercisesForBackup();
      const fuelBackup = await getFuelForBackup();
      const document = createBackupDocument(backupExercises, allPerformances, {
        weightUnit: unit,
        theme: themePreference,
        calorieTarget: String(dailyTargets.calories),
        waterTargetMl: String(dailyTargets.waterMl),
      }, undefined, fuelBackup);
      await shareFile(`peakset-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(document, null, 2), 'application/json');
    } catch {
      Alert.alert('Backup failed', 'PeakSet could not create the backup file.');
    } finally {
      setWorking(false);
    }
  };

  const restore = async () => {
    if (!database) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset) return;
      const content = await new File(asset.uri).text();
      const document = parseBackupDocument(content);
      Alert.alert('Replace local data?', `This backup contains ${document.performances.length} top sets. Your current local data will be replaced.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restore', style: 'destructive', onPress: () => {
            setWorking(true);
            void restoreBackupDocument(database, document)
              .then(refresh)
              .then(() => Alert.alert('Restore complete', 'Your PeakSet history is ready.'))
              .catch(() => Alert.alert('Restore failed', 'No local data was changed.'))
              .finally(() => setWorking(false));
          },
        },
      ]);
    } catch {
      Alert.alert('Invalid backup', 'Choose a valid PeakSet JSON backup file.');
    }
  };

  const exportCsv = async () => {
    setWorking(true);
    try {
      await shareFile(`peakset-history-${new Date().toISOString().slice(0, 10)}.csv`, createHistoryCsv(allPerformances), 'text/csv');
    } catch {
      Alert.alert('Export failed', 'PeakSet could not create the CSV file.');
    } finally {
      setWorking(false);
    }
  };

  const askReset = () => {
    Alert.alert('Reset all local data?', 'This permanently removes every top set and custom exercise. Export a backup first if needed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset everything', style: 'destructive', onPress: () => {
          setWorking(true);
          void resetAllData().finally(() => setWorking(false));
        },
      },
    ]);
  };

  return (
    <Screen>
      <AppText variant="label" color={colors.primary} style={styles.eyebrow}>PEAKSET / CONTROL</AppText>
      <AppText variant="display" style={styles.title}>Tune your setup.</AppText>
      <AppText color={colors.textMuted} style={styles.subtitle}>Everything stays on this device until you export it.</AppText>

      <AppText variant="label" color={colors.textMuted} style={styles.sectionLabel}>WEIGHT UNIT</AppText>
      <SegmentedControl<WeightUnit>
        value={unit}
        options={[{ value: 'kg', label: 'Kilograms' }, { value: 'lb', label: 'Pounds' }]}
        onChange={(value) => void setUnit(value)}
      />

      <AppText variant="label" color={colors.textMuted} style={styles.sectionLabel}>APPEARANCE</AppText>
      <SegmentedControl<ThemePreference>
        value={themePreference}
        options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }, { value: 'system', label: 'System' }]}
        onChange={(value) => void setThemePreference(value)}
      />

      <View style={styles.dataHeader}>
        <View>
          <AppText variant="label" color={colors.textMuted} style={styles.sectionLabelNoMargin}>YOUR DATA</AppText>
          <AppText variant="caption" color={colors.textFaint}>{allPerformances.length} TOP SETS · {exercises.length} EXERCISES</AppText>
        </View>
        <View style={[styles.localBadge, { backgroundColor: `${colors.primary}14`, borderColor: `${colors.primary}44` }]}>
          <Ionicons name="phone-portrait" color={colors.primary} size={14} />
          <AppText variant="caption" color={colors.primary} style={styles.localText}>LOCAL ONLY</AppText>
        </View>
      </View>
      <GlassCard style={styles.dataCard}>
        <SettingAction icon="shield-checkmark-outline" title="Create backup" body="Export a restorable JSON copy" disabled={working} onPress={() => void exportBackup()} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <SettingAction icon="cloud-upload-outline" title="Restore backup" body="Replace local data from a PeakSet file" disabled={working} onPress={() => void restore()} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <SettingAction icon="document-text-outline" title="Export CSV" body="Open workout history in a spreadsheet" disabled={working} onPress={() => void exportCsv()} />
      </GlassCard>

      <GlassCard style={styles.privacyCard}>
        <Ionicons name="lock-closed" color={colors.primary} size={24} />
        <View style={styles.privacyCopy}>
          <AppText variant="heading">Private by design</AppText>
          <AppText color={colors.textMuted}>No login, analytics, cloud database, or background network connection.</AppText>
        </View>
      </GlassCard>

      <View style={styles.dataHeader}>
        <View><AppText variant="label" color={colors.textMuted} style={styles.sectionLabelNoMargin}>LOCAL REMINDERS</AppText><AppText variant="caption" color={colors.textFaint}>Optional scheduled notifications</AppText></View>
      </View>
      <GlassCard style={styles.dataCard}>
        {(Object.keys(REMINDER_DETAILS) as ReminderKind[]).map((kind, index) => {
          const details = REMINDER_DETAILS[kind];
          const reminder = reminders[kind];
          const expanded = expandedReminder === kind;
          return <React.Fragment key={kind}>
            {index ? <View style={[styles.divider, { backgroundColor: colors.border }]} /> : null}
            <Pressable accessibilityRole="button" accessibilityLabel={`Configure ${details.label}`} disabled={reminderWorking} onPress={() => setExpandedReminder(expanded ? null : kind)} style={({ pressed }) => [styles.action, pressed && styles.pressed, reminderWorking && styles.disabled]}>
              <View style={[styles.actionIcon, { backgroundColor: `${colors.secondary}14` }]}><Ionicons name={details.icon} color={colors.secondary} size={21} /></View>
              <View style={styles.actionCopy}><AppText variant="heading">{details.label}</AppText><AppText variant="caption" color={colors.textMuted}>{reminder.enabled ? `Daily at ${formatReminderTime(reminder)}` : 'Off — choose a daily time'}</AppText></View>
              <Ionicons name={expanded ? 'chevron-up' : 'chevron-forward'} color={colors.textFaint} size={18} />
            </Pressable>
            {expanded ? <View style={[styles.reminderEditor, { borderTopColor: colors.border }]}>
              <View style={styles.reminderTop}><View><AppText variant="label" color={colors.textMuted}>DAILY TIME</AppText><AppText variant="metric">{formatReminderTime(reminder)}</AppText></View><Pressable accessibilityRole="switch" accessibilityState={{ checked: reminder.enabled }} onPress={() => void saveReminder(kind, { ...reminder, enabled: !reminder.enabled })} style={[styles.switch, { backgroundColor: reminder.enabled ? colors.primary : colors.border }]}><View style={[styles.switchThumb, { alignSelf: reminder.enabled ? 'flex-end' : 'flex-start', backgroundColor: reminder.enabled ? colors.primaryText : colors.textFaint }]} /></Pressable></View>
              <View style={styles.timeControls}><Pressable accessibilityRole="button" accessibilityLabel={`Move ${details.label} one hour earlier`} onPress={() => adjustReminder(kind, 'hour', -60)} style={[styles.timeButton, { borderColor: colors.border }]}><Ionicons name="remove" color={colors.text} size={20} /><AppText variant="caption">1 HOUR</AppText></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Move ${details.label} fifteen minutes earlier`} onPress={() => adjustReminder(kind, 'minute', -15)} style={[styles.timeButton, { borderColor: colors.border }]}><Ionicons name="remove" color={colors.text} size={20} /><AppText variant="caption">15 MIN</AppText></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Move ${details.label} fifteen minutes later`} onPress={() => adjustReminder(kind, 'minute', 15)} style={[styles.timeButton, { borderColor: colors.border }]}><Ionicons name="add" color={colors.primary} size={20} /><AppText variant="caption">15 MIN</AppText></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`Move ${details.label} one hour later`} onPress={() => adjustReminder(kind, 'hour', 60)} style={[styles.timeButton, { borderColor: colors.border }]}><Ionicons name="add" color={colors.primary} size={20} /><AppText variant="caption">1 HOUR</AppText></Pressable></View>
              <AppText variant="caption" color={colors.textFaint}>Turning this on asks for notification permission the first time. Changes are saved automatically.</AppText>
            </View> : null}
          </React.Fragment>;
        })}
      </GlassCard>

      <View style={styles.dangerWrap}>
        <SettingAction icon="trash-outline" title="Reset local data" body="Permanently clear history and custom exercises" danger disabled={working} onPress={askReset} />
      </View>

      <View style={styles.footer}>
        <View style={[styles.footerMark, { borderColor: colors.primary }]} />
        <AppText variant="caption" color={colors.textFaint}>PEAKSET 1.0 · BUILT FOR THE NEXT REP</AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  eyebrow: { fontWeight: '700', letterSpacing: 1.8 },
  title: { marginTop: 8 },
  subtitle: { marginTop: 7, maxWidth: 330 },
  sectionLabel: { marginTop: 28, marginBottom: 10, fontWeight: '700', letterSpacing: 1.3 },
  sectionLabelNoMargin: { marginBottom: 4, fontWeight: '700', letterSpacing: 1.3 },
  dataHeader: { marginTop: 30, marginBottom: 10, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  localBadge: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: 4 },
  localText: { fontWeight: '700' },
  dataCard: { paddingVertical: 3, paddingHorizontal: 15 },
  action: { minHeight: 76, flexDirection: 'row', alignItems: 'center' },
  actionIcon: { width: 43, height: 43, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  actionCopy: { flex: 1, marginLeft: 12, gap: 2 },
  divider: { height: 1, marginLeft: 55 },
  reminderEditor: { marginLeft: 55, paddingTop: 13, paddingBottom: 15, borderTopWidth: 1, gap: 12 },
  reminderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switch: { width: 48, height: 29, borderRadius: 15, padding: 4 },
  switchThumb: { width: 21, height: 21, borderRadius: 11 },
  timeControls: { flexDirection: 'row', gap: 6 },
  timeButton: { flex: 1, minHeight: 52, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center', gap: 2 },
  pressed: { opacity: 0.62 },
  disabled: { opacity: 0.45 },
  privacyCard: { marginTop: 14, flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  privacyCopy: { flex: 1, gap: 5 },
  dangerWrap: { marginTop: 20 },
  footer: { marginTop: 35, alignItems: 'center', gap: 12 },
  footerMark: { width: 22, height: 22, borderRadius: 7, borderWidth: 4, transform: [{ rotate: '45deg' }] },
});
