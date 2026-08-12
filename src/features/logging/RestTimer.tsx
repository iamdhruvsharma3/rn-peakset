import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { usePeakTheme } from '@/theme/ThemeProvider';

export function RestTimer({ seconds, onClose }: { seconds: number; onClose: () => void }) {
  const { colors } = usePeakTheme();
  const [remaining, setRemaining] = useState(seconds);
  useEffect(() => {
    const interval = setInterval(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(interval);
  }, []);
  const minutes = Math.floor(remaining / 60);
  const remainder = String(remaining % 60).padStart(2, '0');
  return (
    <View style={[styles.wrap, { backgroundColor: colors.surfaceRaised, borderColor: remaining ? colors.secondary : colors.primary }]}>
      <Ionicons name={remaining ? 'timer-outline' : 'checkmark-circle'} color={remaining ? colors.secondary : colors.primary} size={21} />
      <View style={styles.copy}><AppText variant="heading">{remaining ? `${minutes}:${remainder} rest` : 'Ready for the next set'}</AppText><AppText variant="caption" color={colors.textMuted}>{remaining ? 'Stay sharp. Breathe.' : 'Your timer is complete.'}</AppText></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss rest timer" onPress={onClose} style={styles.close}><Ionicons name="close" color={colors.textMuted} size={19} /></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { minHeight: 66, padding: 12, borderRadius: 18, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }, copy: { flex: 1, gap: 2 }, close: { width: 35, height: 35, alignItems: 'center', justifyContent: 'center' } });
