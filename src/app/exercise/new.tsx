import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { GradientButton } from '@/components/ui/GradientButton';
import { Screen } from '@/components/ui/Screen';
import { useAppData } from '@/data/AppDataProvider';
import type { MuscleGroup } from '@/domain/models';
import { customExerciseSchema } from '@/domain/validation';
import { usePeakTheme } from '@/theme/ThemeProvider';

const GROUPS: MuscleGroup[] = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Legs', 'Core', 'Full Body'];

export default function NewExerciseScreen() {
  const { addCustomExercise } = useAppData();
  const { colors, font } = usePeakTheme();
  const [name, setName] = useState('');
  const [group, setGroup] = useState<MuscleGroup>('Chest');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const result = customExerciseSchema.safeParse({ name, muscleGroup: group });
    if (!result.success) {
      Alert.alert('Check the exercise', result.error.issues[0]?.message ?? 'Enter a valid name.');
      return;
    }
    setSaving(true);
    try {
      const exercise = await addCustomExercise(result.data.name, result.data.muscleGroup);
      router.replace({ pathname: '/log', params: { exerciseId: exercise.id } });
    } catch {
      Alert.alert('Could not create exercise', 'The name may already exist. Try another name.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => router.back()} style={styles.close}>
          <Ionicons name="close" color={colors.text} size={26} />
        </Pressable>
        <AppText variant="label" color={colors.textMuted} style={styles.eyebrow}>NEW MOVEMENT</AppText>
        <View style={styles.close} />
      </View>
      <AppText variant="title" style={styles.title}>Make it yours.</AppText>
      <AppText color={colors.textMuted} style={styles.subtitle}>Custom exercises behave exactly like the built-in library.</AppText>

      <AppText variant="label" color={colors.textMuted} style={styles.fieldLabel}>EXERCISE NAME</AppText>
      <TextInput
        accessibilityLabel="Exercise name"
        autoFocus
        placeholder="e.g. Smith machine row"
        placeholderTextColor={colors.textFaint}
        value={name}
        onChangeText={setName}
        maxLength={60}
        style={[styles.nameInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text, fontFamily: font.semibold }]}
      />

      <AppText variant="label" color={colors.textMuted} style={styles.groupLabel}>MUSCLE GROUP</AppText>
      <View style={styles.groups}>
        {GROUPS.map((item) => {
          const active = item === group;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setGroup(item)}
              style={[styles.group, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }]}
            >
              <AppText color={active ? colors.primaryText : colors.text} style={styles.groupText}>{item}</AppText>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.save}>
        <GradientButton label={saving ? 'Creating…' : 'Create & log'} disabled={saving} onPress={() => void submit()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontWeight: '700', letterSpacing: 1.8 },
  title: { marginTop: 22 },
  subtitle: { marginTop: 7, maxWidth: 320 },
  fieldLabel: { marginTop: 32, marginBottom: 9, fontWeight: '700', letterSpacing: 1.3 },
  nameInput: { minHeight: 60, borderWidth: 1, borderRadius: 18, paddingHorizontal: 17, fontSize: 18 },
  groupLabel: { marginTop: 25, marginBottom: 10, fontWeight: '700', letterSpacing: 1.3 },
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  group: { minHeight: 46, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center' },
  groupText: { fontWeight: '600' },
  save: { marginTop: 32 },
});
