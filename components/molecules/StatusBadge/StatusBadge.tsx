import React from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/components/atoms/Text/Text';
import Icon from '@/components/atoms/Icon/Icon';
import { UserCheck, EyeOff, Ban } from 'lucide-react-native';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';

interface StatusBadgeProps {
  status: 'active' | 'suspended' | 'banned';
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const getStatusConfig = () => {
    switch (status) {
      case 'active':
        return {
          icon: UserCheck,
          color: COLORS.success,
          text: 'ACTIVE',
        };
      case 'suspended':
        return {
          icon: EyeOff,
          color: COLORS.warning,
          text: 'SUSPENDED',
        };
      case 'banned':
        return {
          icon: Ban,
          color: COLORS.error,
          text: 'BANNED',
        };
      default:
        return {
          icon: UserCheck,
          color: COLORS.neutral[500],
          text: 'UNKNOWN',
        };
    }
  };

  const config = getStatusConfig();
  const iconSize = size === 'sm' ? 12 : 16;
  const textVariant = size === 'sm' ? 'label' : 'caption';

  return (
    <View style={[styles.container, { backgroundColor: config.color + '20' }]}>
      <Icon icon={config.icon} size={iconSize} color={config.color} />
      <Text variant={textVariant} color={config.color} weight="bold">
        {config.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    gap: SPACING.xs,
  },
});