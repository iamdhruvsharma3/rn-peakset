import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { usePeakTheme } from '@/theme/ThemeProvider';

export function IconButton({
  label,
  onPress,
  children,
  selected = false,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
  selected?: boolean;
}) {
  const { colors } = usePeakTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: selected ? colors.primary : colors.surfaceRaised },
        pressed && { opacity: 0.72 },
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
