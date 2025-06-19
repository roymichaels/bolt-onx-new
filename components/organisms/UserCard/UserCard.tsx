import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Text } from '@/components/atoms/Text/Text';
import { Touchable } from '@/components/atoms/Touchable/Touchable';
import { UserInfo } from '@/components/molecules/UserInfo/UserInfo';
import { StatusBadge } from '@/components/molecules/StatusBadge/StatusBadge';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo } from '@/utils/helpers';

interface UserCardProps {
  user: {
    username: string;
    fullName: string;
    avatar?: string;
    role?: string;
    isOnline: boolean;
    lastSeen: string;
    bio?: string;
    status?: 'active' | 'suspended' | 'banned';
  };
  onPress?: () => void;
  onAction?: (action: string) => void;
  showActions?: boolean;
  showStatus?: boolean;
}

export function UserCard({
  user,
  onPress,
  onAction,
  showActions = false,
  showStatus = false,
}: UserCardProps) {
  const subtitle = user.isOnline
    ? 'Online'
    : `Last seen ${formatTimeAgo(user.lastSeen)}`;

  return (
    <Touchable onPress={onPress} style={styles.cardWrapper}>
      <BlurView intensity={25} tint="dark" style={styles.container}>
      <UserInfo
        username={user.username}
        fullName={user.fullName}
        avatar={user.avatar}
        isOnline={user.isOnline}
        showOnlineStatus
        subtitle={subtitle}
      />

      <View style={styles.metadata}>
        {user.role && user.role !== 'user' && (
          <Text variant="label" color={COLORS.primary[600]} weight="medium">
            Role: {user.role}
          </Text>
        )}
        
        {showStatus && user.status && (
          <StatusBadge status={user.status} size="sm" />
        )}
      </View>

      {user.bio && (
        <Text variant="caption" color={COLORS.neutral[600]} numberOfLines={2}>
          {user.bio}
        </Text>
      )}

      {showActions && onAction && (
        <View style={styles.actions}>
          <Button
            title="View Profile"
            onPress={() => onAction('view')}
            variant="outline"
            size="sm"
            style={styles.actionButton}
          />
          <Button
            title="Message"
            onPress={() => onAction('message')}
            variant="primary"
            size="sm"
            style={styles.actionButton}
          />
        </View>
      )}
      </BlurView>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  cardWrapper: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  container: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  metadata: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  actions: {
    flexDirection: 'row',
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  actionButton: {
    flex: 1,
  },
});