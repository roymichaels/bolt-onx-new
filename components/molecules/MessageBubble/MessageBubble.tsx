import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '@/components/atoms/Text/Text';
import { Touchable } from '@/components/atoms/Touchable/Touchable';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '@/utils/constants';

interface MessageBubbleProps {
  text: string;
  isOwn: boolean;
  timestamp: string;
  senderName?: string;
  showSender?: boolean;
  onPress?: () => void;
}

export function MessageBubble({
  text,
  isOwn,
  timestamp,
  senderName,
  showSender = false,
  onPress,
}: MessageBubbleProps) {
  const bubbleStyle = [
    styles.bubble,
    isOwn ? styles.ownBubble : styles.otherBubble,
  ];

  const textColor = isOwn ? COLORS.white : COLORS.neutral[900];

  return (
    <Touchable onPress={onPress} disabled={!onPress}>
      <View style={[styles.container, isOwn && styles.ownContainer]}>
        {showSender && !isOwn && (
          <Text variant="label" color={COLORS.primary[600]} weight="medium">
            {senderName}
          </Text>
        )}
        <View style={bubbleStyle}>
          <Text color={textColor}>{text}</Text>
          <Text
            variant="label"
            color={isOwn ? COLORS.white : COLORS.neutral[500]}
            style={styles.timestamp}
          >
            {timestamp}
          </Text>
        </View>
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.sm,
    maxWidth: '75%',
  },
  ownContainer: {
    alignSelf: 'flex-end',
  },
  bubble: {
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  ownBubble: {
    backgroundColor: COLORS.primary[500],
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 4,
  },
  timestamp: {
    marginTop: SPACING.xs,
    opacity: 0.8,
  },
});