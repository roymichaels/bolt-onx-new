import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MapPin, Users } from 'lucide-react-native';
import { User } from '@/types';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatNumber, truncateText } from '@/utils/helpers';

interface UserCardProps {
  user: User;
  onPress?: () => void;
  onConnect?: () => void;
  showConnectButton?: boolean;
  isConnected?: boolean;
}

export default function UserCard({
  user,
  onPress,
  onConnect,
  showConnectButton = true,
  isConnected = false,
}: UserCardProps) {
  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.9}>
      <View style={styles.header}>
        <Avatar
          source={user.avatar}
          name={user.fullName}
          size="lg"
          showOnlineStatus
          isOnline={user.isOnline}
        />
        <View style={styles.userInfo}>
          <Text style={styles.fullName}>{user.fullName}</Text>
          <Text style={styles.username}>@{user.username}</Text>
          {user.location && (
            <View style={styles.locationContainer}>
              <MapPin size={14} color={COLORS.neutral[500]} />
              <Text style={styles.location}>{user.location}</Text>
            </View>
          )}
        </View>
      </View>

      {user.bio && (
        <Text style={styles.bio}>{truncateText(user.bio, 120)}</Text>
      )}

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statNumber}>{formatNumber(user.followersCount)}</Text>
          <Text style={styles.statLabel}>Followers</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNumber}>{formatNumber(user.followingCount)}</Text>
          <Text style={styles.statLabel}>Following</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNumber}>{formatNumber(user.postsCount)}</Text>
          <Text style={styles.statLabel}>Posts</Text>
        </View>
      </View>

      {user.interests.length > 0 && (
        <View style={styles.interests}>
          {user.interests.slice(0, 3).map((interest, index) => (
            <View key={index} style={styles.interestTag}>
              <Text style={styles.interestText}>{interest}</Text>
            </View>
          ))}
          {user.interests.length > 3 && (
            <Text style={styles.moreInterests}>+{user.interests.length - 3}</Text>
          )}
        </View>
      )}

      {showConnectButton && (
        <Button
          title={isConnected ? 'Connected' : 'Connect'}
          onPress={onConnect}
          variant={isConnected ? 'outline' : 'primary'}
          size="sm"
          style={styles.connectButton}
        />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  userInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  fullName: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  username: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginBottom: SPACING.xs,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  location: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  bio: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[100],
    marginBottom: SPACING.sm,
  },
  stat: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textTransform: 'uppercase',
  },
  interests: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  interestTag: {
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  interestText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
  },
  moreInterests: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  connectButton: {
    alignSelf: 'stretch',
  },
});