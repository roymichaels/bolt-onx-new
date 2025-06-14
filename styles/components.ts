// Component Style Utilities - Reusable style patterns

import { StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';

// Common component styles
export const componentStyles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  
  safeContainer: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[50],
  },
  
  // Card styles
  card: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  
  cardLarge: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.md,
  },
  
  // Button styles
  buttonBase: {
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  
  buttonPrimary: {
    backgroundColor: COLORS.primary[500],
  },
  
  buttonSecondary: {
    backgroundColor: COLORS.secondary[500],
  },
  
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.primary[500],
  },
  
  // Input styles
  inputBase: {
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    backgroundColor: COLORS.white,
    minHeight: 44,
  },
  
  inputFocused: {
    borderColor: COLORS.primary[500],
    borderWidth: 2,
  },
  
  inputError: {
    borderColor: COLORS.error,
    borderWidth: 2,
  },
  
  // Text styles
  textHeading1: {
    fontSize: FONT_SIZES.xxxl,
    fontWeight: '700',
    color: COLORS.neutral[900],
    lineHeight: 44,
  },
  
  textHeading2: {
    fontSize: FONT_SIZES.xxl,
    fontWeight: '700',
    color: COLORS.neutral[900],
    lineHeight: 32,
  },
  
  textHeading3: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '600',
    color: COLORS.neutral[900],
    lineHeight: 28,
  },
  
  textBody: {
    fontSize: FONT_SIZES.md,
    fontWeight: '400',
    color: COLORS.neutral[700],
    lineHeight: 24,
  },
  
  textCaption: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '400',
    color: COLORS.neutral[500],
    lineHeight: 20,
  },
  
  textLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '500',
    color: COLORS.neutral[600],
    lineHeight: 16,
    textTransform: 'uppercase',
  },
  
  // Layout styles
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  
  column: {
    flexDirection: 'column',
  },
  
  // Spacing utilities
  marginXs: { margin: SPACING.xs },
  marginSm: { margin: SPACING.sm },
  marginMd: { margin: SPACING.md },
  marginLg: { margin: SPACING.lg },
  marginXl: { margin: SPACING.xl },
  
  paddingXs: { padding: SPACING.xs },
  paddingSm: { padding: SPACING.sm },
  paddingMd: { padding: SPACING.md },
  paddingLg: { padding: SPACING.lg },
  paddingXl: { padding: SPACING.xl },
  
  // Border utilities
  borderRadiusSm: { borderRadius: BORDER_RADIUS.sm },
  borderRadiusMd: { borderRadius: BORDER_RADIUS.md },
  borderRadiusLg: { borderRadius: BORDER_RADIUS.lg },
  borderRadiusXl: { borderRadius: BORDER_RADIUS.xl },
  borderRadiusFull: { borderRadius: BORDER_RADIUS.full },
  
  // Shadow utilities
  shadowSm: SHADOWS.sm,
  shadowMd: SHADOWS.md,
  shadowLg: SHADOWS.lg,
  shadowXl: SHADOWS.xl,
});

// Style generators
export const createButtonStyle = (variant: 'primary' | 'secondary' | 'outline' | 'ghost') => {
  const baseStyle = componentStyles.buttonBase;
  
  switch (variant) {
    case 'primary':
      return [baseStyle, componentStyles.buttonPrimary];
    case 'secondary':
      return [baseStyle, componentStyles.buttonSecondary];
    case 'outline':
      return [baseStyle, componentStyles.buttonOutline];
    case 'ghost':
      return [baseStyle, { backgroundColor: 'transparent' }];
    default:
      return [baseStyle, componentStyles.buttonPrimary];
  }
};

export const createTextStyle = (variant: 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'label') => {
  switch (variant) {
    case 'h1':
      return componentStyles.textHeading1;
    case 'h2':
      return componentStyles.textHeading2;
    case 'h3':
      return componentStyles.textHeading3;
    case 'body':
      return componentStyles.textBody;
    case 'caption':
      return componentStyles.textCaption;
    case 'label':
      return componentStyles.textLabel;
    default:
      return componentStyles.textBody;
  }
};

export const createSpacingStyle = (type: 'margin' | 'padding', size: keyof typeof SPACING) => {
  const value = SPACING[size];
  return type === 'margin' ? { margin: value } : { padding: value };
};