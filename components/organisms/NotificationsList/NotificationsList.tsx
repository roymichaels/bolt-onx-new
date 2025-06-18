import React from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { useNotifications } from '@/hooks/useNotifications';
import { NotificationItem } from '@/components/molecules/NotificationItem/NotificationItem';
import { COLORS } from '@/utils/constants';
import { eventEmitter } from '@/utils';
import { databaseService } from '@/services/database/DatabaseService';

export function NotificationsList() {
  const { notifications, loading, markAsRead, markAllAsRead } = useNotifications();

  const handlePress = async (n: any) => {
    if (!n.isRead) await markAsRead(n.id);

    const username = n.fromUser?.username || n.relatedId;
    if (username) {
      const userData = await databaseService.getUser(username);
      if (userData) {
        eventEmitter.emit('openProfileModal', {
          username: userData.username,
          fullName: userData.fullName,
          avatar: userData.avatar,
          role: n.fromUser?.role || 'user',
          isOnline: userData.isOnline,
          lastSeen: userData.lastSeen,
          joinedAt: userData.createdAt,
          interests: userData.interests || ['Cannabis', 'Wellness'],
          location: userData.location,
        });
      }
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={notifications}
        renderItem={({ item }) => (
          <NotificationItem
            notification={item}
            onPress={() => handlePress(item)}
            onMarkAsRead={() => markAsRead(item.id)}
          />
        )}
        keyExtractor={(item) => item.id}
        refreshing={loading}
        onRefresh={() => {}}
        contentContainerStyle={notifications.length === 0 && styles.empty}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
