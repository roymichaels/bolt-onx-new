import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { TriangleColorPicker, fromHsv } from 'react-native-color-picker';
import PWATextInput from '../TextInput/TextInput';
import { COLORS, SPACING, FONT_SIZES } from '@/utils/constants';

interface ColorPickerProps {
  label?: string;
  value: string;
  onChange: (color: string) => void;
}

export default function ColorPicker({
  label,
  value,
  onChange,
}: ColorPickerProps) {
  if (Platform.OS === 'web') {
    return (
      <PWATextInput
        label={label}
        value={value}
        onChangeText={onChange}
        placeholder="#FFFFFF"
        autoCapitalize="none"
      />
    );
  }

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TriangleColorPicker
        color={value || '#ffffff'}
        onColorChange={(hsv) => onChange(fromHsv(hsv))}
        style={styles.picker}
        hideControls
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.sm,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  picker: {
    height: 150,
    width: '100%',
  },
});
