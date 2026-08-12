import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GlassCard } from '@/components/ui/GlassCard';
import type { Exercise } from '@/domain/models';
import { groupExercisesByMuscle, searchExercises } from '@/data/selectors';
import { usePeakTheme } from '@/theme/ThemeProvider';

export function ExercisePicker({
  exercises,
  recentExerciseIds,
  onSelect,
}: {
  exercises: Exercise[];
  recentExerciseIds: string[];
  onSelect: (exercise: Exercise) => void;
}) {
  const [query, setQuery] = useState('');
  const { colors, font } = usePeakTheme();
  const results = useMemo(() => {
    const filtered = searchExercises(exercises, query);
    if (query.trim()) return filtered;
    const recentIndex = new Map(recentExerciseIds.map((id, index) => [id, index]));
    return [...filtered].sort((a, b) =>
      Number(b.isFavorite) - Number(a.isFavorite)
      || (recentIndex.get(a.id) ?? 999) - (recentIndex.get(b.id) ?? 999)
      || a.name.localeCompare(b.name));
  }, [exercises, query, recentExerciseIds]);
  const groupedResults = useMemo(() => groupExercisesByMuscle(results), [results]);

  return (
    <View>
      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search" color={colors.textMuted} size={20} />
        <TextInput
          accessibilityLabel="Search exercises"
          autoFocus
          placeholder="Search exercise or muscle"
          placeholderTextColor={colors.textFaint}
          value={query}
          onChangeText={setQuery}
          style={[styles.searchInput, { color: colors.text, fontFamily: font.regular }]}
        />
      </View>
      <AppText variant="label" color={colors.textMuted} style={styles.count}>
        {query ? `${results.length} MATCHES BY MUSCLE` : 'EXERCISES BY MUSCLE'}
      </AppText>
      <View style={styles.groups}>
        {groupedResults.map((section) => (
          <View key={section.muscleGroup}>
            <View style={styles.groupHeading}>
              <AppText variant="label" color={colors.secondary} style={styles.groupName}>{section.muscleGroup.toUpperCase()}</AppText>
              <AppText variant="caption" color={colors.textFaint}>{section.exercises.length}</AppText>
            </View>
            <View style={styles.list}>
              {section.exercises.map((exercise) => (
                <Pressable
                  key={exercise.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Log ${exercise.name}`}
                  onPress={() => onSelect(exercise)}
                >
                  {({ pressed }) => (
                    <GlassCard style={[styles.item, pressed && styles.pressed]}>
                      <View style={[styles.muscleIcon, { backgroundColor: `${colors.secondary}18` }]}>
                        <Ionicons name="barbell" color={colors.secondary} size={20} />
                      </View>
                      <View style={styles.itemCopy}>
                        <AppText variant="heading">{exercise.name}</AppText>
                        <AppText variant="caption" color={colors.textMuted}>{exercise.muscleGroup}</AppText>
                      </View>
                      {exercise.isFavorite ? <Ionicons name="star" color={colors.primary} size={18} /> : null}
                      <Ionicons name="chevron-forward" color={colors.textFaint} size={18} />
                    </GlassCard>
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  search: { height: 54, borderWidth: 1, borderRadius: 17, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  searchInput: { flex: 1, height: '100%', fontSize: 15 },
  count: { marginTop: 20, marginBottom: 10, letterSpacing: 1.4, fontWeight: '700' },
  groups: { gap: 22 },
  groupHeading: { marginBottom: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  groupName: { fontWeight: '700', letterSpacing: 1.2 },
  list: { gap: 10 },
  item: { flexDirection: 'row', alignItems: 'center', padding: 13, borderRadius: 18 },
  muscleIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  itemCopy: { flex: 1, marginLeft: 12 },
  pressed: { opacity: 0.65 },
});
