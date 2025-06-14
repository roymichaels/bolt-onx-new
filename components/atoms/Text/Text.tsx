import React from 'react';
import { Text as RNText, TextStyle, StyleSheet } from 'react-native';
import { COLORS, FONT_SIZES } from '@/utils/constants';

interface TextProps {
  children: React.ReactNode;
  variant?: 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'label';
  color?: string;
  weight?: 'regular' | 'medium' | 'bold';
  align?: 'left' | 'center' | 'right';
  numberOfLines?: number;
  style?: TextStyle;
}

export default function Text({
  children,
  variant = 'body',
  color = COLORS.neutral[900],
  weight = 'regular',
  align = 'left',
  numberOfLines,
  style,
}: TextProps) {
  const textStyle = [
    styles.base,
    styles[variant],
    styles[weight],
    { color, textAlign: align },
    style,
  ];

  return (
    <RNText style={textStyle} numberOfLines={numberOfLines}>
      {children}
    </RNText>
  );
}

const styles = StyleSheet.create({
  base: {
    fontFamily: 'Inter-Regular',
  },
  // Variants
  h1: {
    fontSize: FONT_SIZES.xxxl,
    lineHeight: 40,
  },
  h2: {
    fontSize: FONT_SIZES.xxl,
    lineHeight: 32,
  },
  h3: {
    fontSize: FONT_SIZES.xl,
    lineHeight: 28,
  },
  body: {
    fontSize: FONT_SIZES.md,
    lineHeight: 22,
  },
  caption: {
    fontSize: FONT_SIZES.sm,
    lineHeight: 18,
  },
  label: {
    fontSize: FONT_SIZES.xs,
    lineHeight: 16,
  },
  // Weights
  regular: {
    fontFamily: 'Inter-Regular',
  },
  medium: {
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
  },
  bold: {
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
  },
});