import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import Avatar from '@/components/ui/Avatar';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { Notification } from '@/types';

interface NotificationItemProps {
  notification: Notification;
  onPress: () => void;
  onMarkAsRead: () => void;
}

export function NotificationItem({ notification, onPress, onMarkAsRead }: NotificationItemProps) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.container}>
      {notification.image ? (
        <Image source={{ uri: notification.image }} style={styles.image} />
      ) : (
        notification.fromUser && (
          <Avatar
            source={notification.fromUser.avatar || undefined}
            name={
              notification.fromUser.fullName || notification.fromUser.username
            }
            size="sm"
            style={styles.avatar}
          />
        )
      )}
      <View style={styles.content}>
        <Text style={[styles.title, !notification.isRead && styles.unread]} numberOfLines={1}>
          {notification.title}
        </Text>
        <Text style={styles.body} numberOfLines={2}>{notification.content}</Text>
        <Text style={styles.time}>{new Date(notification.createdAt).toLocaleString()}</Text>
      </View>
      {!notification.isRead && (
        <TouchableOpacity onPress={onMarkAsRead} style={styles.dot} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  avatar: {
    marginRight: SPACING.sm,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: FONT_SIZES.md,
    color: COLORS.neutral[600],
  },
  body: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.neutral[400],
  },
  time: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.neutral[300],
  },
  unread: {
    fontWeight: '700',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary[500],
  },
  image: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.sm,
    marginRight: SPACING.sm,
  },
});
