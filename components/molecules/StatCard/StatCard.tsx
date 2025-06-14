import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '@/components/atoms/Text/Text';
import { Icon } from '@/components/atoms/Icon/Icon';
import { Video as LucideIcon } from 'lucide-react-native';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '@/utils/constants';

interface StatCardProps {
  icon: LucideIcon;
  value: string | number;
  label: string;
  color?: string;
}

export function StatCard({
  icon,
  value,
  label,
  color = COLORS.primary[500],
}: StatCardProps) {
  return (
    <View style={styles.container}>
      <Icon icon={icon} size={24} color={color} />
      <Text variant="h2" weight="bold" style={styles.value}>
        {value}
      </Text>
      <Text variant="label" color={COLORS.neutral[500]} style={styles.label}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    marginRight: SPACING.sm,
    ...SHADOWS.sm,
  },
  value: {
    marginTop: SPACING.xs,
  },
  label: {
    textAlign: 'center',
    textTransform: 'uppercase',
  },
});