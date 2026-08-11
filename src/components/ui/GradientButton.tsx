import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from './AppText';
import { usePeakTheme } from '@/theme/ThemeProvider';

export function GradientButton({
  label,
  onPress,
  disabled = false,
  icon,
  accessibilityHint,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: React.ReactNode;
  accessibilityHint?: string;
}) {
  const { colors } = usePeakTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && styles.disabled]}
    >
      {({ pressed }) => (
        <LinearGradient
          colors={[colors.primary, colors.secondary]}
          style={[styles.gradient, pressed && styles.pressed]}
        >
          <View style={styles.row}>
            {icon}
            <AppText variant="heading" color={colors.primaryText}>{label}</AppText>
          </View>
        </LinearGradient>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 56, borderRadius: 18, overflow: 'hidden' },
  gradient: { minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.38 },
});
