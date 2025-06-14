import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from '../Text/Text';
import { Button } from '../Button/Button';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionTitle?: string;
  onAction?: () => void;
  style?: any;
}

export function EmptyState({ 
  icon, 
  title, 
  description, 
  actionTitle, 
  onAction, 
  style 
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]}>
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text 
        variant="h3" 
        weight="medium" 
        color={COLORS.neutral[600]}
        style={styles.title}
      >
        {title}
      </Text>
      {description && (
        <Text 
          variant="body" 
          color={COLORS.neutral[500]}
          style={styles.description}
        >
          {description}
        </Text>
      )}
      {actionTitle && onAction && (
        <Button
          title={actionTitle}
          onPress={onAction}
          variant="primary"
          style={styles.actionButton}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  icon: {
    marginBottom: SPACING.lg,
  },
  title: {
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  description: {
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  actionButton: {
    minWidth: 160,
  },
});