import React, { createContext, useContext, useMemo } from 'react';

import { darkColors, font, lightColors, radius, spacing, type PeakColors } from './tokens';

export type PeakScheme = 'dark' | 'light';

export interface PeakTheme {
  scheme: PeakScheme;
  colors: PeakColors;
  spacing: typeof spacing;
  radius: typeof radius;
  font: typeof font;
}

const ThemeContext = createContext<PeakTheme | null>(null);

export function PeakThemeProvider({
  scheme,
  children,
}: {
  scheme: PeakScheme;
  children: React.ReactNode;
}) {
  const value = useMemo<PeakTheme>(() => ({
    scheme,
    colors: scheme === 'dark' ? darkColors : lightColors,
    spacing,
    radius,
    font,
  }), [scheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function usePeakTheme(): PeakTheme {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('usePeakTheme must be used within PeakThemeProvider');
  return value;
}
