import React from 'react';
import { View, StyleSheet } from 'react-native';
import { CircleAlert as AlertCircle } from 'lucide-react-native';
import { Text } from '../Text/Text';
import { Button } from '../Button/Button';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';

interface ErrorMessageProps {
  error: string;
  onRetry?: () => void;
  style?: any;
}

export function ErrorMessage({ error, onRetry, style }: ErrorMessageProps) {
  return (
    <View style={[styles.container, style]}>
      <AlertCircle size={48} color={COLORS.error} />
      <Text 
        variant="h3" 
        weight="medium" 
        color={COLORS.error}
        style={styles.title}
      >
        Something went wrong
      </Text>
      <Text 
        variant="body" 
        color={COLORS.neutral[600]}
        style={styles.message}
      >
        {error}
      </Text>
      {onRetry && (
        <Button
          title="Try Again"
          onPress={onRetry}
          variant="outline"
          style={styles.retryButton}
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
    backgroundColor: COLORS.error + '10',
    borderRadius: BORDER_RADIUS.lg,
    margin: SPACING.md,
  },
  title: {
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  message: {
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  retryButton: {
    minWidth: 120,
  },
});