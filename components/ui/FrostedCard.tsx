import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { BORDER_RADIUS, SPACING, COLORS } from '@/utils/constants';

interface FrostedCardProps {
  children?: React.ReactNode;
  style?: ViewStyle;
}

export default function FrostedCard({ children, style }: FrostedCardProps) {
  return <View style={[styles.container, style]}>{children}</View>;
  return (
    <BlurView intensity={30} tint="dark" style={[styles.container, style]}>
      <LinearGradient
        colors={[COLORS.primary[700] + 'AA', COLORS.primary[600] + '55']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>{children}</View>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    padding: SPACING.md,
  },
});
