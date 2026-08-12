import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import { Screen } from '@/components/ui/Screen';
import { useAppData } from '@/data/AppDataProvider';
import { groupExercisesByMuscle, searchExercises } from '@/data/selectors';
import type { Exercise, MuscleGroup } from '@/domain/models';
import { usePeakTheme } from '@/theme/ThemeProvider';

const GROUPS: ('All' | MuscleGroup)[] = ['All', 'Chest', 'Back', 'Biceps', 'Triceps', 'Shoulders', 'Legs', 'Core', 'Full Body'];

function ExerciseRow({
  exercise,
  loggedCount,
  onToggleFavorite,
  onArchive,
}: {
  exercise: Exercise;
  loggedCount: number;
  onToggleFavorite: (exerciseId: string) => void;
  onArchive: (exerciseId: string, name: string) => void;
}) {
  const { colors } = usePeakTheme();
  return (
    <GlassCard style={styles.item}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Log ${exercise.name}`}
          onPress={() => router.push({ pathname: '/log', params: { exerciseId: exercise.id } })}
        style={({ pressed }) => [styles.itemMain, pressed && styles.pressed]}
      >
        <View style={[styles.icon, { backgroundColor: `${colors.secondary}14` }]}>
          <Ionicons name="barbell" color={colors.secondary} size={21} />
        </View>
        <View style={styles.itemCopy}>
          <View style={styles.nameRow}>
            <AppText variant="heading" numberOfLines={1} style={styles.exerciseName}>{exercise.name}</AppText>
            {exercise.isCustom ? <View style={[styles.customTag, { borderColor: colors.borderStrong }]}><AppText variant="caption" color={colors.textMuted}>CUSTOM</AppText></View> : null}
          </View>
          <AppText variant="caption" color={colors.textMuted}>{exercise.muscleGroup} · {loggedCount} logged</AppText>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`View ${exercise.name} details`} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: exercise.id } })} style={styles.detailAction}>
        <Ionicons name="analytics-outline" color={colors.secondary} size={18} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={exercise.isFavorite ? `Remove ${exercise.name} from favorites` : `Add ${exercise.name} to favorites`}
        hitSlop={7}
        onPress={() => onToggleFavorite(exercise.id)}
        style={styles.smallAction}
      >
        <Ionicons name={exercise.isFavorite ? 'star' : 'star-outline'} color={exercise.isFavorite ? colors.primary : colors.textFaint} size={20} />
      </Pressable>
      {exercise.isCustom ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Archive ${exercise.name}`} hitSlop={7} onPress={() => onArchive(exercise.id, exercise.name)} style={styles.smallAction}>
          <Ionicons name="archive-outline" color={colors.textFaint} size={19} />
        </Pressable>
      ) : null}
    </GlassCard>
  );
}

export default function ExercisesScreen() {
  const { exercises, allPerformances, toggleFavorite, archiveCustomExercise } = useAppData();
  const { colors, font } = usePeakTheme();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('All');
  const filtered = useMemo(() => searchExercises(exercises, query).filter((item) => group === 'All' || item.muscleGroup === group), [exercises, group, query]);
  const grouped = useMemo(() => groupExercisesByMuscle(filtered), [filtered]);
  const isGroupedView = group === 'All';
  const performanceCounts = useMemo(() => {
    const counts = new Map<string, number>();
    allPerformances.forEach((item) => counts.set(item.exerciseId, (counts.get(item.exerciseId) ?? 0) + 1));
    return counts;
  }, [allPerformances]);

  const askArchive = (exerciseId: string, name: string) => {
    Alert.alert('Archive custom exercise?', `${name} will disappear from the library. Existing history stays safe.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Archive', style: 'destructive', onPress: () => void archiveCustomExercise(exerciseId) },
    ]);
  };

  return (
    <Screen>
      <View style={styles.headingRow}>
        <View style={styles.headingCopy}>
          <AppText variant="label" color={colors.primary} style={styles.eyebrow}>EXERCISE / LIBRARY</AppText>
          <AppText variant="display" style={styles.title}>Pick your movement.</AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create custom exercise"
          onPress={() => router.push('/exercise/new')}
          style={({ pressed }) => [styles.addCustom, { backgroundColor: colors.primary }, pressed && styles.pressed]}
        >
          <Ionicons name="add" color={colors.primaryText} size={25} />
        </Pressable>
      </View>
      <AppText color={colors.textMuted} style={styles.subtitle}>Search the essentials or add a movement that is uniquely yours.</AppText>

      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search" color={colors.textMuted} size={20} />
        <TextInput
          accessibilityLabel="Search exercise library"
          placeholder="Search exercise or muscle"
          placeholderTextColor={colors.textFaint}
          value={query}
          onChangeText={setQuery}
          style={[styles.searchInput, { color: colors.text, fontFamily: font.regular }]}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filters}>
        {GROUPS.map((item) => {
          const active = group === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setGroup(item)}
              style={[styles.filter, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }]}
            >
              <AppText variant="label" color={active ? colors.primaryText : colors.textMuted} style={styles.filterText}>{item}</AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.resultHeader}>
        <AppText variant="heading">{group === 'All' ? 'All exercises' : group}</AppText>
        <AppText variant="caption" color={colors.textMuted}>{filtered.length} MOVEMENTS</AppText>
      </View>

      {isGroupedView ? (
        <View style={styles.groups}>
          {grouped.map((section) => (
            <View key={section.muscleGroup}>
              <AppText variant="label" color={colors.textMuted} style={styles.sectionHeading}>
                {section.muscleGroup.toUpperCase()}
              </AppText>
              <View style={styles.list}>
                {section.exercises.map((exercise) => (
                  <ExerciseRow
                    key={exercise.id}
                    exercise={exercise}
                    loggedCount={performanceCounts.get(exercise.id) ?? 0}
                    onToggleFavorite={(exerciseId) => void toggleFavorite(exerciseId)}
                    onArchive={askArchive}
                  />
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.list}>
          {filtered.map((exercise) => (
            <ExerciseRow
              key={exercise.id}
              exercise={exercise}
              loggedCount={performanceCounts.get(exercise.id) ?? 0}
              onToggleFavorite={(exerciseId) => void toggleFavorite(exerciseId)}
              onArchive={askArchive}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headingRow: { flexDirection: 'row', alignItems: 'center' },
  headingCopy: { flex: 1 },
  eyebrow: { fontWeight: '700', letterSpacing: 1.8 },
  title: { marginTop: 8 },
  subtitle: { marginTop: 8, maxWidth: 330 },
  addCustom: { width: 50, height: 50, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.67 },
  search: { height: 54, borderWidth: 1, borderRadius: 17, marginTop: 25, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchInput: { flex: 1, height: '100%', fontSize: 15 },
  filterScroll: { height: 68, flexGrow: 0 },
  filters: { gap: 8, paddingVertical: 14, paddingRight: 20, alignItems: 'center' },
  filter: { height: 40, borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  filterText: { fontWeight: '700' },
  resultHeader: { marginTop: 12, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  groups: { gap: 22 },
  sectionHeading: { marginBottom: 10, fontWeight: '700', letterSpacing: 1.3 },
  list: { gap: 9 },
  item: { padding: 12, borderRadius: 18, flexDirection: 'row', alignItems: 'center' },
  itemMain: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center' },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  itemCopy: { flex: 1, minWidth: 0, marginLeft: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  exerciseName: { flexShrink: 1 },
  customTag: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  smallAction: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  detailAction: { width: 34, height: 44, alignItems: 'center', justifyContent: 'center' },
});
