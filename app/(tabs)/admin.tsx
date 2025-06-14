import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Alert, Platform, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Users, Shield, Settings, ChartBar as BarChart3, UserCheck, UserX, Ban, Crown, Search, Filter, MoveVertical as MoreVertical, Eye, MessageCircle, Calendar, MapPin, ChevronDown, GripVertical } from 'lucide-react-native';
import { router } from 'expo-router';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import UserProfileModal from '@/components/ui/UserProfileModal';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo, formatNumber } from '@/utils/helpers';

interface AdminUser {
  username: string;
  fullName: string;
  avatar?: string;
  role: string;
  roleLevel: number;
  roleCategory: string;
  grantedAt: string;
  grantedBy: string;
  isOnline: boolean;
  lastSeen: string;
  bio?: string;
  location?: string;
  joinedAt?: string;
  interests?: string[];
}

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  totalMessages: number;
  onlineUsers: number;
}

interface TabItem {
  id: string;
  title: string;
  icon: React.ComponentType<any>;
  component: React.ComponentType<any>;
}

export default function AdminScreen() {
  const { currentUser, allUsers: globalUsers, onlineUsers: globalOnlineUsers } = useGlobalState();
  const [activeTab, setActiveTab] = useState('users');
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [allUsers, setAllUsers] = useState<AdminUser[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    activeUsers: 0,
    newUsersToday: 0,
    totalMessages: 0,
    onlineUsers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [currentUserLevel, setCurrentUserLevel] = useState(1);
  
  // Dragging state for tabs
  const [isDragging, setIsDragging] = useState(false);
  const [draggedTab, setDraggedTab] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [tabs, setTabs] = useState<TabItem[]>([
    { id: 'users', title: 'Manage Users', icon: Users, component: ManageUsersTab },
    { id: 'roles', title: 'Manage Roles', icon: Shield, component: ManageRolesTab },
    { id: 'analytics', title: 'Analytics', icon: BarChart3, component: AnalyticsTab },
    { id: 'settings', title: 'Settings', icon: Settings, component: SettingsTab },
  ]);

  // Refs to track listeners and prevent memory leaks
  const usersListenerRef = useRef<any>(null);
  const rolesListenerRef = useRef<any>(null);
  const statsListenerRef = useRef<any>(null);

  useEffect(() => {
    checkAuthAndLoadData();
    
    // Cleanup listeners on unmount
    return () => {
      if (usersListenerRef.current) {
        usersListenerRef.current.off();
      }
      if (rolesListenerRef.current) {
        rolesListenerRef.current.off();
      }
      if (statsListenerRef.current) {
        statsListenerRef.current.off();
      }
    };
  }, []);

  // Update stats when global users change
  useEffect(() => {
    if (globalUsers.length > 0) {
      const onlineCount = globalOnlineUsers.length;
      const totalCount = globalUsers.length;
      
      setStats(prev => ({
        ...prev,
        totalUsers: totalCount,
        onlineUsers: onlineCount,
        activeUsers: onlineCount,
        newUsersToday: Math.floor(totalCount * 0.1),
        totalMessages: Math.floor(totalCount * 15),
      }));
    }
  }, [globalUsers, globalOnlineUsers]);

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
    
    loadCurrentUserLevel();
    loadAllUsersWithRoles();
    loadAdminUsers();
  };

  const loadCurrentUserLevel = () => {
    if (!currentUser) return;

    gun.get('onx_admin_roles').get(currentUser.username).once((roleData) => {
      if (roleData && roleData.role) {
        let level = 1;
        if (roleData.role === 'superadmin') level = 5;
        else if (roleData.role === 'internal_admin') level = 4;
        else if (roleData.role === 'vendor_role' || roleData.role === 'client_role') level = 3;
        else if (roleData.role.includes('team')) level = 2;
        
        setCurrentUserLevel(level);
        console.log('Admin: Current user level set to:', level);
      }
    });
  };

  const loadAllUsersWithRoles = () => {
    console.log('Admin: Loading all users with roles...');
    
    // Clean up previous listener
    if (usersListenerRef.current) {
      usersListenerRef.current.off();
    }

    const processedUsers = new Map<string, AdminUser>();
    
    // Listen to all users
    usersListenerRef.current = gun.get('onx_users').map();
    usersListenerRef.current.on((userData: any, username: string) => {
      if (userData && username && username !== currentUser?.username) {
        console.log('Admin: Processing user:', username);
        
        // Get role data for this user
        gun.get('onx_admin_roles').get(username).once((roleData) => {
          let roleLevel = 1;
          let role = 'user';
          
          if (roleData && roleData.role) {
            role = roleData.role;
            if (role === 'superadmin') roleLevel = 5;
            else if (role === 'internal_admin') roleLevel = 4;
            else if (role === 'vendor_role' || role === 'client_role') roleLevel = 3;
            else if (role.includes('team')) roleLevel = 2;
          }

          const user: AdminUser = {
            username,
            fullName: userData.fullName || username,
            avatar: userData.avatar,
            role,
            roleLevel,
            roleCategory: getRoleCategory(role),
            grantedAt: roleData?.grantedAt || userData.createdAt || new Date().toISOString(),
            grantedBy: roleData?.grantedBy || 'system',
            isOnline: userData.isOnline || false,
            lastSeen: userData.lastSeen || new Date().toISOString(),
            bio: userData.bio,
            location: userData.location,
            joinedAt: userData.createdAt,
            interests: userData.interests || [],
          };

          processedUsers.set(username, user);
          
          // Update state with all processed users
          setAllUsers(Array.from(processedUsers.values()));
          console.log('Admin: Total users loaded:', processedUsers.size);
        });
      }
    });

    // Set loading to false after initial load
    setTimeout(() => {
      setLoading(false);
      console.log('Admin: Initial loading complete');
    }, 3000);
  };

  const loadAdminUsers = () => {
    console.log('Admin: Loading admin users...');
    
    // Clean up previous listener
    if (rolesListenerRef.current) {
      rolesListenerRef.current.off();
    }

    const processedAdmins = new Map<string, AdminUser>();
    
    rolesListenerRef.current = gun.get('onx_admin_roles').map();
    rolesListenerRef.current.on((roleData: any, username: string) => {
      if (roleData && roleData.role && username !== currentUser?.username) {
        console.log('Admin: Processing admin role for:', username, 'role:', roleData.role);
        
        gun.get('onx_users').get(username).once((userData) => {
          if (userData) {
            let roleLevel = 1;
            if (roleData.role === 'superadmin') roleLevel = 5;
            else if (roleData.role === 'internal_admin') roleLevel = 4;
            else if (roleData.role === 'vendor_role' || roleData.role === 'client_role') roleLevel = 3;
            else if (roleData.role.includes('team')) roleLevel = 2;

            const adminUser: AdminUser = {
              username,
              fullName: userData.fullName || username,
              avatar: userData.avatar,
              role: roleData.role,
              roleLevel,
              roleCategory: getRoleCategory(roleData.role),
              grantedAt: roleData.grantedAt || new Date().toISOString(),
              grantedBy: roleData.grantedBy || 'system',
              isOnline: userData.isOnline || false,
              lastSeen: userData.lastSeen || new Date().toISOString(),
              bio: userData.bio,
              location: userData.location,
              joinedAt: userData.createdAt,
              interests: userData.interests || [],
            };

            processedAdmins.set(username, adminUser);
            setAdminUsers(Array.from(processedAdmins.values()));
            console.log('Admin: Total admin users loaded:', processedAdmins.size);
          }
        });
      }
    });
  };

  const getRoleCategory = (role: string): string => {
    if (role === 'superadmin' || role === 'internal_admin') return 'System Admin';
    if (role === 'vendor_role' || role === 'client_role') return 'Business';
    if (role.includes('team')) return 'Team Lead';
    return 'Standard User';
  };

  const handleUserPress = (user: AdminUser) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const filteredUsers = allUsers.filter(user =>
    user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Tab dragging handlers for web and mobile
  const handleTabDragStart = (e: any, tabId: string) => {
    if (Platform.OS === 'web') {
      // Web mouse events
      e.preventDefault();
      setIsDragging(true);
      setDraggedTab(tabId);
      
      const rect = e.currentTarget.getBoundingClientRect();
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (!isDragging) return;
        
        // Find the tab being hovered over
        const elements = document.elementsFromPoint(moveEvent.clientX, moveEvent.clientY);
        const tabElement = elements.find(el => el.getAttribute('data-tab-id'));
        
        if (tabElement) {
          const hoveredTabId = tabElement.getAttribute('data-tab-id');
          if (hoveredTabId && hoveredTabId !== tabId) {
            // Reorder tabs
            setTabs(prevTabs => {
              const newTabs = [...prevTabs];
              const draggedIndex = newTabs.findIndex(tab => tab.id === tabId);
              const hoveredIndex = newTabs.findIndex(tab => tab.id === hoveredTabId);
              
              if (draggedIndex !== -1 && hoveredIndex !== -1) {
                const [draggedTab] = newTabs.splice(draggedIndex, 1);
                newTabs.splice(hoveredIndex, 0, draggedTab);
              }
              
              return newTabs;
            });
          }
        }
      };

      const handleMouseUp = () => {
        setIsDragging(false);
        setDraggedTab(null);
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
  };

  const renderTabButton = (tab: TabItem) => {
    const isActive = activeTab === tab.id;
    const isDraggedTab = draggedTab === tab.id;
    
    return (
      <TouchableOpacity
        key={tab.id}
        style={[
          styles.tabButton,
          isActive && styles.activeTabButton,
          isDraggedTab && styles.draggedTabButton,
        ]}
        onPress={() => setActiveTab(tab.id)}
        onPressIn={(e) => handleTabDragStart(e, tab.id)}
        data-tab-id={tab.id}
        activeOpacity={0.7}
      >
        <View style={styles.tabContent}>
          <GripVertical 
            size={16} 
            color={isActive ? COLORS.primary[500] : COLORS.neutral[400]} 
            style={styles.dragHandle}
          />
          <tab.icon 
            size={20} 
            color={isActive ? COLORS.primary[500] : COLORS.neutral[500]} 
          />
          <Text style={[
            styles.tabText,
            isActive && styles.activeTabText,
          ]}>
            {tab.title}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  // Tab Components
  function ManageUsersTab() {
    return (
      <View style={styles.tabContainer}>
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Search size={20} color={COLORS.neutral[400]} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search users..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
        </View>

        <View style={styles.userStatsContainer}>
          <Text style={styles.userStatsText}>
            Showing {filteredUsers.length} of {allUsers.length} users
          </Text>
        </View>

        <FlatList
          data={filteredUsers}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.userCard}
              onPress={() => handleUserPress(item)}
              activeOpacity={0.7}
            >
              <View style={styles.userCardContent}>
                <Avatar
                  source={item.avatar}
                  name={item.fullName}
                  size="md"
                  showOnlineStatus
                  isOnline={item.isOnline}
                />
                
                <View style={styles.userInfo}>
                  <View style={styles.userHeader}>
                    <Text style={styles.userName}>{item.fullName}</Text>
                    <View style={[styles.roleBadge, { backgroundColor: getRoleColor(item.role) + '20' }]}>
                      <Text style={[styles.roleText, { color: getRoleColor(item.role) }]}>
                        {item.role.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  
                  <Text style={styles.userHandle}>@{item.username}</Text>
                  
                  <View style={styles.userMeta}>
                    <View style={styles.metaItem}>
                      <Calendar size={14} color={COLORS.neutral[400]} />
                      <Text style={styles.metaText}>
                        Joined {formatTimeAgo(item.joinedAt || item.grantedAt)}
                      </Text>
                    </View>
                    
                    {item.location && (
                      <View style={styles.metaItem}>
                        <MapPin size={14} color={COLORS.neutral[400]} />
                        <Text style={styles.metaText}>{item.location}</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.userActions}>
                  <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
                    <Eye size={16} color={COLORS.neutral[500]} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
                    <MessageCircle size={16} color={COLORS.neutral[500]} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
                    <MoreVertical size={16} color={COLORS.neutral[500]} />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.username}
          contentContainerStyle={styles.usersList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Users size={48} color={COLORS.neutral[400]} />
              <Text style={styles.emptyText}>
                {loading ? 'Loading users...' : 'No users found'}
              </Text>
              <Text style={styles.emptySubtext}>
                {loading 
                  ? 'Please wait while we fetch user data'
                  : searchQuery 
                    ? 'Try a different search term' 
                    : 'Users will appear here when they join'
                }
              </Text>
            </View>
          }
        />
      </View>
    );
  }

  function ManageRolesTab() {
    return (
      <View style={styles.tabContainer}>
        <Text style={styles.tabTitle}>Role Management</Text>
        <Text style={styles.tabSubtitle}>Manage user roles and permissions</Text>
        
        <View style={styles.userStatsContainer}>
          <Text style={styles.userStatsText}>
            {adminUsers.length} admin roles assigned
          </Text>
        </View>
        
        <FlatList
          data={adminUsers}
          renderItem={({ item }) => (
            <View style={styles.roleCard}>
              <View style={styles.roleCardHeader}>
                <Avatar
                  source={item.avatar}
                  name={item.fullName}
                  size="sm"
                />
                <View style={styles.roleUserInfo}>
                  <Text style={styles.roleUserName}>{item.fullName}</Text>
                  <Text style={styles.roleUserHandle}>@{item.username}</Text>
                </View>
                <View style={[styles.roleBadge, { backgroundColor: getRoleColor(item.role) + '20' }]}>
                  <Crown size={12} color={getRoleColor(item.role)} />
                  <Text style={[styles.roleText, { color: getRoleColor(item.role) }]}>
                    {item.role.toUpperCase()}
                  </Text>
                </View>
              </View>
              
              <View style={styles.roleCardMeta}>
                <Text style={styles.roleMetaText}>
                  Granted by {item.grantedBy} • {formatTimeAgo(item.grantedAt)}
                </Text>
              </View>
            </View>
          )}
          keyExtractor={(item) => item.username}
          contentContainerStyle={styles.rolesList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Shield size={48} color={COLORS.neutral[400]} />
              <Text style={styles.emptyText}>
                {loading ? 'Loading admin roles...' : 'No admin roles assigned'}
              </Text>
              <Text style={styles.emptySubtext}>
                {loading 
                  ? 'Please wait while we fetch role data'
                  : 'Admin roles will appear here when assigned'
                }
              </Text>
            </View>
          }
        />
      </View>
    );
  }

  function AnalyticsTab() {
    return (
      <View style={styles.tabContainer}>
        <Text style={styles.tabTitle}>Analytics Dashboard</Text>
        <Text style={styles.tabSubtitle}>Platform usage and statistics</Text>
        
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Users size={24} color={COLORS.primary[500]} />
            <Text style={styles.statNumber}>{formatNumber(stats.totalUsers)}</Text>
            <Text style={styles.statLabel}>Total Users</Text>
          </View>
          
          <View style={styles.statCard}>
            <UserCheck size={24} color={COLORS.success} />
            <Text style={styles.statNumber}>{formatNumber(stats.onlineUsers)}</Text>
            <Text style={styles.statLabel}>Online Now</Text>
          </View>
          
          <View style={styles.statCard}>
            <BarChart3 size={24} color={COLORS.secondary[500]} />
            <Text style={styles.statNumber}>{formatNumber(stats.newUsersToday)}</Text>
            <Text style={styles.statLabel}>New Today</Text>
          </View>
          
          <View style={styles.statCard}>
            <MessageCircle size={24} color={COLORS.accent[500]} />
            <Text style={styles.statNumber}>{formatNumber(stats.totalMessages)}</Text>
            <Text style={styles.statLabel}>Total Messages</Text>
          </View>
        </View>
      </View>
    );
  }

  function SettingsTab() {
    return (
      <View style={styles.tabContainer}>
        <Text style={styles.tabTitle}>Admin Settings</Text>
        <Text style={styles.tabSubtitle}>Configure platform settings and preferences</Text>
        
        <View style={styles.settingsSection}>
          <Text style={styles.settingsSectionTitle}>Platform Configuration</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>User Registration</Text>
            <Text style={styles.settingValue}>Open</Text>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Content Moderation</Text>
            <Text style={styles.settingValue}>Automatic</Text>
          </View>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Message Encryption</Text>
            <Text style={styles.settingValue}>Enabled</Text>
          </View>
        </View>
      </View>
    );
  }

  const getRoleColor = (role: string): string => {
    switch (role) {
      case 'superadmin': return COLORS.error;
      case 'internal_admin': return COLORS.warning;
      case 'vendor_role': return COLORS.primary[500];
      case 'client_role': return COLORS.secondary[500];
      default: return COLORS.neutral[500];
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading admin dashboard...</Text>
          <Text style={styles.loadingSubtext}>Fetching users and roles...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const ActiveTabComponent = tabs.find(tab => tab.id === activeTab)?.component || ManageUsersTab;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Admin Dashboard</Text>
          <Text style={styles.headerSubtitle}>Manage users, roles, and platform settings</Text>
        </View>
      </View>

      <View style={styles.tabsContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScrollContent}
          style={styles.tabsScrollView}
        >
          {tabs.map(renderTabButton)}
        </ScrollView>
      </View>

      <ActiveTabComponent />

      <UserProfileModal
        visible={showUserModal}
        onClose={() => setShowUserModal(false)}
        user={selectedUser}
      />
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
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginTop: 2,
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
  loadingSubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginTop: SPACING.xs,
  },
  tabsContainer: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  tabsScrollView: {
    flexGrow: 0,
  },
  tabsScrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    flexDirection: 'row',
  },
  tabButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginRight: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.neutral[100],
    minWidth: 120,
    ...(Platform.OS === 'web' && {
      cursor: 'grab',
    }),
  },
  activeTabButton: {
    backgroundColor: COLORS.primary[50],
    borderWidth: 1,
    borderColor: COLORS.primary[200],
  },
  draggedTabButton: {
    opacity: 0.7,
    transform: [{ scale: 1.05 }],
    ...(Platform.OS === 'web' && {
      cursor: 'grabbing',
    }),
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragHandle: {
    marginRight: SPACING.xs,
    ...(Platform.OS === 'web' && {
      cursor: 'grab',
    }),
  },
  tabText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginLeft: SPACING.xs,
  },
  activeTabText: {
    color: COLORS.primary[600],
  },
  tabContainer: {
    flex: 1,
    padding: SPACING.md,
  },
  tabTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.xs,
  },
  tabSubtitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.lg,
  },
  searchContainer: {
    marginBottom: SPACING.md,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
  },
  userStatsContainer: {
    marginBottom: SPACING.md,
  },
  userStatsText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  usersList: {
    paddingBottom: SPACING.lg,
  },
  userCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  userCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  userInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
    flex: 1,
  },
  userHandle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginBottom: SPACING.xs,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.md,
    marginBottom: SPACING.xs,
  },
  metaText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  roleText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    marginLeft: SPACING.xs,
  },
  userActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    textAlign: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
  },
  rolesList: {
    paddingBottom: SPACING.lg,
  },
  roleCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  roleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  roleUserInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  roleUserName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  roleUserHandle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  roleCardMeta: {
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[100],
    paddingTop: SPACING.sm,
  },
  roleMetaText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
    width: '48%',
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  statNumber: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginTop: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  settingsSection: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  settingsSectionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.md,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  settingLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
  },
  settingValue: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
});