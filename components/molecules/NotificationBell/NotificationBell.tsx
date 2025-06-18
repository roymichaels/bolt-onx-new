import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Bell } from 'lucide-react-native';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Text } from '@/components/atoms/Text/Text';
import { Touchable } from '@/components/atoms/Touchable/Touchable';
import { COLORS, SPACING } from '@/utils/constants';

interface NotificationBellProps {
  count: number;
  onPress?: () => void;
}

export function NotificationBell({ count, onPress }: NotificationBellProps) {
  return (
    <Touchable onPress={onPress} style={styles.container} disabled={!onPress}>
      <Icon icon={Bell} size={24} color={COLORS.neutral[600]} />
      {count > 0 && (
        <View style={styles.badge} pointerEvents="none">
          <Text variant="label" color={COLORS.white} weight="bold">
            {count > 99 ? '99+' : count.toString()}
          </Text>
        </View>
      )}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.sm,
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: COLORS.primary[500],
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
});
