import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { usePosts } from '@/hooks/usePosts';
import { useNotifications } from '@/hooks/useNotifications';
import { useGlobalState } from '@/hooks/useGlobalState';
import FrostedCard from '@/components/ui/FrostedCard';
import i18n from '@/i18n';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';

interface DashboardOverviewProps {
  onNavigate: (tab: string) => void;
}

export default function DashboardOverview({
  onNavigate,
}: DashboardOverviewProps) {
  const { posts } = usePosts();
  const { notifications } = useNotifications();
  const { chats, allUsers, currentUser, searchUsers } = useGlobalState();

  const recentPosts = posts.slice(0, 3);
  const recentNotifications = notifications.slice(0, 3);
  const recentChats = chats.slice(0, 3).map((chat) => {
    const parts = chat.chatId.split('_');
    const other = parts.find((u) => u !== currentUser?.username) || '';
    const user = allUsers.find((u) => u.username === other);
    return {
      username: other,
      fullName: user?.fullName || other,
      lastMessage: chat.lastMessage,
    };
  });
  const discoveryUsers = searchUsers('').slice(0, 3);

  return (
    <View style={styles.container}>
      {recentPosts.length > 0 && (
        <View style={styles.section}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {i18n.t('dashboardScreen.overviewPosts')}
            </Text>
            <TouchableOpacity onPress={() => onNavigate('home')}>
              <Text style={styles.link}>
                {i18n.t('dashboardScreen.viewAll')}
              </Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {recentPosts.map((post) => (
              <FrostedCard key={post.id} style={styles.card}>
                <Text numberOfLines={2}>{post.content}</Text>
              </FrostedCard>
            ))}
          </ScrollView>
        </View>
      )}

      {recentNotifications.length > 0 && (
        <View style={styles.section}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {i18n.t('dashboardScreen.overviewNotifications')}
            </Text>
            <TouchableOpacity onPress={() => onNavigate('notifications')}>
              <Text style={styles.link}>
                {i18n.t('dashboardScreen.viewAll')}
              </Text>
            </TouchableOpacity>
          </View>
          {recentNotifications.map((n) => (
            <FrostedCard key={n.id} style={styles.card}>
              <Text numberOfLines={2}>{n.title}</Text>
            </FrostedCard>
          ))}
        </View>
      )}

      {recentChats.length > 0 && (
        <View style={styles.section}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {i18n.t('dashboardScreen.overviewMessages')}
            </Text>
            <TouchableOpacity onPress={() => onNavigate('messages')}>
              <Text style={styles.link}>
                {i18n.t('dashboardScreen.viewAll')}
              </Text>
            </TouchableOpacity>
          </View>
          {recentChats.map((c) => (
            <FrostedCard key={c.username} style={styles.card}>
              <Text style={styles.itemTitle}>{c.fullName}</Text>
              {c.lastMessage && (
                <Text numberOfLines={1} style={styles.subText}>
                  {c.lastMessage.text}
                </Text>
              )}
            </FrostedCard>
          ))}
        </View>
      )}

      {discoveryUsers.length > 0 && (
        <View style={styles.section}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {i18n.t('dashboardScreen.overviewDiscovery')}
            </Text>
            <TouchableOpacity onPress={() => onNavigate('discovery')}>
              <Text style={styles.link}>
                {i18n.t('dashboardScreen.viewAll')}
              </Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {discoveryUsers.map((u) => (
              <FrostedCard key={u.username} style={styles.card}>
                <Text style={styles.itemTitle}>{u.fullName || u.username}</Text>
              </FrostedCard>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: SPACING.md },
  section: { marginBottom: SPACING.lg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  title: { color: COLORS.neutral[700], fontFamily: 'Inter-Medium' },
  link: { color: COLORS.primary[500], fontFamily: 'Inter-Medium' },
  card: {
    marginHorizontal: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    minWidth: 120,
  },
  itemTitle: {
    color: COLORS.neutral[700],
    fontFamily: 'Inter-Medium',
    marginBottom: SPACING.xs,
  },
  subText: {
    color: COLORS.neutral[500],
    fontFamily: 'Inter-Regular',
    fontSize: 12,
  },
});
