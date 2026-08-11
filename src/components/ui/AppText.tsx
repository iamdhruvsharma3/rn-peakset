import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';

import { usePeakTheme } from '@/theme/ThemeProvider';

type Variant = 'display' | 'title' | 'metric' | 'heading' | 'body' | 'label' | 'caption';

const sizes: Record<Variant, Pick<TextStyle, 'fontSize' | 'lineHeight'>> = {
  display: { fontSize: 36, lineHeight: 40 },
  title: { fontSize: 30, lineHeight: 34 },
  metric: { fontSize: 28, lineHeight: 32 },
  heading: { fontSize: 18, lineHeight: 24 },
  body: { fontSize: 15, lineHeight: 21 },
  label: { fontSize: 12, lineHeight: 16 },
  caption: { fontSize: 11, lineHeight: 15 },
};

export function AppText({
  variant = 'body',
  color,
  style,
  ...props
}: TextProps & { variant?: Variant; color?: string }) {
  const { colors, font } = usePeakTheme();
  const strong = variant === 'display' || variant === 'title' || variant === 'metric';
  return (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={1.6}
      {...props}
      style={[
        sizes[variant],
        {
          color: color ?? colors.text,
          fontFamily: strong ? font.bold : variant === 'heading' ? font.semibold : font.regular,
          fontVariant: strong || variant === 'label' ? ['tabular-nums'] : undefined,
        },
        style,
      ]}
    />
  );
}
