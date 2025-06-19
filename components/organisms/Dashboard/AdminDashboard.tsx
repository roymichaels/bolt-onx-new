import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Platform,
  Dimensions,
  ViewStyle,
  TextStyle,
  ScrollView,
  ColorValue,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { MainTemplate } from '@/components/templates/MainTemplate/MainTemplate';
import FrostedCard from '@/components/ui/FrostedCard';
import { HEADER_GRADIENT } from '@/utils/constants';
import { router } from 'expo-router';
import eventEmitter from '@/utils/eventEmitter';
import {
  Users,
  MessageCircle,
  Building,
  Flag,
  ChevronRight,
} from 'lucide-react-native';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  BORDER_RADIUS,
  SHADOWS,
} from '@/utils/constants';
import Avatar from '@/components/ui/Avatar';
import { useGlobalState } from '@/hooks/useGlobalState';
import { formatTimeAgo, hasPermission } from '@/utils/helpers';
import i18n from '@/i18n';

const { width } = Dimensions.get('window');
const isSmallScreen = width < 768;

interface AdminDashboardProps {
  stats: {
    totalUsers: number;
    activeUsers: number;
    totalPosts: number;
    totalMessages: number;
    totalBusinesses: number;
    flaggedContent: number;
  };
  flaggedItems: any[];
  recentUsers: any[];
}

const AdminDashboard = ({
  stats,
  flaggedItems,
  recentUsers,
}: AdminDashboardProps) => {
  const { currentUser } = useGlobalState();

  const handleRecentUserPress = (user: any) => {
    eventEmitter.emit('openProfileModal', {
      username: user.username,
      fullName: user.fullName,
      avatar: user.avatar,
      role: user.role || 'user',
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
      joinedAt: user.createdAt,
      interests: user.interests || ['Cannabis', 'Wellness'],
      location: user.location,
    });
  };

  const handleViewAllUsers = () => {
    router.push('/users');
  };

  const renderFlaggedItem = ({ item }: { item: any }) => (
    <View style={styles.flaggedItem}>
      <View style={styles.flaggedHeader}>
        <View style={styles.flaggedType}>
          {(item.type === 'post' || item.type === 'comment') && (
            <MessageCircle size={16} color={COLORS.error} />
          )}
          {item.type === 'user' && <Users size={16} color={COLORS.error} />}
        </View>
        <View style={styles.flaggedContent}>
          <Text style={styles.flaggedText}>
            {item.type === 'user'
              ? i18n.t('dashboardScreen.userReported', { user: item.contentId })
              : item.type === 'post'
              ? i18n.t('dashboardScreen.postReported')
              : i18n.t('dashboardScreen.commentReported')}
          </Text>
          <Text style={styles.flaggedReason}>{item.reason}</Text>
          <Text style={styles.flaggedTime}>
            {formatTimeAgo(item.timestamp)}
          </Text>
        </View>
      </View>
      {(() => {
        const canAct =
          item.type === 'user'
            ? hasPermission(currentUser, 'canManageUsers')
            : hasPermission(currentUser, 'canModerateContent');
        if (!canAct) return null;
        return (
          <View style={styles.flaggedActions}>
            <TouchableOpacity style={styles.flaggedAction}>
              <Text style={styles.flaggedActionText}>
                {item.type === 'user'
                  ? i18n.t('dashboardScreen.banUser')
                  : i18n.t('general.delete')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.flaggedAction}>
              <Text style={styles.flaggedActionText}>
                {i18n.t('dashboardScreen.ignore')}
              </Text>
            </TouchableOpacity>
          </View>
        );
      })()}
    </View>
  );

  const renderRecentUser = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.recentUser}
      onPress={() => handleRecentUserPress(item)}
    >
      <Avatar
        source={item.avatar}
        name={item.fullName}
        size="sm"
        showOnlineStatus
        isOnline={item.isOnline}
      />
      <View style={styles.recentUserInfo}>
        <Text style={styles.recentUserName}>{item.fullName}</Text>
        <Text style={styles.recentUserUsername}>@{item.username}</Text>
        <Text style={styles.recentUserTime}>
          {i18n.t('profileScreen.joined')} {formatTimeAgo(item.createdAt)}
        </Text>
      </View>
      <View style={styles.recentUserAction}>
        <ChevronRight size={16} color={COLORS.neutral[300]} />
      </View>
    </TouchableOpacity>
  );

  return (
    <MainTemplate>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 🔧 Fixed: HEADER_GRADIENT as typed tuple */}
        <LinearGradient colors={HEADER_GRADIENT} style={styles.header}>
          <Text style={styles.title}>
            {i18n.t('dashboardScreen.adminTitle')}
          </Text>
          <Text style={styles.subtitle}>
            {i18n.t('dashboardScreen.adminSubtitle')}
          </Text>
          <Text style={styles.roleText}>
            {i18n.t('dashboardScreen.role')}: {currentUser?.role || 'admin'}
          </Text>
        </LinearGradient>

        <View style={styles.statsContainer}>
          <FrostedCard style={styles.statCard}>
            <Text style={styles.statTitle}>
              {i18n.t('dashboardScreen.totalUsersLabel')}
            </Text>
            <Text style={styles.statValue}>{stats.totalUsers}</Text>
            <View style={styles.statIcon}>
              <Users size={24} color={COLORS.primary[500]} />
            </View>
          </FrostedCard>

          <FrostedCard style={styles.statCard}>
            <Text style={styles.statTitle}>
              {i18n.t('dashboardScreen.activeUsersLabel')}
            </Text>
            <Text style={styles.statValue}>{stats.activeUsers}</Text>
            <View style={styles.statIcon}>
              <Users size={24} color={COLORS.success} />
            </View>
          </FrostedCard>

          <FrostedCard style={styles.statCard}>
            <Text style={styles.statTitle}>
              {i18n.t('dashboardScreen.totalPostsLabel')}
            </Text>
            <Text style={styles.statValue}>{stats.totalPosts}</Text>
            <View style={styles.statIcon}>
              <MessageCircle size={24} color={COLORS.primary[500]} />
            </View>
          </FrostedCard>

          <FrostedCard style={styles.statCard}>
            <Text style={styles.statTitle}>
              {i18n.t('dashboardScreen.totalMessagesLabel')}
            </Text>
            <Text style={styles.statValue}>{stats.totalMessages}</Text>
            <View style={styles.statIcon}>
              <MessageCircle size={24} color={COLORS.secondary[500]} />
            </View>
          </FrostedCard>

          <FrostedCard style={styles.statCard}>
            <Text style={styles.statTitle}>
              {i18n.t('dashboardScreen.totalBusinessesLabel')}
            </Text>
            <Text style={styles.statValue}>{stats.totalBusinesses}</Text>
            <View style={styles.statIcon}>
              <Building size={24} color={COLORS.primary[500]} />
            </View>
          </FrostedCard>

          <FrostedCard style={styles.statCard}>
            <Text style={styles.statTitle}>
              {i18n.t('dashboardScreen.flaggedContentLabel')}
            </Text>
            <Text style={styles.statValue}>{stats.flaggedContent}</Text>
            <View style={styles.statIcon}>
              <Flag size={24} color={COLORS.error} />
            </View>
          </FrostedCard>
        </View>

        <View style={styles.contentContainer}>
          <FrostedCard style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {i18n.t('dashboardScreen.flaggedContentLabel')}
              </Text>
              <TouchableOpacity>
                <Text style={styles.sectionAction}>
                  {i18n.t('dashboardScreen.viewAll')}
                </Text>
              </TouchableOpacity>
            </View>
            {flaggedItems.length > 0 ? (
              <FlatList
                data={flaggedItems}
                renderItem={renderFlaggedItem}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
              />
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>
                  {i18n.t('dashboardScreen.noFlaggedContent')}
                </Text>
              </View>
            )}
          </FrostedCard>

          <FrostedCard
            style={[styles.section, isSmallScreen && { marginLeft: 0 }]}
          >
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {i18n.t('dashboardScreen.recentUsers')}
              </Text>
              <TouchableOpacity onPress={handleViewAllUsers}>
                <Text style={styles.sectionAction}>
                  {i18n.t('dashboardScreen.viewAll')}
                </Text>
              </TouchableOpacity>
            </View>
            {recentUsers.length > 0 ? (
              <FlatList
                data={recentUsers}
                renderItem={renderRecentUser}
                keyExtractor={(item) => item.username}
                scrollEnabled={false}
              />
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>
                  {i18n.t('dashboardScreen.noRecentUsers')}
                </Text>
              </View>
            )}
          </FrostedCard>
        </View>
      </ScrollView>
    </MainTemplate>
  );
};

export default AdminDashboard;

interface AdminDashboardStyles {
  container: ViewStyle;
  scrollContent: ViewStyle;
  header: ViewStyle;
  title: TextStyle;
  subtitle: TextStyle;
  roleText: TextStyle;
  statsContainer: ViewStyle;
  statCard: ViewStyle;
  statTitle: TextStyle;
  statValue: TextStyle;
  statIcon: ViewStyle;
  section: ViewStyle;
  sectionHeader: ViewStyle;
  sectionTitle: TextStyle;
  sectionAction: TextStyle;
  flaggedItem: ViewStyle;
  flaggedHeader: ViewStyle;
  flaggedType: ViewStyle;
  flaggedContent: ViewStyle;
  flaggedText: TextStyle;
  flaggedReason: TextStyle;
  flaggedTime: TextStyle;
  flaggedActions: ViewStyle;
  flaggedAction: ViewStyle;
  flaggedActionText: TextStyle;
  recentUser: ViewStyle;
  recentUserInfo: ViewStyle;
  recentUserName: TextStyle;
  recentUserUsername: TextStyle;
  recentUserTime: TextStyle;
  recentUserAction: ViewStyle;
  emptyState: ViewStyle;
  emptyStateText: TextStyle;
  contentContainer: ViewStyle;
  userManagementSection: ViewStyle;
}

const styles = StyleSheet.create<AdminDashboardStyles>({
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
    width:
      Platform.OS === 'web'
        ? width < 768
          ? '100%'
          : width < 1024
          ? '48%'
          : '31%'
        : '100%',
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
    fontSize: FONT_SIZES.xxl,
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
  contentContainer: {
    flexDirection: width < 768 ? 'column' : 'row',
    flexWrap: 'wrap',
  },
  section: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
    width: width < 768 ? '100%' : '48%',
    marginRight: width < 768 ? 0 : SPACING.md,
  },
  userManagementSection: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
    width: '100%',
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
  flaggedItem: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
    paddingVertical: SPACING.sm,
  },
  flaggedHeader: {
    flexDirection: 'row',
    marginBottom: SPACING.xs,
  },
  flaggedType: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.error + '20',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  flaggedContent: {
    flex: 1,
  },
  flaggedText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  flaggedReason: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  flaggedTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginTop: SPACING.xs,
  },
  flaggedActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: SPACING.xs,
  },
  flaggedAction: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    marginLeft: SPACING.sm,
  },
  flaggedActionText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  recentUser: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  recentUserInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  recentUserName: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  recentUserUsername: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  recentUserTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginTop: SPACING.xs,
  },
  recentUserAction: {
    padding: SPACING.xs,
  },
  emptyState: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
});
