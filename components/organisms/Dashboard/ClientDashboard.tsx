import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Platform, Dimensions, ViewStyle, TextStyle, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShoppingBag, MessageCircle, Heart, Bookmark, Clock, ChevronRight } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { useGlobalState } from '@/hooks/useGlobalState';
import { formatTimeAgo } from '@/utils/helpers';
import Avatar from '@/components/ui/Avatar';

const { width } = Dimensions.get('window');
const isSmallScreen = width < 768;

const ClientDashboard = () => {
  const { currentUser } = useGlobalState();
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalLikes: 0,
    totalComments: 0,
    totalBookmarks: 0,
  });
  const [recentActivity, setRecentActivity] = useState<any[]>([
    {
      id: '1',
      type: 'like',
      content: 'Someone liked your post about cannabis cultivation',
      timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      user: {
        username: 'user1',
        fullName: 'User One',
      }
    },
    {
      id: '2',
      type: 'comment',
      content: 'Someone commented on your post about wellness',
      timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      user: {
        username: 'user2',
        fullName: 'User Two',
      }
    },
    {
      id: '3',
      type: 'follow',
      content: 'Someone started following you',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      user: {
        username: 'user3',
        fullName: 'User Three',
      }
    },
  ]);

  const renderActivityItem = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.activityItem}>
      <View style={styles.activityIcon}>
        {item.type === 'like' && <Heart size={16} color={COLORS.error} />}
        {item.type === 'comment' && <MessageCircle size={16} color={COLORS.primary[500]} />}
        {item.type === 'follow' && <Avatar size="sm" name={item.user.fullName} />}
        {item.type === 'bookmark' && <Bookmark size={16} color={COLORS.primary[500]} />}
      </View>
      <View style={styles.activityContent}>
        <Text style={styles.activityText}>{item.content}</Text>
        <Text style={styles.activityTime}>{formatTimeAgo(item.timestamp)}</Text>
      </View>
      <ChevronRight size={16} color={COLORS.neutral[300]} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text style={styles.title}>My Dashboard</Text>
        <Text style={styles.subtitle}>Track your activity and engagement</Text>
        <Text style={styles.roleText}>Role: {currentUser?.role || 'user'}</Text>
      </View>

      <View style={styles.profileCard}>
        <Avatar
          source={currentUser?.avatar}
          name={currentUser?.fullName || ''}
          size="lg"
        />
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{currentUser?.fullName}</Text>
          <Text style={styles.profileUsername}>@{currentUser?.username}</Text>
          <TouchableOpacity style={styles.editProfileButton}>
            <Text style={styles.editProfileText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statTitle}>Posts</Text>
          <Text style={styles.statValue}>{stats.totalPosts}</Text>
          <View style={styles.statIcon}>
            <MessageCircle size={24} color={COLORS.primary[500]} />
          </View>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statTitle}>Likes</Text>
          <Text style={styles.statValue}>{stats.totalLikes}</Text>
          <View style={styles.statIcon}>
            <Heart size={24} color={COLORS.error} />
          </View>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statTitle}>Comments</Text>
          <Text style={styles.statValue}>{stats.totalComments}</Text>
          <View style={styles.statIcon}>
            <MessageCircle size={24} color={COLORS.secondary[500]} />
          </View>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statTitle}>Bookmarks</Text>
          <Text style={styles.statValue}>{stats.totalBookmarks}</Text>
          <View style={styles.statIcon}>
            <Bookmark size={24} color={COLORS.primary[500]} />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <TouchableOpacity>
            <Text style={styles.sectionAction}>View All</Text>
          </TouchableOpacity>
        </View>
        
        {recentActivity.length > 0 ? (
          <FlatList
            data={recentActivity}
            renderItem={renderActivityItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />
        ) : (
          <View style={styles.emptyState}>
            <Clock size={24} color={COLORS.neutral[300]} />
            <Text style={styles.emptyStateText}>No recent activity</Text>
          </View>
        )}
      </View>
      </ScrollView>
    </SafeAreaView>
  );
};

interface ClientDashboardStyles {
  container: ViewStyle;
  scrollContent: ViewStyle;
  header: ViewStyle;
  title: TextStyle;
  subtitle: TextStyle;
  roleText: TextStyle;
  profileCard: ViewStyle;
  profileInfo: ViewStyle;
  profileName: TextStyle;
  profileUsername: TextStyle;
  editProfileButton: ViewStyle;
  editProfileText: TextStyle;
  statsContainer: ViewStyle;
  statCard: ViewStyle;
  statTitle: TextStyle;
  statValue: TextStyle;
  statIcon: ViewStyle;
  section: ViewStyle;
  sectionHeader: ViewStyle;
  sectionTitle: TextStyle;
  sectionAction: TextStyle;
  activityItem: ViewStyle;
  activityIcon: ViewStyle;
  activityContent: ViewStyle;
  activityText: TextStyle;
  activityTime: TextStyle;
  emptyState: ViewStyle;
  emptyStateText: TextStyle;
}

const styles = StyleSheet.create<ClientDashboardStyles>({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  header: {
    marginBottom: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  roleText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[600],
    marginTop: SPACING.xs,
  },
  profileCard: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  profileInfo: {
    marginLeft: SPACING.lg,
    flex: 1,
  },
  profileName: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  profileUsername: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginBottom: SPACING.sm,
  },
  editProfileButton: {
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
  },
  editProfileText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: SPACING.lg,
  },
  statCard: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginRight: SPACING.md,
    marginBottom: SPACING.md,
    width: isSmallScreen ? '48%' : '23%',
    ...SHADOWS.sm,
    position: 'relative',
  },
  statTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[300],
    marginBottom: SPACING.xs,
  },
  statValue: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  statIcon: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    opacity: 0.8,
  },
  section: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  sectionAction: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  activityContent: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  activityText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  activityTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginTop: SPACING.xs,
  },
  emptyState: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginTop: SPACING.sm,
  },
});

export default ClientDashboard;