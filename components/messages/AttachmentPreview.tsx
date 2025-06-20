import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { COLORS, FONT_SIZES, BORDER_RADIUS, SPACING } from '@/utils/constants';
import { AttachmentData } from './Composer';

interface AttachmentPreviewProps {
  file: AttachmentData;
  onRemove: () => void;
}

export default function AttachmentPreview({ file, onRemove }: AttachmentPreviewProps) {
  return (
    <TouchableOpacity onPress={onRemove} style={styles.container}>
      <Text numberOfLines={1} style={styles.text}>{file.name}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    maxWidth: 100,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.xs,
    marginRight: SPACING.xs,
  },
  text: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
  },
});

