import React from 'react';
import { View, StyleSheet } from 'react-native';
import Button from './Button';
import { SPACING } from '@/utils/constants';

interface InstallPromptProps {
  visible: boolean;
  onInstall: () => void;
}

export default function InstallPrompt({
  visible,
  onInstall,
}: InstallPromptProps) {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <Button title="Install" onPress={onInstall} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: SPACING.lg,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
