import React from 'react';
import { ViewStyle, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SPACING, BORDER_RADIUS, COLORS } from '@/utils/constants';

interface FrostedCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  padding?: number;
  borderRadius?: number;
}

export default function FrostedCard({
  children,
  style,
  padding = SPACING.md,
  borderRadius = BORDER_RADIUS.lg,
}: FrostedCardProps) {
  return (
    <BlurView intensity={25} tint="dark" style={[styles.card, { borderRadius }, style]}>
      <LinearGradient
        colors={[COLORS.neutral[100], COLORS.neutral[50]]}
        style={[styles.gradient, { padding, borderRadius }]}
      >
        {children}
      </LinearGradient>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
  },
  gradient: {
    width: '100%',
  },
});
