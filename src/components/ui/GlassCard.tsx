import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { usePeakTheme } from '@/theme/ThemeProvider';

export function GlassCard({ style, ...props }: ViewProps) {
  const { colors } = usePeakTheme();
  return (
    <View
      {...props}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 22, padding: 18 },
});
