export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const radius = { sm: 10, md: 16, lg: 22, xl: 30, pill: 999 } as const;

export const font = {
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  semibold: 'SpaceGrotesk_600SemiBold',
  bold: 'SpaceGrotesk_700Bold',
} as const;

export const darkColors = {
  background: '#070B0F',
  backgroundAlt: '#0A1115',
  surface: '#0E151B',
  surfaceRaised: '#141E25',
  surfacePressed: '#1A272F',
  text: '#F4F8F6',
  textMuted: '#8FA19C',
  textFaint: '#64736F',
  primary: '#B7F34A',
  primaryText: '#10170D',
  secondary: '#5AD7FF',
  border: '#203037',
  borderStrong: '#334950',
  danger: '#FF6B6B',
  warning: '#FFCF5A',
  success: '#B7F34A',
  overlay: 'rgba(3, 7, 9, 0.82)',
} as const;

export const lightColors = {
  background: '#F4F7F3',
  backgroundAlt: '#EAF0EB',
  surface: '#FFFFFF',
  surfaceRaised: '#EAF0EB',
  surfacePressed: '#DFE8E1',
  text: '#101714',
  textMuted: '#63706B',
  textFaint: '#82908A',
  primary: '#5C8F0A',
  primaryText: '#FFFFFF',
  secondary: '#007FA3',
  border: '#D3DDD6',
  borderStrong: '#BBC9BF',
  danger: '#C93838',
  warning: '#8B6500',
  success: '#4B7908',
  overlay: 'rgba(8, 15, 11, 0.52)',
} as const;

export type PeakColors = typeof darkColors | typeof lightColors;
