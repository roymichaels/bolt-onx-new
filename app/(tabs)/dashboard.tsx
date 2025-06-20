import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';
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
  ChartBar as BarChart3,
  Layers,
  Megaphone,
  Briefcase,
  ShieldCheck,
  TriangleAlert as AlertTriangle,
  Ban,
} from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  BORDER_RADIUS,
  SHADOWS,
} from '@/utils/constants';
import { formatTimeAgo, isAdminOrAbove } from '@/utils/helpers';
import { UserRole } from '@/types';
import i18n from '@/i18n';

// Dashboard Components
import AdminDashboard from '@/components/organisms/Dashboard/AdminDashboard';
import AdminPanel from '@/components/organisms/Dashboard/AdminPanel';
import VendorDashboard from '@/components/organisms/Dashboard/VendorDashboard';
import ClientDashboard from '@/components/organisms/Dashboard/ClientDashboard';
import VendorOrders from '@/components/organisms/Dashboard/VendorOrders';
import ClientOrders from '@/components/organisms/Dashboard/ClientOrders';
import BusinessPrompt from '@/components/organisms/Dashboard/BusinessPrompt';
import ContentModeration from '@/components/organisms/Dashboard/ContentModeration';
import SystemSettings from '@/components/organisms/Dashboard/SystemSettings';
import AnalyticsPanel from '@/components/organisms/Dashboard/AnalyticsPanel';
import RoleSettings from '@/components/organisms/Dashboard/RoleSettings';

export default function DashboardScreen() {
  const isMounted = useRef(true);
  const { currentUser } = useGlobalState();
  const [userRole, setUserRole] = useState<UserRole>(UserRole.Client);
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
      gun
        .get('onx_users')
        .map()
        .once(() => {
          count++;
        });

      setTimeout(() => resolve(count), 500);
    });
  };

  const countActiveUsers = async (): Promise<number> => {
    return new Promise((resolve) => {
      let count = 0;
      gun
        .get('onx_users')
        .map()
        .once((userData) => {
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
      gun
        .get('onx_posts')
        .map()
        .once(() => {
          count++;
        });

      setTimeout(() => resolve(count), 500);
    });
  };

  const countMessages = async (): Promise<number> => {
    return new Promise((resolve) => {
      let count = 0;
      gun
        .get('onx_chats')
        .map()
        .once((chatData, chatId) => {
          gun
            .get('onx_chats')
            .get(chatId)
            .map()
            .once(() => {
              count++;
            });
        });

      setTimeout(() => resolve(count), 500);
    });
  };

  const countBusinesses = async (): Promise<number> => {
    return new Promise((resolve) => {
      let count = 0;
      gun
        .get('onx_businesses')
        .map()
        .once(() => {
          count++;
        });

      setTimeout(() => resolve(count), 500);
    });
  };

  const countFlaggedContent = async (): Promise<number> => {
    return new Promise((resolve) => {
      let count = 0;
      gun
        .get('onx_flagged_content')
        .map()
        .once(() => {
          count++;
        });

      setTimeout(() => resolve(count), 500);
    });
  };

  const loadFlaggedContent = async (): Promise<any[]> => {
    return new Promise((resolve) => {
      const items: any[] = [];
      gun
        .get('onx_flagged_content')
        .map()
        .once((flaggedData, flaggedId) => {
          if (flaggedData) {
            items.push({
              id: flaggedId,
              ...flaggedData,
              timestamp: flaggedData.timestamp || new Date().toISOString(),
            });
          }
        });

      setTimeout(() => {
        resolve(
          items
            .sort(
              (a, b) =>
                new Date(b.timestamp).getTime() -
                new Date(a.timestamp).getTime(),
            )
            .slice(0, 5),
        );
      }, 500);
    });
  };

  const loadRecentUsers = async (): Promise<any[]> => {
    return new Promise((resolve) => {
      const users: any[] = [];
      gun
        .get('onx_users')
        .map()
        .once((userData, username) => {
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
        resolve(
          users
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            )
            .slice(0, 5),
        );
      }, 500);
    });
  };

  const handleDeletePost = async (postId: string) => {
    try {
      // Get post data first
      gun
        .get('onx_posts')
        .get(postId)
        .once((postData) => {
          if (!postData) {
            Alert.alert(
              i18n.t('general.error'),
              i18n.t('dashboardScreen.postNotFound'),
            );
            return;
          }

          // Delete the post
          gun.get('onx_posts').get(postId).put(null);

          // Delete associated data
          gun.get('onx_post_likes').get(postId).put(null);
          gun.get('onx_comments').get(postId).put(null);

          // Remove from flagged content if it exists
          gun
            .get('onx_flagged_content')
            .map()
            .once((flaggedData, flaggedId) => {
              if (flaggedData && flaggedData.contentId === postId) {
                gun.get('onx_flagged_content').get(flaggedId).put(null);
              }
            });

          Alert.alert(
            i18n.t('general.success'),
            i18n.t('dashboardScreen.postDeleted'),
          );

          // Refresh data
          loadDashboardData();
        });
    } catch (error) {
      console.error('Error deleting post:', error);
      Alert.alert(
        i18n.t('general.error'),
        i18n.t('dashboardScreen.postDeleteFailed'),
      );
    }
  };

  const handleBanUser = (username: string) => {
    Alert.alert(
      i18n.t('dashboardScreen.banUser'),
      `${i18n.t('dashboardScreen.banConfirm')} ${username}?`,
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: i18n.t('dashboardScreen.ban'),
          style: 'destructive',
          onPress: () => {
            gun.get('onx_user_status').get(username).put({
              status: 'banned',
              reason: 'Violation of community guidelines',
              actionBy: currentUser?.username,
              actionAt: new Date().toISOString(),
            });
            Alert.alert(
              i18n.t('general.success'),
              i18n.t('dashboardScreen.userBanned'),
            );
          },
        },
      ],
    );
  };

  const handleBecomeVendor = async () => {
    if (!currentUser) return;

    try {
      if (!isAdminOrAbove(userRole) && !userRole.includes('vendor')) {
        await AuthService.becomeVendor();
        setUserRole(UserRole.Vendor);
      }
      Alert.alert(
        i18n.t('general.success'),
        i18n.t('homeScreen.upgradeSuccess'),
      );
    } catch (error: any) {
      Alert.alert(
        i18n.t('general.error'),
        error.message || i18n.t('homeScreen.upgradeError'),
      );
    }
  };

  // Determine which dashboard view to show based on user role
  const renderDashboardContent = () => {
    if (activeView === 'admin_panel') {
      return <AdminPanel />;
    } else if (activeView === 'content') {
      return <ContentModeration onRefresh={loadDashboardData} />;
    } else if (activeView === 'system_settings') {
      return <SystemSettings />;
    } else if (activeView === 'settings') {
      return <RoleSettings />;
    } else if (activeView === 'analytics') {
      return <AnalyticsPanel stats={stats} />;
    } else if (activeView === 'business') {
      if (
        userRole === UserRole.Vendor ||
        userRole.includes('vendor') ||
        isAdminOrAbove(userRole)
      ) {
        return <VendorDashboard />;
      }
      return <BusinessPrompt onBecomeVendor={handleBecomeVendor} />;
    } else if (activeView === 'orders') {
      if (
        userRole === UserRole.Vendor ||
        userRole.includes('vendor') ||
        isAdminOrAbove(userRole)
      ) {
        return <VendorOrders />;
      }
      return <ClientOrders />;
    } else {
      // Default dashboard view based on role
      if (userRole === UserRole.SuperAdmin || userRole === UserRole.InternalAdmin) {
        return (
          <AdminDashboard
            stats={stats}
            flaggedItems={flaggedItems}
            recentUsers={recentUsers}
          />
        );
      } else if (
        userRole === UserRole.Vendor ||
        userRole.includes('vendor') ||
        isAdminOrAbove(userRole)
      ) {
        return <VendorDashboard />;
      } else {
        return <ClientDashboard />;
      }
    }
  };

  // Determine which menu items to show based on user role
  const getMenuItems = () => {
    const baseItems = [
      {
        id: 'dashboard',
        label: i18n.t('dashboardScreen.menuDashboard'),
        icon: BarChart3,
      },
      {
        id: 'business',
        label: i18n.t('dashboardScreen.menuBusiness'),
        icon: Building,
      },
      {
        id: 'settings',
        label: i18n.t('dashboardScreen.menuSettings'),
        icon: Settings,
      },
    ];

    // Admin-specific menu items
    if (userRole === UserRole.SuperAdmin || userRole === UserRole.InternalAdmin) {
      return [
        ...baseItems,
        {
          id: 'admin_panel',
          label: i18n.t('dashboardScreen.menuAdminPanel'),
          icon: Shield,
        },
        {
          id: 'content',
          label: i18n.t('dashboardScreen.menuContent'),
          icon: ShieldCheck,
        },
        {
          id: 'analytics',
          label: i18n.t('dashboardScreen.menuAnalytics'),
          icon: BarChart3,
        },
        {
          id: 'system_settings',
          label: i18n.t('dashboardScreen.menuSystemSettings'),
          icon: Settings,
        },
      ];
    }

    // Vendor-specific menu items
    if (
      userRole === UserRole.Vendor ||
      userRole.includes('vendor') ||
      isAdminOrAbove(userRole)
    ) {
      return [
        ...baseItems,
        {
          id: 'products',
          label: i18n.t('dashboardScreen.menuProducts'),
          icon: Layers,
        },
        {
          id: 'orders',
          label: i18n.t('dashboardScreen.menuOrders'),
          icon: Briefcase,
        },
        {
          id: 'analytics',
          label: i18n.t('dashboardScreen.menuAnalytics'),
          icon: BarChart3,
        },
      ];
    }

    // Client/user menu items
    return [
      ...baseItems,
      {
        id: 'orders',
        label: i18n.t('dashboardScreen.menuMyOrders'),
        icon: Briefcase,
      },
    ];
  };

  // Render top tabs for mobile screens
  const renderTopTabs = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.topTabs}
      contentContainerStyle={styles.topTabsContent}
    >
      {getMenuItems().map((item) => (
        <TouchableOpacity
          key={item.id}
          style={[
            styles.topTabItem,
            activeView === item.id && styles.activeTopTabItem,
          ]}
          onPress={() => setActiveView(item.id)}
        >
          <item.icon
            size={18}
            color={
              activeView === item.id ? COLORS.primary[500] : COLORS.neutral[300]
            }
          />
          <Text
            style={[
              styles.topTabText,
              activeView === item.id && styles.activeTopTabText,
            ]}
          >
            {item.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  if (!currentUser) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <GlobalHeader title={i18n.t('tabs.dashboard')} showSearch={false} />
      <View>{renderTopTabs()}</View>
      {renderDashboardContent()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
    paddingTop: 0,
    marginTop: 0,
  },
  topTabs: {
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  topTabsContent: {
    height: '100%',
    justifyContent: 'center',
  },
  topTabItem: {
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  activeTopTabItem: { borderBottomWidth: 2, borderColor: COLORS.primary[500] },
  topTabText: { marginLeft: 4, color: COLORS.neutral[600] },
  activeTopTabText: { color: COLORS.primary[500] },
});
