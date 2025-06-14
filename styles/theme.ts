// Theme System - Light and Dark themes using design tokens

import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';

export interface Theme {
  colors: typeof COLORS;
  spacing: typeof SPACING;
  typography: {
    sizes: typeof FONT_SIZES;
    weights: {
      regular: string;
      medium: string;
      semibold: string;
      bold: string;
    };
  };
  borderRadius: typeof BORDER_RADIUS;
  shadows: typeof SHADOWS;
  isDark: boolean;
}

export const lightTheme: Theme = {
  colors: COLORS,
  spacing: SPACING,
  typography: {
    sizes: FONT_SIZES,
    weights: {
      regular: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
    },
  },
  borderRadius: BORDER_RADIUS,
  shadows: SHADOWS,
  isDark: false,
};

export const darkTheme: Theme = {
  ...lightTheme,
  colors: {
    ...COLORS,
    // Override colors for dark theme
    neutral: {
      50: '#0f172a',
      100: '#1e293b',
      200: '#334155',
      300: '#475569',
      400: '#64748b',
      500: '#94a3b8',
      600: '#cbd5e1',
      700: '#e2e8f0',
      800: '#f1f5f9',
      900: '#f8fafc',
    },
    white: '#0f172a',
    black: '#f8fafc',
  },
  isDark: true,
};

// Theme utilities
export const getTheme = (isDark: boolean): Theme => {
  return isDark ? darkTheme : lightTheme;
};

export const createCustomTheme = (overrides: Partial<Theme>): Theme => {
  return {
    ...lightTheme,
    ...overrides,
  };
};