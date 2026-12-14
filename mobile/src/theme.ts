import { Platform } from 'react-native';

export const colors = {
  ink: '#0e0f12',
  inkSoft: '#2a2c33',
  muted: '#6b7280',
  faint: '#9ca3af',
  canvas: '#f5f8fd',
  surface: '#ffffff',
  line: 'rgba(14, 15, 18, 0.08)',
  sky: '#2f6bff',
  skySoft: '#e8f0ff',
  mint: '#10b981',
  mintSoft: '#e7f8f1',
  amber: '#f59e0b',
  amberSoft: '#fef4e3',
  rose: '#e11d48',
  roseSoft: '#fee9ee',
  night: '#0b1424',
  nightMid: '#14294b',
  nightEdge: '#1d3c6b',
};

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  hand: 'GochiHand_400Regular',
};

export const radius = {
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const cardShadow = Platform.select({
  ios: {
    shadowColor: '#0b1424',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  android: { elevation: 3 },
  default: {
    boxShadow: '0 10px 24px rgba(11, 20, 36, 0.08)',
  },
});

export const floatShadow = Platform.select({
  ios: {
    shadowColor: '#0b1424',
    shadowOpacity: 0.18,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
  },
  android: { elevation: 10 },
  default: {
    boxShadow: '0 14px 30px rgba(11, 20, 36, 0.18)',
  },
});
