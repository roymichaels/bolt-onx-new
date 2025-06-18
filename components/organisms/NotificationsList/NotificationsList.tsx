import React from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { useNotifications } from '@/hooks/useNotifications';
import { NotificationItem } from '@/components/molecules/NotificationItem/NotificationItem';
import { COLORS } from '@/utils/constants';

export function NotificationsList() {
  const { notifications, loading, markAsRead, markAllAsRead } = useNotifications();

  const handlePress = (n: any) => {
    if (!n.isRead) markAsRead(n.id);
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
