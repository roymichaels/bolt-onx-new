import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '@/utils/constants';

interface MainTemplateProps {
  children: React.ReactNode;
  backgroundColor?: string;
}

export default function MainTemplate({ 
  children, 
  backgroundColor = COLORS.neutral[50] 
}: MainTemplateProps) {
  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <View style={styles.content}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});