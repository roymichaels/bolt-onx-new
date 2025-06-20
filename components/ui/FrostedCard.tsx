import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { BORDER_RADIUS, SPACING, COLORS } from '@/utils/constants';

interface FrostedCardProps {
  children?: React.ReactNode;
  style?: ViewStyle;
}

export default function FrostedCard({ children, style }: FrostedCardProps) {
  return (
    <BlurView intensity={30} tint="dark" style={[styles.container, style]}>
      <LinearGradient
        colors={[COLORS.neutral[800] + 'AA', COLORS.neutral[700] + '55']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>{children}</View>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
  },
  content: {
    padding: SPACING.md,
  },
});
