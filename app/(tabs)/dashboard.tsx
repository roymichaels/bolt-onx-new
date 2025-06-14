import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { 
  Users, 
  MessageCircle, 
  Building, 
  Shield, 
  Flag, 
  User as UserIcon, 
  Settings, 
  ChevronRight, 
  BarChart3, 
  Layers, 
  Megaphone,
  Briefcase,
  UserCog,
  ShieldCheck,
  AlertTriangle,
  Ban
} from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo } from '@/utils/helpers';

// Dashboard Components
import AdminDashboard from '@/components/organisms/Dashboard/AdminDashboard';
import VendorDashboard from '@/components/organisms/Dashboard/VendorDashboard';
import ClientDashboard from '@/components/organisms/Dashboard/ClientDashboard';
import UserManagement from '@/components/organisms/Dashboard/UserManagement';
import ContentModeration from '@/components/organisms/Dashboard/ContentModeration';
import SystemSettings from '@/components/organisms/Dashboard/SystemSettings';
import AnalyticsPanel from '@/components/organisms/Dashboard/AnalyticsPanel';

export default function DashboardScreen() {
  const isMounted = useRef(true);
  const { currentUser } = useGlobalState();
  const [userRole, setUserRole] = useState<string>('user');
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalPosts: 0,
    totalMessages: 0,
    totalBusinesses: 0,
    flaggedContent: 0,
  });
  const [flaggedItems, setFlaggedItems] = useState<any[]>([]);
  const [recentUsers, setRecentUsers] = useState<any[]>([]);

  useEffect(() => {
    checkAuthAndLoadData();

    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadUserRole();
    }
  }, [currentUser]);

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }

    loadDashboardData();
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

  const loadDashboardData = async () => {
    if (isMounted.current) {
      setLoading(true);
    }

    try {
      // Load stats
      const usersCount = await countUsers();
      const activeUsersCount = await countActiveUsers();
      const postsCount = await countPosts();
      const messagesCount = await countMessages();
      const businessesCount = await countBusinesses();
      const flaggedCount = await countFlaggedContent();

      if (isMounted.current) {
        setStats({
          totalUsers: usersCount,
          activeUsers: activeUsersCount,
          totalPosts: postsCount,
          totalMessages: messagesCount,
          totalBusinesses: businessesCount,
          flaggedContent: flaggedCount,
        });
      }

      // Load flagged content
      const flagged = await loadFlaggedContent();
      if (isMounted.current) {
        setFlaggedItems(flagged);
      }

      // Load recent users
      const recent = await loadRecentUsers();
      if (isMounted.current) {
        setRecentUsers(recent);
      }
    } catch (error) {
      console.error('Dashboard: Error loading dashboard data:', error);
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  // Data loading functions
  const countUsers = async (): Promise<number> => {
    return new Promise((resolve) => {
      let count = 0;
      gun.get('onx_users').map().once(() => {
        count++;
      });

      setTimeout(() => resolve(count), 500);
    });
  };

  const countActiveUsers = async (): Promise<number> => {
    return new Promise((resolve) => {
      let count = 0;
      gun.get('onx_users').map().once((userData) => {
        if (userData && userData.isOnline) {
          count++;
        }
      });

      setTimeout(() => resolve(count), 500);
    });
  };

  const countPosts = async (): Promise<number> => {
    return new Promise((resolve) => {
      let count = 0;
      gun.get('onx_posts').map().once(() => {
        count++;
      });

      setTimeout(() => resolve(count), 500);
    });
  };

  const countMessages = async (): Promise<number> => {
    return new Promise((resolve) => {
      let count = 0;
      gun.get('onx_chats').map().once((chatData, chatId) => {
        gun.get('onx_chats').get(chatId).map().once(() => {
          count++;
        });
      });

      setTimeout(() => resolve(count), 500);
    });
  };

  const countBusinesses = async (): Promise<number> => {
    return new Promise((resolve) => {
      let count = 0;
      gun.get('onx_businesses').map().once(() => {
        count++;
      });

      setTimeout(() => resolve(count), 500);
    });
  };

  const countFlaggedContent = async (): Promise<number> => {
    return new Promise((resolve) => {
      let count = 0;
      gun.get('onx_flagged_content').map().once(() => {
        count++;
      });

      setTimeout(() => resolve(count), 500);
    });
  };

  const loadFlaggedContent = async (): Promise<any[]> => {
    return new Promise((resolve) => {
      const items: any[] = [];
      gun.get('onx_flagged_content').map().once((flaggedData, flaggedId) => {
        if (flaggedData) {
          items.push({
            id: flaggedId,
            ...flaggedData,
            timestamp: flaggedData.timestamp || new Date().toISOString(),
          });
        }
      });

      setTimeout(() => {
        resolve(items.sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        ).slice(0, 5));
      }, 500);
    });
  };

  const loadRecentUsers = async (): Promise<any[]> => {
    return new Promise((resolve) => {
      const users: any[] = [];
      gun.get('onx_users').map().once((userData, username) => {
        if (userData) {
          users.push({
            username,
            fullName: userData.fullName || username,
            avatar: userData.avatar,
            createdAt: userData.createdAt || new Date().toISOString(),
            isOnline: userData.isOnline || false,
          });
        }
      });

      setTimeout(() => {
        resolve(users.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ).slice(0, 5));
      }, 500);
    });
  };

  const handleDeletePost = async (postId: string) => {
    try {
      // Get post data first
      gun.get('onx_posts').get(postId).once((postData) => {
        if (!postData) {
          Alert.alert('Error', 'Post not found');
          return;
        }

        // Delete the post
        gun.get('onx_posts').get(postId).put(null);

        // Delete associated data
        gun.get('onx_post_likes').get(postId).put(null);
        gun.get('onx_comments').get(postId).put(null);

        // Remove from flagged content if it exists
        gun.get('onx_flagged_content').map().once((flaggedData, flaggedId) => {
          if (flaggedData && flaggedData.contentId === postId) {
            gun.get('onx_flagged_content').get(flaggedId).put(null);
          }
        });

        Alert.alert('Success', 'Post deleted successfully');
        
        // Refresh data
        loadDashboardData();
      });
    } catch (error) {
      console.error('Error deleting post:', error);
      Alert.alert('Error', 'Failed to delete post');
    }
  };

  const handleBanUser = (username: string) => {
    Alert.alert(
      'Ban User',
      `Are you sure you want to ban ${username}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Ban',
          style: 'destructive',
          onPress: () => {
            gun.get('onx_user_status').get(username).put({
              status: 'banned',
              reason: 'Violation of community guidelines',
              actionBy: currentUser?.username,
              actionAt: new Date().toISOString(),
            });
            Alert.alert('Success', `User ${username} has been banned`);
          },
        },
      ]
    );
  };

  const renderFlaggedItem = ({ item }: { item: any }) => (
    <View style={styles.flaggedItem}>
      <View style={styles.flaggedHeader}>
        <View style={styles.flaggedType}>
          {item.type === 'post' && <MessageCircle size={16} color={COLORS.error} />}
          {item.type === 'comment' && <MessageCircle size={16} color={COLORS.error} />}
          {item.type === 'user' && <UserIcon size={16} color={COLORS.error} />}
        </View>
        <View style={styles.flaggedContent}>
          <Text style={styles.flaggedText}>
            {item.type === 'user' 
              ? `User @${item.contentId} was reported`
              : item.type === 'post'
                ? 'Post was reported'
                : 'Comment was reported'
            }
          </Text>
          <Text style={styles.flaggedReason}>{item.reason}</Text>
          <Text style={styles.flaggedTime}>{formatTimeAgo(item.timestamp)}</Text>
        </View>
      </View>
      <View style={styles.flaggedActions}>
        <TouchableOpacity 
          style={styles.flaggedAction}
          onPress={() => {
            if (item.type === 'post') {
              handleDeletePost(item.contentId);
            } else if (item.type === 'user') {
              handleBanUser(item.contentId);
            }
          }}
        >
          <Text style={styles.flaggedActionText}>
            {item.type === 'user' ? 'Ban User' : 'Delete'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.flaggedAction}>
          <Text style={styles.flaggedActionText}>Ignore</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderRecentUser = ({ item }: { item: any }) => (
    <View style={styles.recentUser}>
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
        <Text style={styles.recentUserTime}>Joined {formatTimeAgo(item.createdAt)}</Text>
      </View>
      <TouchableOpacity style={styles.recentUserAction}>
        <ChevronRight size={16} color={COLORS.neutral[300]} />
      </TouchableOpacity>
    </View>
  );

  // Determine which dashboard view to show based on user role
  const renderDashboardContent = () => {
    if (activeView === 'users') {
      return <UserManagement onRefresh={loadDashboardData} />;
    } else if (activeView === 'content') {
      return <ContentModeration onRefresh={loadDashboardData} />;
    } else if (activeView === 'settings') {
      return <SystemSettings />;
    } else if (activeView === 'analytics') {
      return <AnalyticsPanel stats={stats} />;
    } else {
      // Default dashboard view based on role
      if (userRole === 'superadmin' || userRole === 'internal_admin') {
        return <AdminDashboard stats={stats} flaggedItems={flaggedItems} recentUsers={recentUsers} />;
      } else if (userRole === 'vendor_role' || userRole.includes('vendor')) {
        return <VendorDashboard />;
      } else {
        return <ClientDashboard />;
      }
    }
  };

  // Determine which menu items to show based on user role
  const getMenuItems = () => {
    const baseItems = [
      { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    ];

    // Admin-specific menu items
    if (userRole === 'superadmin' || userRole === 'internal_admin') {
      return [
        ...baseItems,
        { id: 'users', label: 'User Management', icon: UserCog },
        { id: 'content', label: 'Content Moderation', icon: ShieldCheck },
        { id: 'analytics', label: 'Analytics', icon: BarChart3 },
        { id: 'settings', label: 'System Settings', icon: Settings },
      ];
    }

    // Vendor-specific menu items
    if (userRole === 'vendor_role' || userRole.includes('vendor')) {
      return [
        ...baseItems,
        { id: 'products', label: 'Products', icon: Layers },
        { id: 'orders', label: 'Orders', icon: Briefcase },
        { id: 'analytics', label: 'Analytics', icon: BarChart3 },
        { id: 'settings', label: 'Settings', icon: Settings },
      ];
    }

    // Client/user menu items
    return [
      ...baseItems,
      { id: 'orders', label: 'My Orders', icon: Briefcase },
      { id: 'settings', label: 'Settings', icon: Settings },
    ];
  };

  if (!currentUser) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <GlobalHeader
        title="Dashboard"
        subtitle={`Welcome, ${currentUser.fullName}`}
        showSearch={false}
      />

      <View style={styles.content}>
        {/* Sidebar Menu */}
        <View style={styles.sidebar}>
          {getMenuItems().map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.menuItem,
                activeView === item.id && styles.activeMenuItem
              ]}
              onPress={() => setActiveView(item.id)}
            >
              <item.icon
                size={20}
                color={activeView === item.id ? COLORS.primary[500] : COLORS.neutral[300]}
              />
              <Text
                style={[
                  styles.menuItemText,
                  activeView === item.id && styles.activeMenuItemText
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Main Content */}
        <View style={styles.mainContent}>
          {renderDashboardContent()}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  content: {
    flex: 1,
    flexDirection: Platform.OS === 'web' ? 'row' : 'column',
  },
  sidebar: {
    width: Platform.OS === 'web' ? 250 : '100%',
    backgroundColor: COLORS.neutral[100],
    padding: SPACING.md,
    ...(Platform.OS !== 'web' && {
      maxHeight: 60,
      flexDirection: 'row',
      justifyContent: 'space-around',
      alignItems: 'center',
      paddingHorizontal: SPACING.sm,
      paddingVertical: SPACING.xs,
    }),
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: Platform.OS === 'web' ? SPACING.sm : 0,
    ...(Platform.OS !== 'web' && {
      marginBottom: 0,
      paddingVertical: SPACING.xs,
      paddingHorizontal: SPACING.sm,
    }),
  },
  activeMenuItem: {
    backgroundColor: COLORS.primary[50],
  },
  menuItemText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[300],
    marginLeft: SPACING.sm,
    ...(Platform.OS !== 'web' && {
      fontSize: FONT_SIZES.xs,
      marginLeft: SPACING.xs,
    }),
  },
  activeMenuItemText: {
    color: COLORS.primary[500],
  },
  mainContent: {
    flex: 1,
    padding: SPACING.md,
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
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: SPACING.lg,
  },
  statCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginRight: SPACING.md,
    marginBottom: SPACING.md,
    width: Platform.OS === 'web' ? 'calc(33.33% - 16px)' : '100%',
    ...SHADOWS.sm,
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
  section: {
    backgroundColor: COLORS.white,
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
});