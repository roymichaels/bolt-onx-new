import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { Message } from '@/types';

interface ReplyBarProps {
  message: Message;
  onCancel: () => void;
}

export default function ReplyBar({ message, onCancel }: ReplyBarProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Replying to {message.senderName}</Text>
      <Text style={styles.preview} numberOfLines={1}>
        {message.content}
      </Text>
      <TouchableOpacity onPress={onCancel} style={styles.cancel}>
        <Text style={styles.cancelText}>×</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderTopLeftRadius: BORDER_RADIUS.lg,
    borderTopRightRadius: BORDER_RADIUS.lg,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.primary[700],
    marginRight: SPACING.xs,
  },
  preview: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.neutral[700],
  },
  cancel: {
    paddingHorizontal: SPACING.sm,
  },
  cancelText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[700],
  },
});
