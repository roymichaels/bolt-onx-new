import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, SPACING } from '@/utils/constants';

interface HeaderButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  style?: ViewStyle;
  disabled?: boolean;
}

export default function HeaderButton({ icon, onPress, style, disabled = false }: HeaderButtonProps) {
  return (
    <TouchableOpacity 
      style={[styles.button, style]} 
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      {icon}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: SPACING.sm,
    borderRadius: SPACING.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
});