import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { usePeakTheme } from '@/theme/ThemeProvider';

export function EmptyState({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  const { colors } = usePeakTheme();
  return (
    <View style={[styles.container, { borderColor: colors.border }]}>
      <AppText variant="label" color={colors.primary} style={styles.eyebrow}>{eyebrow.toUpperCase()}</AppText>
      <AppText variant="heading" style={styles.title}>{title}</AppText>
      <AppText color={colors.textMuted} style={styles.body}>{body}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 22, padding: 24, alignItems: 'center' },
  eyebrow: { fontWeight: '700', letterSpacing: 1.6 },
  title: { marginTop: 8, textAlign: 'center' },
  body: { marginTop: 6, textAlign: 'center', maxWidth: 280 },
});
