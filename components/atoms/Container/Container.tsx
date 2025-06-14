import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { SPACING, COLORS } from '@/utils/constants';

interface ContainerProps {
  children: React.ReactNode;
  padding?: keyof typeof SPACING | number;
  margin?: keyof typeof SPACING | number;
  backgroundColor?: string;
  style?: ViewStyle;
}

export default function Container({
  children,
  padding,
  margin,
  backgroundColor = 'transparent',
  style,
}: ContainerProps) {
  const containerStyle = [
    styles.base,
    padding && { padding: typeof padding === 'number' ? padding : SPACING[padding] },
    margin && { margin: typeof margin === 'number' ? margin : SPACING[margin] },
    { backgroundColor },
    style,
  ];

  return <View style={containerStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    // Base container styles
  },
});