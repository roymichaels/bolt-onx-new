// Style Utilities - Helper functions for dynamic styling

import { Platform, Dimensions } from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS, BREAKPOINTS } from '@/utils/constants';

// Platform utilities
export const isWeb = Platform.OS === 'web';
export const isIOS = Platform.OS === 'ios';
export const isAndroid = Platform.OS === 'android';

// Screen utilities
export const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

export const isTablet = screenWidth > BREAKPOINTS.md;
export const isDesktop = screenWidth > BREAKPOINTS.lg;

// Responsive utilities
export const responsive = {
  sm: (value: any) => screenWidth >= BREAKPOINTS.sm ? value : undefined,
  md: (value: any) => screenWidth >= BREAKPOINTS.md ? value : undefined,
  lg: (value: any) => screenWidth >= BREAKPOINTS.lg ? value : undefined,
  xl: (value: any) => screenWidth >= BREAKPOINTS.xl ? value : undefined,
};

// Platform-specific styles
export const platformSelect = <T>(options: {
  web?: T;
  ios?: T;
  android?: T;
  default?: T;
}): T | undefined => {
  if (isWeb && options.web) return options.web;
  if (isIOS && options.ios) return options.ios;
  if (isAndroid && options.android) return options.android;
  return options.default;
};

// Color utilities
export const hexToRgba = (hex: string, alpha: number): string => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const getContrastColor = (backgroundColor: string): string => {
  // Simple contrast calculation - in production, use a proper contrast library
  const isLight = backgroundColor === COLORS.white || backgroundColor.includes('50');
  return isLight ? COLORS.neutral[900] : COLORS.white;
};

// Spacing utilities
export const createSpacing = (multiplier: number) => SPACING.md * multiplier;

export const horizontalScale = (size: number) => {
  const baseWidth = 375; // iPhone X width
  return (screenWidth / baseWidth) * size;
};

export const verticalScale = (size: number) => {
  const baseHeight = 812; // iPhone X height
  return (screenHeight / baseHeight) * size;
};

export const moderateScale = (size: number, factor: number = 0.5) => {
  return size + (horizontalScale(size) - size) * factor;
};

// Animation utilities
export const createTransition = (property: string, duration: number = 300) => ({
  transition: `${property} ${duration}ms ease-in-out`,
});

// Layout utilities
export const createFlexLayout = (
  direction: 'row' | 'column' = 'column',
  justify: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' = 'flex-start',
  align: 'flex-start' | 'center' | 'flex-end' | 'stretch' = 'flex-start'
) => ({
  display: 'flex',
  flexDirection: direction,
  justifyContent: justify,
  alignItems: align,
});

// Typography utilities
export const createTypography = (
  size: keyof typeof FONT_SIZES,
  weight: 'regular' | 'medium' | 'semibold' | 'bold' = 'regular',
  color: string = COLORS.neutral[900]
) => {
  const FONT_SIZES = {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  };
  
  return {
    fontSize: FONT_SIZES[size],
    fontWeight: weight === 'regular' ? '400' : weight === 'medium' ? '500' : weight === 'semibold' ? '600' : '700',
    color,
  };
};

// Shadow utilities
export const createShadow = (
  elevation: number,
  color: string = COLORS.black,
  opacity: number = 0.1
) => {
  if (Platform.OS === 'ios') {
    return {
      shadowColor: color,
      shadowOffset: { width: 0, height: elevation },
      shadowOpacity: opacity,
      shadowRadius: elevation * 2,
    };
  } else {
    return {
      elevation,
    };
  }
};

// Border utilities
export const createBorder = (
  width: number = 1,
  color: string = COLORS.neutral[300],
  radius: number = 0
) => ({
  borderWidth: width,
  borderColor: color,
  borderRadius: radius,
});

// Safe area utilities
export const getSafeAreaInsets = () => {
  // This would typically use react-native-safe-area-context
  // For now, return default values
  return {
    top: isIOS ? 44 : 24,
    bottom: isIOS ? 34 : 0,
    left: 0,
    right: 0,
  };
};

// Theme utilities
export const createThemeAwareStyle = (lightStyle: any, darkStyle: any, isDark: boolean) => {
  return isDark ? { ...lightStyle, ...darkStyle } : lightStyle;
};

// Accessibility utilities
export const createAccessibleStyle = (isHighContrast: boolean = false) => ({
  ...(isHighContrast && {
    borderWidth: 2,
    borderColor: COLORS.neutral[900],
  }),
});

// Performance utilities
export const shouldUseFastImage = () => {
  // Use FastImage for better performance on mobile
  return Platform.OS !== 'web';
};

export const getOptimalImageSize = (containerWidth: number, aspectRatio: number = 1) => {
  const maxWidth = Math.min(containerWidth, screenWidth);
  return {
    width: maxWidth,
    height: maxWidth / aspectRatio,
  };
};

// Validation utilities
export const isValidColor = (color: string): boolean => {
  const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
  const rgbRegex = /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/;
  const rgbaRegex = /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*[\d.]+\s*\)$/;
  
  return hexRegex.test(color) || rgbRegex.test(color) || rgbaRegex.test(color);
};

// Debug utilities
export const debugStyle = (label: string) => ({
  ...(process.env.NODE_ENV === 'development' && {
    borderWidth: 1,
    borderColor: 'red',
    backgroundColor: 'rgba(255, 0, 0, 0.1)',
  }),
});

export const logStyleWarning = (component: string, issue: string) => {
  if (process.env.NODE_ENV === 'development') {
    console.warn(`Style Warning in ${component}: ${issue}`);
  }
};