import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import { GradientButton } from '@/components/ui/GradientButton';
import { Screen } from '@/components/ui/Screen';
import { useAppData } from '@/data/AppDataProvider';
import { searchExercises } from '@/data/selectors';
import { usePeakTheme } from '@/theme/ThemeProvider';

export default function WorkoutsScreen() {
  const { workoutTemplates, workoutSessions, workoutSets, exercises, startWorkout, createTemplate, deleteTemplate } = useAppData();
  const { colors, font } = usePeakTheme();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [movementQuery, setMovementQuery] = useState('');
  const recent = useMemo(() => workoutSessions.slice(0, 3), [workoutSessions]);
  const matchingExercises = useMemo(
    () => searchExercises(exercises, movementQuery),
    [exercises, movementQuery],
  );
  const selectedExercises = useMemo(
    () => selectedIds
      .map((exerciseId) => exercises.find((exercise) => exercise.id === exerciseId))
      .filter((exercise): exercise is (typeof exercises)[number] => Boolean(exercise)),
    [exercises, selectedIds],
  );
  const start = async (template?: { id: string; name: string }) => {
    try {
      const session = await startWorkout({ name: template?.name ?? 'Free workout', templateId: template?.id });
      router.push({ pathname: '/workout/[id]', params: { id: session.id, templateId: template?.id ?? '' } });
    } catch { Alert.alert('Workout not started', 'Please try again.'); }
  };
  const saveTemplate = async () => {
    if (name.trim().length < 2 || !selectedIds.length) { Alert.alert('Add a routine', 'Give it a name and choose at least one exercise.'); return; }
    await createTemplate({ name, exerciseIds: selectedIds, description: `${selectedIds.length} movements` });
    setName(''); setSelectedIds([]); setMovementQuery(''); setCreating(false);
  };
  const confirmDelete = (template: { id: string; name: string }) => {
    Alert.alert(
      `Delete ${template.name}?`,
      'This removes the routine and its movements. Your completed workout history will stay intact.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete routine',
          style: 'destructive',
          onPress: () => {
            void deleteTemplate(template.id).catch(() => Alert.alert('Routine not deleted', 'Please try again.'));
          },
        },
      ],
    );
  };
  return (
    <Screen>
      <AppText variant="label" color={colors.primary} style={styles.eyebrow}>WORKOUTS / ROUTINES</AppText>
      <AppText variant="display" style={styles.title}>Train with intent.</AppText>
      <AppText color={colors.textMuted} style={styles.subtitle}>Start a template for structure, or keep it open with a free workout.</AppText>
      <GradientButton label="Start free workout" icon={<Ionicons name="play" color={colors.primaryText} size={18} />} onPress={() => void start()} />
      <View style={styles.sectionHeader}><AppText variant="heading">Your routines</AppText><Pressable accessibilityRole="button" accessibilityLabel="Create workout routine" onPress={() => { setCreating((visible) => !visible); setMovementQuery(''); }} style={[styles.iconButton, { borderColor: colors.border }]}><Ionicons name={creating ? 'close' : 'add'} color={colors.text} size={22} /></Pressable></View>
      {creating ? <GlassCard style={styles.creator}>
        <AppText variant="label" color={colors.textMuted} style={styles.chooseLabel}>ROUTINE NAME</AppText>
        <TextInput accessibilityLabel="Routine name" placeholder="Upper strength" placeholderTextColor={colors.textFaint} value={name} onChangeText={setName} style={[styles.input, { color: colors.text, borderColor: colors.border, fontFamily: font.regular }]} />
        {selectedExercises.length ? <View style={styles.selectedBlock}>
          <AppText variant="label" color={colors.textMuted} style={styles.chooseLabel}>SELECTED MOVEMENTS</AppText>
          <View style={styles.exerciseGrid}>{selectedExercises.map((exercise) => <Pressable key={exercise.id} accessibilityRole="button" accessibilityLabel={`Remove ${exercise.name} from routine`} onPress={() => setSelectedIds((ids) => ids.filter((id) => id !== exercise.id))} style={[styles.exerciseChip, { borderColor: colors.primary, backgroundColor: `${colors.primary}20` }]}><Ionicons name="checkmark" color={colors.primary} size={15} /><AppText variant="caption" color={colors.primary}>{exercise.name}</AppText></Pressable>)}</View>
        </View> : null}
        <AppText variant="label" color={colors.textMuted} style={styles.chooseLabel}>CHOOSE MOVEMENTS</AppText>
        <View style={[styles.movementSearch, { borderColor: colors.border, backgroundColor: colors.backgroundAlt }]}>
          <Ionicons name="search" color={colors.textMuted} size={19} />
          <TextInput accessibilityLabel="Search movements for routine" placeholder="Search exercise or muscle" placeholderTextColor={colors.textFaint} value={movementQuery} onChangeText={setMovementQuery} style={[styles.searchInput, { color: colors.text, fontFamily: font.regular }]} />
          {movementQuery ? <Pressable accessibilityRole="button" accessibilityLabel="Clear movement search" hitSlop={8} onPress={() => setMovementQuery('')}><Ionicons name="close-circle" color={colors.textMuted} size={20} /></Pressable> : null}
        </View>
        <View style={styles.movementSummary}><AppText variant="caption" color={colors.textMuted}>{movementQuery ? `${matchingExercises.length} MATCHES` : `${matchingExercises.length} MOVEMENTS`}</AppText><AppText variant="caption" color={colors.primary}>{selectedIds.length} SELECTED</AppText></View>
        {matchingExercises.length ? <View style={styles.exerciseGrid}>{matchingExercises.map((exercise) => { const selected = selectedIds.includes(exercise.id); return <Pressable key={exercise.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} onPress={() => setSelectedIds((ids) => selected ? ids.filter((id) => id !== exercise.id) : [...ids, exercise.id])} style={[styles.exerciseChip, { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? `${colors.primary}20` : colors.backgroundAlt }]}>{selected ? <Ionicons name="checkmark" color={colors.primary} size={15} /> : null}<AppText variant="caption" color={selected ? colors.primary : colors.textMuted}>{exercise.name}</AppText></Pressable>; })}</View> : <AppText variant="caption" color={colors.textMuted} style={styles.emptySearch}>No movements match that search.</AppText>}
        <GradientButton label="Save routine" onPress={() => void saveTemplate()} />
      </GlassCard> : null}
      <View style={styles.templateList}>{workoutTemplates.map((template) => <GlassCard key={template.id} style={styles.templateCard}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Start ${template.name} workout`} onPress={() => void start(template)} style={({ pressed }) => [styles.templateStart, pressed && styles.pressed]}>
          <View style={[styles.templateMark, { backgroundColor: `${template.color}26` }]}><Ionicons name="flash" color={template.color} size={22} /></View>
          <View style={styles.templateCopy}><AppText variant="heading">{template.name}</AppText><AppText variant="caption" color={colors.textMuted}>{template.description}</AppText></View>
          <Ionicons name="play-circle" color={colors.primary} size={28} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${template.name} routine`} hitSlop={8} onPress={() => confirmDelete(template)} style={({ pressed }) => [styles.deleteButton, { borderColor: colors.border, backgroundColor: colors.backgroundAlt }, pressed && styles.pressed]}>
          <Ionicons name="trash-outline" color={colors.danger} size={19} />
        </Pressable>
      </GlassCard>)}</View>
      <View style={styles.sectionHeader}><AppText variant="heading">Recent sessions</AppText><AppText variant="caption" color={colors.textMuted}>{workoutSets.length} SETS TOTAL</AppText></View>
      <View style={styles.recentList}>{recent.map((session) => <GlassCard key={session.id} style={styles.recent}><View><AppText variant="heading">{session.name}</AppText><AppText variant="caption" color={colors.textMuted}>{session.performedOn} · {session.completedAt ? 'Complete' : 'In progress'}</AppText></View><Pressable accessibilityRole="button" accessibilityLabel={`Open ${session.name}`} onPress={() => router.push({ pathname: '/workout/[id]', params: { id: session.id } })}><Ionicons name="arrow-forward" color={colors.secondary} size={21} /></Pressable></GlassCard>)}</View>
    </Screen>
  );
}

const styles = StyleSheet.create({ eyebrow: { fontWeight: '700', letterSpacing: 1.8 }, title: { marginTop: 8 }, subtitle: { marginTop: 7, marginBottom: 23 }, sectionHeader: { marginTop: 27, marginBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, iconButton: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, creator: { gap: 13 }, input: { minHeight: 50, borderWidth: 1, borderRadius: 14, paddingHorizontal: 13 }, selectedBlock: { gap: 8 }, chooseLabel: { fontWeight: '700', letterSpacing: 1.1 }, movementSearch: { minHeight: 50, borderWidth: 1, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13 }, searchInput: { flex: 1, minHeight: 48, fontSize: 15 }, movementSummary: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 }, exerciseGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, exerciseChip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 7, flexDirection: 'row', alignItems: 'center', gap: 4 }, emptySearch: { textAlign: 'center', paddingVertical: 11 }, templateList: { gap: 10 }, templateCard: { minHeight: 78, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }, templateStart: { flex: 1, minHeight: 58, paddingLeft: 4, flexDirection: 'row', alignItems: 'center' }, templateMark: { width: 48, height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, templateCopy: { flex: 1, marginLeft: 12, gap: 2 }, deleteButton: { width: 42, height: 42, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, recentList: { gap: 12 }, recent: { minHeight: 65, padding: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, pressed: { opacity: 0.65 } });
