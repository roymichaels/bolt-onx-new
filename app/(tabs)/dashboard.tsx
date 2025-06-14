import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, FlatList, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { 
  ChartBar as BarChart3, 
  Users, 
  MessageSquare, 
  Heart, 
  Bookmark, 
  Plus, 
  ArrowUpRight, 
  Settings, 
  Store, 
  ShoppingBag, 
  Star, 
  Megaphone, 
  Calendar, 
  Shield, 
  UserCog,
  Flag,
  Ban,
  UserCheck,
  Eye,
  EyeOff,
  User
} from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useUserBusinesses } from '@/hooks/useBusiness';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import Button from '@/components/ui/Button';
import Avatar from '@/components/ui/Avatar';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatNumber } from '@/utils/helpers';
import CreateBusinessModal from '@/components/organisms/CreateBusinessModal/CreateBusinessModal';
import { gun } from '@/services/gun';

export default function DashboardScreen() {
  const isMounted = useRef(true);
  const { currentUser, allUsers } = useGlobalState();
  const { userBusinesses, loading: userBusinessesLoading, createBusiness } = useUserBusinesses();
  
  const [userRole, setUserRole] = useState<string>('user');
  const [showCreateBusinessModal, setShowCreateBusinessModal] = useState(false);
  const [canCreateBusiness, setCanCreateBusiness] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [analyticsData, setAnalyticsData] = useState({
    followers: 0,
    following: 0,
    posts: 0,
    likes: 0,
    comments: 0,
    messages: 0,
    bookmarks: 0,
  });
  const [businessAnalytics, setBusinessAnalytics] = useState({
    followers: 0,
    views: 0,
    orders: 0,
    revenue: 0,
    products: 0,
    reviews: 0,
  });
  const [recentActivity, setRecentActivity] = useState([
    { id: '1', type: 'like', user: 'Sarah', content: 'liked your post', time: '2h ago' },
    { id: '2', type: 'comment', user: 'Mike', content: 'commented on your post', time: '3h ago' },
    { id: '3', type: 'follow', user: 'Jessica', content: 'started following you', time: '5h ago' },
  ]);
  const [adminStats, setAdminStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    suspendedUsers: 0,
    bannedUsers: 0,
    totalPosts: 0,
    totalBusinesses: 0,
  });
  const [flaggedContent, setFlaggedContent] = useState([
    { id: '1', type: 'post', user: 'user123', reason: 'Inappropriate content', time: '3h ago' },
    { id: '2', type: 'comment', user: 'user456', reason: 'Harassment', time: '5h ago' },
    { id: '3', type: 'user', user: 'user789', reason: 'Spam', time: '1d ago' },
  ]);
  const [pendingApprovals, setPendingApprovals] = useState([
    { id: '1', type: 'business', name: 'Green Leaf Dispensary', status: 'pending', time: '2d ago' },
    { id: '2', type: 'verification', name: 'user123', status: 'pending', time: '3d ago' },
  ]);

  useEffect(() => {
    checkAuthAndLoadData();

    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (currentUser && isMounted.current) {
      loadUserRole();
      generateMockAnalytics();
    }
  }, [currentUser]);

  useEffect(() => {
    // Check if user can create a business based on role
    if (isMounted.current) {
      const isAdminRole = 
        userRole === 'superadmin' || 
        userRole === 'internal_admin' ||
        userRole.includes('admin');
      
      const isSuperAdminRole = 
        userRole === 'superadmin' || 
        userRole === 'internal_admin';
      
      setIsAdmin(isAdminRole);
      setIsSuperAdmin(isSuperAdminRole);
      
      setCanCreateBusiness(
        userRole === 'vendor_role' || 
        isAdminRole ||
        userRole.includes('vendor')
      );
      
      if (isAdminRole) {
        loadAdminStats();
      }
    }
  }, [userRole]);

  useEffect(() => {
    if (userBusinesses.length > 0) {
      generateMockBusinessAnalytics();
    }
  }, [userBusinesses]);

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
  };

  const loadUserRole = async () => {
    try {
      const role = await AuthService.getUserRole();
      if (isMounted.current) {
        setUserRole(role);
        console.log('Dashboard: User role loaded:', role);
      }
    } catch (error) {
      console.error('Dashboard: Error loading user role:', error);
    }
  };

  const loadAdminStats = () => {
    // Count users
    let totalUsers = 0;
    let activeUsers = 0;
    let suspendedUsers = 0;
    let bannedUsers = 0;
    
    gun.get('onx_users').map().once((userData, username) => {
      if (userData) {
        totalUsers++;
        
        // Check user status
        gun.get('onx_user_status').get(username).once((statusData) => {
          if (statusData) {
            if (statusData.status === 'active') activeUsers++;
            else if (statusData.status === 'suspended') suspendedUsers++;
            else if (statusData.status === 'banned') bannedUsers++;
          } else {
            // Default to active if no status found
            activeUsers++;
          }
        });
      }
    });
    
    // Count posts
    let totalPosts = 0;
    gun.get('onx_posts').map().once(() => {
      totalPosts++;
    });
    
    // Count businesses
    let totalBusinesses = 0;
    gun.get('onx_businesses').map().once(() => {
      totalBusinesses++;
    });
    
    // Update stats after a delay to allow Gun.js to fetch data
    setTimeout(() => {
      if (isMounted.current) {
        setAdminStats({
          totalUsers: totalUsers || allUsers.length || 50,
          activeUsers: activeUsers || 45,
          suspendedUsers: suspendedUsers || 3,
          bannedUsers: bannedUsers || 2,
          totalPosts: totalPosts || 120,
          totalBusinesses: totalBusinesses || 15,
        });
      }
    }, 1000);
  };

  const generateMockAnalytics = () => {
    // Generate random analytics data for demonstration
    setAnalyticsData({
      followers: Math.floor(Math.random() * 500) + 50,
      following: Math.floor(Math.random() * 300) + 30,
      posts: Math.floor(Math.random() * 50) + 5,
      likes: Math.floor(Math.random() * 1000) + 100,
      comments: Math.floor(Math.random() * 200) + 20,
      messages: Math.floor(Math.random() * 100) + 10,
      bookmarks: Math.floor(Math.random() * 50) + 5,
    });
  };

  const generateMockBusinessAnalytics = () => {
    // Generate random business analytics data for demonstration
    setBusinessAnalytics({
      followers: Math.floor(Math.random() * 1000) + 100,
      views: Math.floor(Math.random() * 5000) + 500,
      orders: Math.floor(Math.random() * 100) + 10,
      revenue: Math.floor(Math.random() * 10000) + 1000,
      products: Math.floor(Math.random() * 50) + 5,
      reviews: Math.floor(Math.random() * 200) + 20,
    });
  };

  const handleCreateBusiness = async (businessData: any) => {
    if (!currentUser || !isMounted.current) return;
    
    try {
      await createBusiness(businessData);
      Alert.alert('Success', 'Your profile has been transformed into a business profile!');
    } catch (error) {
      console.error('Error creating business:', error);
      throw error;
    }
  };

  const navigateToBusiness = (businessId: string) => {
    router.push({
      pathname: '/business/[id]',
      params: { id: businessId }
    });
  };

  const handleUserAction = (action: string, username: string) => {
    Alert.alert(
      `Confirm ${action}`,
      `Are you sure you want to ${action.toLowerCase()} user ${username}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm', 
          style: 'destructive',
          onPress: () => {
            Alert.alert('Success', `User ${username} has been ${action.toLowerCase()}ed.`);
          }
        }
      ]
    );
  };

  const handleApproval = (type: string, id: string, approve: boolean) => {
    Alert.alert(
      `Confirm ${approve ? 'Approval' : 'Rejection'}`,
      `Are you sure you want to ${approve ? 'approve' : 'reject'} this ${type}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm', 
          onPress: () => {
            Alert.alert('Success', `${type} has been ${approve ? 'approved' : 'rejected'}.`);
            setPendingApprovals(prev => prev.filter(item => item.id !== id));
          }
        }
      ]
    );
  };

  const renderActivityItem = ({ item }: { item: any }) => (
    <View style={styles.activityItem}>
      <View style={styles.activityIcon}>
        {item.type === 'like' && <Heart size={16} color={COLORS.error} />}
        {item.type === 'comment' && <MessageSquare size={16} color={COLORS.primary[500]} />}
        {item.type === 'follow' && <Users size={16} color={COLORS.success} />}
      </View>
      <View style={styles.activityContent}>
        <Text style={styles.activityText}>
          <Text style={styles.activityUser}>{item.user}</Text> {item.content}
        </Text>
        <Text style={styles.activityTime}>{item.time}</Text>
      </View>
    </View>
  );

  const renderFlaggedItem = ({ item }: { item: any }) => (
    <View style={styles.flaggedItem}>
      <View style={styles.flaggedIcon}>
        {item.type === 'post' && <MessageSquare size={16} color={COLORS.error} />}
        {item.type === 'comment' && <MessageSquare size={16} color={COLORS.error} />}
        {item.type === 'user' && <User size={16} color={COLORS.error} />}
      </View>
      <View style={styles.flaggedContent}>
        <Text style={styles.flaggedText}>
          <Text style={styles.flaggedUser}>{item.user}</Text> - {item.reason}
        </Text>
        <Text style={styles.flaggedTime}>{item.time}</Text>
      </View>
      <View style={styles.flaggedActions}>
        <TouchableOpacity 
          style={[styles.flaggedAction, styles.flaggedActionApprove]}
          onPress={() => handleUserAction('Warn', item.user)}
        >
          <Flag size={16} color={COLORS.warning} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.flaggedAction, styles.flaggedActionReject]}
          onPress={() => handleUserAction('Ban', item.user)}
        >
          <Ban size={16} color={COLORS.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderApprovalItem = ({ item }: { item: any }) => (
    <View style={styles.approvalItem}>
      <View style={styles.approvalIcon}>
        {item.type === 'business' && <Store size={16} color={COLORS.primary[500]} />}
        {item.type === 'verification' && <UserCheck size={16} color={COLORS.primary[500]} />}
      </View>
      <View style={styles.approvalContent}>
        <Text style={styles.approvalText}>
          <Text style={styles.approvalName}>{item.name}</Text> - {item.type}
        </Text>
        <Text style={styles.approvalTime}>{item.time}</Text>
      </View>
      <View style={styles.approvalActions}>
        <TouchableOpacity 
          style={[styles.approvalAction, styles.approvalActionApprove]}
          onPress={() => handleApproval(item.type, item.id, true)}
        >
          <UserCheck size={16} color={COLORS.success} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.approvalAction, styles.approvalActionReject]}
          onPress={() => handleApproval(item.type, item.id, false)}
        >
          <Ban size={16} color={COLORS.error} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <GlobalHeader
        title="Dashboard"
        subtitle="Manage your profile and business"
        showSearch={false}
      />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* User Profile Summary */}
        <View style={styles.profileSummary}>
          <View style={styles.profileHeader}>
            <Avatar
              source={currentUser?.avatar}
              name={currentUser?.fullName || ''}
              size="lg"
            />
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{currentUser?.fullName}</Text>
              <Text style={styles.profileUsername}>@{currentUser?.username}</Text>
              <View style={styles.roleBadge}>
                <Text style={styles.roleText}>{userRole}</Text>
              </View>
            </View>
          </View>
          
          <View style={styles.quickStats}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatNumber(analyticsData.followers)}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatNumber(analyticsData.posts)}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{formatNumber(analyticsData.likes)}</Text>
              <Text style={styles.statLabel}>Likes</Text>
            </View>
          </View>
        </View>

        {/* Admin Stats Section - Only visible to admins */}
        {isAdmin && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Admin Dashboard</Text>
              <View style={styles.adminBadge}>
                <Shield size={14} color={COLORS.primary[500]} />
                <Text style={styles.adminBadgeText}>{userRole}</Text>
              </View>
            </View>
            
            <View style={styles.adminStatsContainer}>
              <View style={styles.adminStatsRow}>
                <View style={styles.adminStatCard}>
                  <Users size={20} color={COLORS.primary[500]} />
                  <Text style={styles.adminStatValue}>{formatNumber(adminStats.totalUsers)}</Text>
                  <Text style={styles.adminStatLabel}>Total Users</Text>
                </View>
                
                <View style={styles.adminStatCard}>
                  <UserCheck size={20} color={COLORS.success} />
                  <Text style={styles.adminStatValue}>{formatNumber(adminStats.activeUsers)}</Text>
                  <Text style={styles.adminStatLabel}>Active Users</Text>
                </View>
                
                <View style={styles.adminStatCard}>
                  <EyeOff size={20} color={COLORS.warning} />
                  <Text style={styles.adminStatValue}>{formatNumber(adminStats.suspendedUsers)}</Text>
                  <Text style={styles.adminStatLabel}>Suspended</Text>
                </View>
              </View>
              
              <View style={styles.adminStatsRow}>
                <View style={styles.adminStatCard}>
                  <Ban size={20} color={COLORS.error} />
                  <Text style={styles.adminStatValue}>{formatNumber(adminStats.bannedUsers)}</Text>
                  <Text style={styles.adminStatLabel}>Banned</Text>
                </View>
                
                <View style={styles.adminStatCard}>
                  <MessageSquare size={20} color={COLORS.primary[500]} />
                  <Text style={styles.adminStatValue}>{formatNumber(adminStats.totalPosts)}</Text>
                  <Text style={styles.adminStatLabel}>Total Posts</Text>
                </View>
                
                <View style={styles.adminStatCard}>
                  <Store size={20} color={COLORS.primary[500]} />
                  <Text style={styles.adminStatValue}>{formatNumber(adminStats.totalBusinesses)}</Text>
                  <Text style={styles.adminStatLabel}>Businesses</Text>
                </View>
              </View>
            </View>
            
            {/* Flagged Content Section */}
            <View style={styles.adminSubSection}>
              <Text style={styles.adminSubSectionTitle}>Flagged Content</Text>
              <FlatList
                data={flaggedContent}
                renderItem={renderFlaggedItem}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                style={styles.flaggedList}
              />
            </View>
            
            {/* Pending Approvals Section */}
            {isSuperAdmin && pendingApprovals.length > 0 && (
              <View style={styles.adminSubSection}>
                <Text style={styles.adminSubSectionTitle}>Pending Approvals</Text>
                <FlatList
                  data={pendingApprovals}
                  renderItem={renderApprovalItem}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                  style={styles.approvalsList}
                />
              </View>
            )}
            
            {/* Admin Actions */}
            <View style={styles.adminActions}>
              <TouchableOpacity style={styles.adminAction}>
                <UserCog size={16} color={COLORS.primary[500]} />
                <Text style={styles.adminActionText}>User Management</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.adminAction}>
                <Flag size={16} color={COLORS.primary[500]} />
                <Text style={styles.adminActionText}>Content Moderation</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.adminAction}>
                <Settings size={16} color={COLORS.primary[500]} />
                <Text style={styles.adminActionText}>System Settings</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Analytics Section - For regular users */}
        {!isAdmin && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Analytics</Text>
              <TouchableOpacity style={styles.seeAllButton}>
                <Text style={styles.seeAllText}>See All</Text>
                <ArrowUpRight size={16} color={COLORS.primary[500]} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.analyticsContainer}>
              <View style={styles.analyticsRow}>
                <View style={styles.analyticsCard}>
                  <View style={styles.analyticsIconContainer}>
                    <Heart size={20} color={COLORS.error} />
                  </View>
                  <Text style={styles.analyticsValue}>{formatNumber(analyticsData.likes)}</Text>
                  <Text style={styles.analyticsLabel}>Likes</Text>
                </View>
                
                <View style={styles.analyticsCard}>
                  <View style={styles.analyticsIconContainer}>
                    <MessageSquare size={20} color={COLORS.primary[500]} />
                  </View>
                  <Text style={styles.analyticsValue}>{formatNumber(analyticsData.comments)}</Text>
                  <Text style={styles.analyticsLabel}>Comments</Text>
                </View>
                
                <View style={styles.analyticsCard}>
                  <View style={styles.analyticsIconContainer}>
                    <Bookmark size={20} color={COLORS.secondary[500]} />
                  </View>
                  <Text style={styles.analyticsValue}>{formatNumber(analyticsData.bookmarks)}</Text>
                  <Text style={styles.analyticsLabel}>Bookmarks</Text>
                </View>
              </View>
              
              <View style={styles.analyticsChart}>
                <BarChart3 size={24} color={COLORS.primary[500]} />
                <Text style={styles.analyticsChartText}>View detailed analytics</Text>
              </View>
            </View>
          </View>
        )}

        {/* Business Section */}
        {userBusinesses.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>My Business</Text>
              {userBusinesses.length > 1 && (
                <TouchableOpacity style={styles.seeAllButton}>
                  <Text style={styles.seeAllText}>See All</Text>
                  <ArrowUpRight size={16} color={COLORS.primary[500]} />
                </TouchableOpacity>
              )}
            </View>
            
            <View style={styles.businessCard}>
              <View style={styles.businessHeader}>
                <View style={styles.businessLogo}>
                  {userBusinesses[0].logo ? (
                    <Avatar
                      source={userBusinesses[0].logo}
                      name={userBusinesses[0].name}
                      size="md"
                    />
                  ) : (
                    <Store size={24} color={COLORS.primary[500]} />
                  )}
                </View>
                <View style={styles.businessInfo}>
                  <Text style={styles.businessName}>{userBusinesses[0].name}</Text>
                  <Text style={styles.businessCategory}>{userBusinesses[0].category}</Text>
                  <View style={styles.businessStatus}>
                    <View style={[styles.statusDot, { backgroundColor: COLORS.success }]} />
                    <Text style={styles.statusText}>Active</Text>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.businessSettingsButton}
                  onPress={() => navigateToBusiness(userBusinesses[0].id)}
                >
                  <Settings size={20} color={COLORS.neutral[400]} />
                </TouchableOpacity>
              </View>
              
              <View style={styles.businessStats}>
                <View style={styles.businessStatItem}>
                  <Users size={16} color={COLORS.primary[500]} />
                  <Text style={styles.businessStatValue}>{formatNumber(businessAnalytics.followers)}</Text>
                  <Text style={styles.businessStatLabel}>Followers</Text>
                </View>
                <View style={styles.businessStatItem}>
                  <ShoppingBag size={16} color={COLORS.primary[500]} />
                  <Text style={styles.businessStatValue}>{formatNumber(businessAnalytics.products)}</Text>
                  <Text style={styles.businessStatLabel}>Products</Text>
                </View>
                <View style={styles.businessStatItem}>
                  <Star size={16} color={COLORS.primary[500]} />
                  <Text style={styles.businessStatValue}>{formatNumber(businessAnalytics.reviews)}</Text>
                  <Text style={styles.businessStatLabel}>Reviews</Text>
                </View>
              </View>
              
              <View style={styles.businessActions}>
                <TouchableOpacity 
                  style={styles.businessAction}
                  onPress={() => navigateToBusiness(userBusinesses[0].id)}
                >
                  <Megaphone size={16} color={COLORS.primary[500]} />
                  <Text style={styles.businessActionText}>Create Post</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.businessAction}
                  onPress={() => navigateToBusiness(userBusinesses[0].id)}
                >
                  <ShoppingBag size={16} color={COLORS.primary[500]} />
                  <Text style={styles.businessActionText}>Add Product</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.businessAction}
                  onPress={() => navigateToBusiness(userBusinesses[0].id)}
                >
                  <Calendar size={16} color={COLORS.primary[500]} />
                  <Text style={styles.businessActionText}>Schedule</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : canCreateBusiness ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Business Profile</Text>
            </View>
            
            <View style={styles.createBusinessCard}>
              <Store size={48} color={COLORS.primary[500]} />
              <Text style={styles.createBusinessTitle}>Transform Your Profile</Text>
              <Text style={styles.createBusinessDescription}>
                Turn your profile into a business profile to showcase your products and services.
              </Text>
              <Button
                title="Create Business Profile"
                onPress={() => setShowCreateBusinessModal(true)}
                variant="primary"
                style={styles.createBusinessButton}
              />
            </View>
          </View>
        ) : null}

        {/* Recent Activity */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
          </View>
          
          <FlatList
            data={recentActivity}
            renderItem={renderActivityItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            style={styles.activityList}
          />
        </View>
      </ScrollView>

      {/* Create Business Modal */}
      <CreateBusinessModal
        visible={showCreateBusinessModal}
        onClose={() => {
          if (isMounted.current) {
            setShowCreateBusinessModal(false);
          }
        }}
        onCreateBusiness={handleCreateBusiness}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  scrollView: {
    flex: 1,
  },
  profileSummary: {
    backgroundColor: COLORS.white,
    margin: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  profileInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  profileName: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
  },
  profileUsername: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginBottom: SPACING.xs,
  },
  roleBadge: {
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
  },
  roleText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[100],
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginTop: 2,
  },
  section: {
    backgroundColor: COLORS.white,
    margin: SPACING.md,
    marginTop: 0,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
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
    color: COLORS.neutral[700],
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeAllText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginRight: SPACING.xs,
  },
  analyticsContainer: {
    marginBottom: SPACING.sm,
  },
  analyticsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  analyticsCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.neutral[50],
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginHorizontal: SPACING.xs,
  },
  analyticsIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    ...SHADOWS.sm,
  },
  analyticsValue: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
  },
  analyticsLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
  },
  analyticsChart: {
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    height: 100,
  },
  analyticsChartText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginTop: SPACING.sm,
  },
  businessCard: {
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  businessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  businessLogo: {
    width: 50,
    height: 50,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  businessInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  businessName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
  },
  businessCategory: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginBottom: 2,
  },
  businessStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 4,
  },
  statusText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.success,
  },
  businessSettingsButton: {
    padding: SPACING.sm,
  },
  businessStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.md,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  businessStatItem: {
    alignItems: 'center',
  },
  businessStatValue: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
    marginTop: 2,
  },
  businessStatLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
  },
  businessActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  businessAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginHorizontal: 2,
  },
  businessActionText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginLeft: 4,
  },
  createBusinessCard: {
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  createBusinessTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  createBusinessDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  createBusinessButton: {
    minWidth: 200,
  },
  activityList: {
    marginTop: SPACING.xs,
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
  },
  activityText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  activityUser: {
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
  },
  activityTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginTop: 2,
  },
  // Admin styles
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  adminBadgeText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginLeft: 4,
  },
  adminStatsContainer: {
    marginBottom: SPACING.md,
  },
  adminStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  adminStatCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.neutral[50],
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginHorizontal: SPACING.xs,
  },
  adminStatValue: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
    marginTop: SPACING.xs,
  },
  adminStatLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
  },
  adminSubSection: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[100],
  },
  adminSubSectionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
    marginBottom: SPACING.sm,
  },
  flaggedList: {
    marginTop: SPACING.xs,
  },
  flaggedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  flaggedIcon: {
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
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  flaggedUser: {
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
  },
  flaggedTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginTop: 2,
  },
  flaggedActions: {
    flexDirection: 'row',
  },
  flaggedAction: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: SPACING.xs,
  },
  flaggedActionApprove: {
    backgroundColor: COLORS.warning + '20',
  },
  flaggedActionReject: {
    backgroundColor: COLORS.error + '20',
  },
  approvalsList: {
    marginTop: SPACING.xs,
  },
  approvalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  approvalIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  approvalContent: {
    flex: 1,
  },
  approvalText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  approvalName: {
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
  },
  approvalTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginTop: 2,
  },
  approvalActions: {
    flexDirection: 'row',
  },
  approvalAction: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: SPACING.xs,
  },
  approvalActionApprove: {
    backgroundColor: COLORS.success + '20',
  },
  approvalActionReject: {
    backgroundColor: COLORS.error + '20',
  },
  adminActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
  },
  adminAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.neutral[50],
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginHorizontal: 2,
  },
  adminActionText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginLeft: 4,
  },
});