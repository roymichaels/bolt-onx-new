import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '@/utils/constants';

interface MainTemplateProps {
  children: React.ReactNode;
  backgroundColor?: string;
}

export function MainTemplate({
  children,
  backgroundColor = COLORS.neutral[50]
}: MainTemplateProps) {
  return (
    <LinearGradient
      colors={['transparent', COLORS.neutral[100]] as const}
      style={styles.gradient}
    >
      <SafeAreaView style={[styles.container, { backgroundColor }]}>
        <View style={styles.content}>{children}</View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});