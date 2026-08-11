import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { usePeakTheme } from '@/theme/ThemeProvider';

export function MetricPill({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'positive' | 'info' }) {
  const { colors } = usePeakTheme();
  const color = tone === 'positive' ? colors.success : tone === 'info' ? colors.secondary : colors.textMuted;
  return (
    <View style={[styles.pill, { borderColor: `${color}55`, backgroundColor: `${color}12` }]}>
      <AppText variant="label" color={color} style={styles.text}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  text: { fontWeight: '700' },
});
