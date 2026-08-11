import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { usePeakTheme } from '@/theme/ThemeProvider';
import { formatWeight } from '@/domain/units';

export function NumberStepper({
  label,
  value,
  step,
  minimum,
  maximum = 1500,
  onChange,
  suffix,
  integer = false,
}: {
  label: string;
  value: number;
  step: number;
  minimum: number;
  maximum?: number;
  onChange: (value: number) => void;
  suffix?: string;
  integer?: boolean;
}) {
  const { colors, font } = usePeakTheme();
  const clamp = (next: number) => Math.min(maximum, Math.max(minimum, integer ? Math.round(next) : Math.round(next * 10) / 10));
  const onTextChange = (text: string) => {
    const parsed = Number(text.replace(',', '.'));
    if (Number.isFinite(parsed)) onChange(clamp(parsed));
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <AppText variant="label" color={colors.textMuted} style={styles.label}>{label.toUpperCase()}</AppText>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          onPress={() => onChange(clamp(value - step))}
          style={({ pressed }) => [styles.control, { backgroundColor: colors.surfaceRaised }, pressed && styles.pressed]}
        >
          <Ionicons name="remove" color={colors.text} size={26} />
        </Pressable>
        <View style={styles.valueWrap}>
          <TextInput
            accessibilityLabel={`${label} value`}
            keyboardType="decimal-pad"
            selectTextOnFocus
            value={formatWeight(value)}
            onChangeText={onTextChange}
            style={[styles.input, { color: colors.text, fontFamily: font.bold }]}
          />
          {suffix ? <AppText color={colors.textMuted} style={styles.suffix}>{suffix}</AppText> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          onPress={() => onChange(clamp(value + step))}
          style={({ pressed }) => [styles.control, { backgroundColor: colors.surfaceRaised }, pressed && styles.pressed]}
        >
          <Ionicons name="add" color={colors.text} size={26} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 22, padding: 16 },
  label: { letterSpacing: 1.5, fontWeight: '700' },
  row: { marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  control: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.65, transform: [{ scale: 0.96 }] },
  valueWrap: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' },
  input: { fontSize: 36, lineHeight: 42, minWidth: 70, textAlign: 'center', paddingVertical: 0 },
  suffix: { marginLeft: 5 },
});
