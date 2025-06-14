import React from 'react';
import { View, StyleSheet } from 'react-native';
import Text from '@/components/atoms/Text/Text';
import Avatar from '@/components/ui/Avatar';
import { SPACING, COLORS } from '@/utils/constants';

interface UserInfoProps {
  username: string;
  fullName: string;
  avatar?: string;
  isOnline?: boolean;
  showOnlineStatus?: boolean;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function UserInfo({
  username,
  fullName,
  avatar,
  isOnline = false,
  showOnlineStatus = false,
  subtitle,
  size = 'md',
}: UserInfoProps) {
  const avatarSize = size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : 'md';
  const nameVariant = size === 'sm' ? 'caption' : size === 'lg' ? 'h3' : 'body';
  const usernameVariant = size === 'sm' ? 'label' : 'caption';

  return (
    <View style={styles.container}>
      <Avatar
        source={avatar}
        name={fullName}
        size={avatarSize}
        showOnlineStatus={showOnlineStatus}
        isOnline={isOnline}
      />
      <View style={styles.info}>
        <Text variant={nameVariant} weight="medium">
          {fullName}
        </Text>
        <Text variant={usernameVariant} color={COLORS.neutral[500]}>
          @{username}
        </Text>
        {subtitle && (
          <Text variant="label" color={COLORS.neutral[400]}>
            {subtitle}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
});