import React from 'react';
import { View, ViewStyle, StyleSheet, useWindowDimensions } from 'react-native';
import { SPACING, BREAKPOINTS } from '@/utils/constants';

interface ContainerProps {
  children: React.ReactNode;
  padding?: keyof typeof SPACING | number;
  margin?: keyof typeof SPACING | number;
  backgroundColor?: string;
  style?: ViewStyle;
}

export function Container({
  children,
  padding,
  margin,
  backgroundColor = 'transparent',
  style,
}: ContainerProps) {
  const { width } = useWindowDimensions();

  let defaultHorizontalPadding = SPACING.md;
  if (width >= BREAKPOINTS.lg) {
    defaultHorizontalPadding = SPACING.xl;
  } else if (width >= BREAKPOINTS.md) {
    defaultHorizontalPadding = SPACING.lg;
  }

  const containerStyle = [
    styles.base,
    { paddingHorizontal: defaultHorizontalPadding },
    padding !== undefined && { padding: typeof padding === 'number' ? padding : SPACING[padding] },
    margin !== undefined && { margin: typeof margin === 'number' ? margin : SPACING[margin] },
    { backgroundColor },
    style,
  ];

  return <View style={containerStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    width: '100%',
  },
});