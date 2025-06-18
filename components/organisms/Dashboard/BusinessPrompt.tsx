import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';

interface BusinessPromptProps {
  onBecomeVendor: () => void;
}

export default function BusinessPrompt({ onBecomeVendor }: BusinessPromptProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Become a Business Account</Text>
      <Text style={styles.text}>
        Upgrade your profile to manage vendors and sell products.
      </Text>
      <Button
        title="Become a Business"
        onPress={onBecomeVendor}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    margin: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  text: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginBottom: SPACING.sm,
  },
  button: {
    alignSelf: 'flex-start',
  },
});
