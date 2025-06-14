import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { 
  ArrowLeft, 
  BarChart3, 
  Users, 
  TrendingUp, 
  DollarSign, 
  MessageCircle, 
  Calendar,
  Settings,
  Plus,
  Eye,
  Heart,
  Share
} from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatNumber, formatTimeAgo } from '@/utils/helpers';

interface BusinessStats {
  totalViews: number;
  totalFollowers: number;
  totalEngagement: number;
  monthlyGrowth: number;
  totalMessages: number;
  totalPosts: number;
}

interface RecentActivity {
  id: string;
  type: 'follow' | 'message' | 'view' | 'engagement';
  user: string;
  timestamp: string;
  details: string;
}

export default function BusinessDashboard() {
  const { currentUser } = useGlobalState();
  const [businessProfile, setBusinessProfile] = useState<any>(null);
  const [businessStats, setBusinessStats] = useState<BusinessStats>({
    totalViews: 0,
    totalFollowers: 0,
    totalEngagement: 0,
    monthlyGrowth: 0,
    totalMessages: 0,
    totalPosts: 0,
  });
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }

    if (currentUser) {
      loadBusinessProfile();
      loadBusinessStats();
      loadRecentActivity();
    }
  };

  const loadBusinessProfile = () => {
    if (!currentUser) return;

    gun.get('onx_users').get(currentUser.username).once((userData) => {
      if (userData) {
        if (!userData.isBusiness) {
          Alert.alert('Access Denied', 'This feature is only available for business accounts.');
          router.back();
          return;
        }
        setBusinessProfile(userData);
      }
      setLoading(false);
    });
  };

  const loadBusinessStats = () => {
    if (!currentUser) return;

    // Load followers count
    gun.get('onx_followers').get(currentUser.username).map().once((followerData, followerId) => {
      if (followerData && followerData.status === 'follower') {
        setBusinessStats(prev => ({ ...prev, totalFollowers: prev.totalFollowers + 1 }));
      }
    });

    // Load posts count and engagement
    gun.get('onx_posts').map().once((postData, postId) => {
      if (postData && postData.userId === currentUser.username) {
        setBusinessStats(prev => ({ 
          ...prev, 
          totalPosts: prev.totalPosts + 1,
          totalViews: prev.totalViews + (postData.viewsCount || 0),
          totalEngagement: prev.totalEngagement + (postData.likesCount || 0) + (postData.commentsCount || 0)
        }));
      }
    });

    // Load messages count
    gun.get('onx_chats').map().once((chatData, chatId) => {
      if (chatData && chatId.includes(currentUser.username)) {
        gun.get('onx_chats').get(chatId).map().once((messageData, messageId) => {
          if (messageData && messageData.sender !== currentUser.username) {
            setBusinessStats(prev => ({ ...prev, totalMessages: prev.totalMessages + 1 }));
          }
        });
      }
    });

    // Mock monthly growth for now
    setBusinessStats(prev => ({ ...prev, monthlyGrowth: 15.2 }));
  };

  const loadRecentActivity = () => {
    // Mock recent activity data
    const mockActivity: RecentActivity[] = [
      {
        id: '1',
        type: 'follow',
        user: 'john_doe',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        details: 'started following your business'
      },
      {
        id: '2',
        type: 'message',
        user: 'sarah_smith',
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        details: 'sent you a message about your services'
      },
      {
        id: '3',
        type: 'engagement',
        user: 'mike_wilson',
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        details: 'liked and commented on your post'
      },
      {
        id: '4',
        type: 'view',
        user: 'emma_davis',
        timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
        details: 'viewed your business profile'
      },
    ];

    setRecentActivity(mockActivity);
  };

  const goBack = () => {
    router.back();
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'follow':
        return <Users size={16} color={COLORS.primary[500]} />;
      case 'message':
        return <MessageCircle size={16} color={COLORS.secondary[500]} />;
      case 'engagement':
        return <Heart size={16} color={COLORS.error} />;
      case 'view':
        return <Eye size={16} color={COLORS.neutral[500]} />;
      default:
        return <TrendingUp size={16} color={COLORS.neutral[500]} />;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={goBack} activeOpacity={0.7}>
            <ArrowLeft size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Business Dashboard</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!businessProfile?.isBusiness) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={goBack} activeOpacity={0.7}>
            <ArrowLeft size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Business Dashboard</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Business account required</Text>
          <Text style={styles.errorSubtext}>
            Switch to a business account in your profile settings to access this dashboard.
          </Text>
          <Button title="Go Back" onPress={goBack} variant="outline" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={goBack} activeOpacity={0.7}>
          <ArrowLeft size={24} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Business Dashboard</Text>
        <TouchableOpacity style={styles.settingsButton} activeOpacity={0.7}>
          <Settings size={24} color={COLORS.neutral[600]} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Business Info */}
        <View style={styles.businessInfoSection}>
          <Text style={styles.businessName}>{businessProfile.businessName}</Text>
          <Text style={styles.businessCategory}>{businessProfile.businessCategory}</Text>
          {businessProfile.businessWebsite && (
            <Text style={styles.businessWebsite}>{businessProfile.businessWebsite}</Text>
          )}
        </View>

        {/* Stats Overview */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <View style={styles.statHeader}>
                <Users size={24} color={COLORS.primary[500]} />
                <Text style={styles.statValue}>{formatNumber(businessStats.totalFollowers)}</Text>
              </View>
              <Text style={styles.statLabel}>Followers</Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statHeader}>
                <Eye size={24} color={COLORS.secondary[500]} />
                <Text style={styles.statValue}>{formatNumber(businessStats.totalViews)}</Text>
              </View>
              <Text style={styles.statLabel}>Profile Views</Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statHeader}>
                <Heart size={24} color={COLORS.error} />
                <Text style={styles.statValue}>{formatNumber(businessStats.totalEngagement)}</Text>
              </View>
              <Text style={styles.statLabel}>Engagement</Text>
            </View>

            <View style={styles.statCard}>
              <View style={styles.statHeader}>
                <TrendingUp size={24} color={COLORS.success} />
                <Text style={styles.statValue}>{businessStats.monthlyGrowth}%</Text>
              </View>
              <Text style={styles.statLabel}>Monthly Growth</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsSection}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionCard} activeOpacity={0.7}>
              <Plus size={24} color={COLORS.primary[500]} />
              <Text style={styles.actionLabel}>Create Post</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionCard} activeOpacity={0.7}>
              <MessageCircle size={24} color={COLORS.secondary[500]} />
              <Text style={styles.actionLabel}>Messages</Text>
              {businessStats.totalMessages > 0 && (
                <View style={styles.actionBadge}>
                  <Text style={styles.actionBadgeText}>{businessStats.totalMessages}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionCard} activeOpacity={0.7}>
              <BarChart3 size={24} color={COLORS.accent[500]} />
              <Text style={styles.actionLabel}>Analytics</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionCard} activeOpacity={0.7}>
              <Calendar size={24} color={COLORS.warning} />
              <Text style={styles.actionLabel}>Schedule</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Activity */}
        <View style={styles.activitySection}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <View style={styles.activityList}>
            {recentActivity.map((activity) => (
              <View key={activity.id} style={styles.activityItem}>
                <View style={styles.activityIcon}>
                  {getActivityIcon(activity.type)}
                </View>
                <View style={styles.activityContent}>
                  <Text style={styles.activityUser}>@{activity.user}</Text>
                  <Text style={styles.activityDetails}>{activity.details}</Text>
                  <Text style={styles.activityTime}>{formatTimeAgo(activity.timestamp)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Performance Insights */}
        <View style={styles.insightsSection}>
          <Text style={styles.sectionTitle}>Performance Insights</Text>
          <View style={styles.insightCard}>
            <Text style={styles.insightTitle}>Your business is growing!</Text>
            <Text style={styles.insightDescription}>
              You've gained {formatNumber(businessStats.totalFollowers)} followers and received {formatNumber(businessStats.totalEngagement)} engagements this month.
            </Text>
            <View style={styles.insightActions}>
              <Button
                title="View Full Analytics"
                variant="outline"
                size="sm"
                style={styles.insightButton}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: SPACING.sm,
    marginRight: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    flex: 1,
  },
  headerSpacer: {
    width: 40,
  },
  settingsButton: {
    padding: SPACING.sm,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  errorText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  errorSubtext: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  businessInfoSection: {
    backgroundColor: COLORS.white,
    margin: SPACING.md,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  businessName: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.xs,
  },
  businessCategory: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginBottom: SPACING.xs,
  },
  businessWebsite: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.primary[500],
  },
  statsSection: {
    margin: SPACING.md,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.md,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  statCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    flex: 1,
    minWidth: '47%',
    ...SHADOWS.sm,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  statValue: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  actionsSection: {
    margin: SPACING.md,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  actionCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    flex: 1,
    minWidth: '47%',
    alignItems: 'center',
    position: 'relative',
    ...SHADOWS.sm,
  },
  actionLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
    marginTop: SPACING.sm,
  },
  actionBadge: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  actionBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
  },
  activitySection: {
    margin: SPACING.md,
  },
  activityList: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  activityItem: {
    flexDirection: 'row',
    padding: SPACING.md,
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
  },
  activityUser: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  activityDetails: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginTop: 2,
  },
  activityTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginTop: 2,
  },
  insightsSection: {
    margin: SPACING.md,
  },
  insightCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  insightTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.sm,
  },
  insightDescription: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    lineHeight: 22,
    marginBottom: SPACING.md,
  },
  insightActions: {
    flexDirection: 'row',
  },
  insightButton: {
    flex: 1,
  },
});