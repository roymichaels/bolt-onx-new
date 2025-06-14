import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Alert,
  Modal,
  FlatList,
  Platform,
  Animated,
  PanResponder
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Users, Shield, Settings, ChartBar as BarChart3, Building2, Eye, Plus, Search, Crown, Ban, UserCheck, UserX, MessageCircle, MoveVertical as MoreVertical, ChevronDown, X } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import UserProfileModal from '@/components/ui/UserProfileModal';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo, formatNumber, generateId } from '@/utils/helpers';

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
  status: 'active' | 'suspended' | 'banned';
  bio?: string;
  location?: string;
  joinedAt?: string;
  interests?: string[];
}

interface CustomRole {
  id: string;
  displayName: string;
  description: string;
  level: number;
  category: 'internal' | 'vendor' | 'client';
  permissions: string[];
  color: string;
  icon: string;
  createdBy: string;
  createdAt: string;
  isSystemRole: boolean;
}

type TabType = 'overview' | 'users' | 'roles' | 'organization' | 'analytics' | 'settings';

export default function AdminScreen() {
  const { currentUser, allUsers } = useGlobalState();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [loading, setLoading] = useState(true);
  const [currentUserRole, setCurrentUserRole] = useState<string>('user');
  const [currentUserLevel, setCurrentUserLevel] = useState(1);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [customRoles, setCustomRoles] = useState<CustomRole[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showCreateRole, setShowCreateRole] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState<string | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0 });
  
  // Animation for dropdown
  const dropdownAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  useEffect(() => {
    // Convert global users to admin users format
    if (allUsers.length > 0) {
      console.log('Admin: Converting global users to admin format:', allUsers.length);
      convertGlobalUsersToAdminUsers();
    }
  }, [allUsers]);

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      return;
    }
    
    if (currentUser) {
      loadUserRole();
      loadUsersFromGun();
      loadCustomRoles();
    }
  };

  const loadUserRole = () => {
    if (!currentUser) return;

    console.log('Admin: Loading user role for:', currentUser.username);
    
    gun.get('onx_admin_roles').get(currentUser.username).on((roleData) => {
      console.log('Admin: Role data received:', roleData);
      
      if (roleData && roleData.role) {
        setCurrentUserRole(roleData.role);
        
        // Set user level based on role
        let level = 1;
        if (roleData.role === 'superadmin') level = 5;
        else if (roleData.role === 'internal_admin') level = 4;
        else if (roleData.role === 'vendor_role' || roleData.role === 'client_role') level = 3;
        else if (roleData.role.includes('team')) level = 2;
        
        setCurrentUserLevel(level);
        console.log('Admin: User role set to:', roleData.role, 'Level:', level);
      }
      setLoading(false);
    });
  };

  const convertGlobalUsersToAdminUsers = () => {
    console.log('Admin: Converting global users to admin format');
    
    const adminUsers: AdminUser[] = allUsers
      .filter(user => user.username !== currentUser?.username) // Exclude current user
      .map(user => ({
        username: user.username,
        fullName: user.fullName,
        avatar: user.avatar,
        role: user.role || 'user',
        roleLevel: getRoleLevel(user.role || 'user'),
        roleCategory: getRoleCategory(user.role || 'user'),
        grantedAt: user.joinedAt,
        grantedBy: 'system',
        isOnline: user.isOnline,
        lastSeen: user.lastSeen,
        status: 'active' as const,
        bio: user.bio,
        location: user.location,
        joinedAt: user.joinedAt,
        interests: user.interests,
      }));

    console.log('Admin: Converted users:', adminUsers.length);
    setUsers(adminUsers);
  };

  const loadUsersFromGun = () => {
    if (!currentUser) return;

    console.log('Admin: Loading users from Gun.js');
    const loadedUsers: AdminUser[] = [];
    
    // Listen for all users
    gun.get('onx_users').map().on((userData, username) => {
      if (userData && username && username !== currentUser.username) {
        console.log('Admin: Found user:', username, userData);
        
        // Get user's role
        gun.get('onx_admin_roles').get(username).once((roleData) => {
          const role = roleData?.role || 'user';
          
          // Get user status
          gun.get('onx_user_status').get(username).once((statusData) => {
            const user: AdminUser = {
              username,
              fullName: userData.fullName || username,
              avatar: userData.avatar,
              role: role,
              roleLevel: getRoleLevel(role),
              roleCategory: getRoleCategory(role),
              grantedAt: roleData?.grantedAt || userData.createdAt || new Date().toISOString(),
              grantedBy: roleData?.grantedBy || 'system',
              isOnline: userData.isOnline || false,
              lastSeen: userData.lastSeen || new Date().toISOString(),
              status: statusData?.status || 'active',
              bio: userData.bio,
              location: userData.location,
              joinedAt: userData.createdAt,
              interests: userData.interests,
            };

            // Update or add user
            const existingIndex = loadedUsers.findIndex(u => u.username === username);
            if (existingIndex >= 0) {
              loadedUsers[existingIndex] = user;
            } else {
              loadedUsers.push(user);
            }
            
            console.log('Admin: Updated users list, total:', loadedUsers.length);
            setUsers([...loadedUsers]);
          });
        });
      }
    });
  };

  const loadCustomRoles = () => {
    console.log('Admin: Loading custom roles');
    
    gun.get('onx_custom_roles').map().on((roleData, roleId) => {
      if (roleData && roleData.displayName) {
        console.log('Admin: Found custom role:', roleId, roleData);
        
        const role: CustomRole = {
          id: roleId,
          displayName: roleData.displayName,
          description: roleData.description || '',
          level: roleData.level || 1,
          category: roleData.category || 'internal',
          permissions: Array.isArray(roleData.permissions) ? roleData.permissions : [],
          color: roleData.color || COLORS.primary[500],
          icon: roleData.icon || 'shield',
          createdBy: roleData.createdBy || 'system',
          createdAt: roleData.createdAt || new Date().toISOString(),
          isSystemRole: roleData.isSystemRole || false,
        };

        setCustomRoles(prev => {
          const filtered = prev.filter(r => r.id !== roleId);
          return [...filtered, role];
        });
      }
    });
  };

  const getRoleLevel = (role: string): number => {
    if (role === 'superadmin') return 5;
    if (role === 'internal_admin') return 4;
    if (role === 'vendor_role' || role === 'client_role') return 3;
    if (role.includes('team')) return 2;
    return 1;
  };

  const getRoleCategory = (role: string): string => {
    if (role.includes('internal') || role === 'superadmin') return 'internal';
    if (role.includes('vendor')) return 'vendor';
    if (role.includes('client')) return 'client';
    return 'user';
  };

  const handleUserLongPress = (user: AdminUser, event: any) => {
    if (Platform.OS === 'web') {
      // For web, use right-click or long press simulation
      const { pageX, pageY } = event.nativeEvent;
      setDropdownPosition({ x: pageX, y: pageY });
    } else {
      // For mobile, use touch coordinates
      const { locationX, locationY } = event.nativeEvent;
      setDropdownPosition({ x: locationX, y: locationY });
    }
    
    setShowUserDropdown(user.username);
    
    // Animate dropdown appearance
    Animated.spring(dropdownAnimation, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const hideUserDropdown = () => {
    Animated.spring(dropdownAnimation, {
      toValue: 0,
      useNativeDriver: true,
    }).start(() => {
      setShowUserDropdown(null);
    });
  };

  const handleUserAction = (action: string, user: AdminUser) => {
    hideUserDropdown();
    
    switch (action) {
      case 'view_profile':
        setSelectedUser(user);
        setShowUserModal(true);
        break;
      case 'change_role':
        handleChangeUserRole(user);
        break;
      case 'suspend':
        handleSuspendUser(user);
        break;
      case 'ban':
        handleBanUser(user);
        break;
      case 'message':
        handleMessageUser(user);
        break;
      case 'reactivate':
        handleReactivateUser(user);
        break;
    }
  };

  const handleChangeUserRole = (user: AdminUser) => {
    // Show role selection modal
    Alert.alert(
      'Change User Role',
      `Select a new role for ${user.fullName}`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Select Role', onPress: () => showRoleSelectionModal(user) },
      ]
    );
  };

  const showRoleSelectionModal = (user: AdminUser) => {
    // This would open a role selection modal
    // For now, we'll use a simple alert
    Alert.alert('Role Selection', 'Role selection modal would open here');
  };

  const handleSuspendUser = (user: AdminUser) => {
    Alert.alert(
      'Suspend User',
      `Suspend ${user.fullName}? They will be temporarily restricted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Suspend',
          style: 'destructive',
          onPress: () => {
            gun.get('onx_user_status').get(user.username).put({
              status: 'suspended',
              reason: 'Administrative action',
              suspendedUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
              actionBy: currentUser?.username,
              actionAt: new Date().toISOString()
            });
            
            // Update local state
            setUsers(prev => prev.map(u => 
              u.username === user.username ? { ...u, status: 'suspended' } : u
            ));
          },
        },
      ]
    );
  };

  const handleBanUser = (user: AdminUser) => {
    Alert.alert(
      'Ban User',
      `Permanently ban ${user.fullName}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Ban',
          style: 'destructive',
          onPress: () => {
            gun.get('onx_user_status').get(user.username).put({
              status: 'banned',
              reason: 'Administrative action',
              actionBy: currentUser?.username,
              actionAt: new Date().toISOString()
            });
            
            // Update local state
            setUsers(prev => prev.map(u => 
              u.username === user.username ? { ...u, status: 'banned' } : u
            ));
          },
        },
      ]
    );
  };

  const handleReactivateUser = (user: AdminUser) => {
    gun.get('onx_user_status').get(user.username).put({
      status: 'active',
      actionBy: currentUser?.username,
      actionAt: new Date().toISOString()
    });
    
    // Update local state
    setUsers(prev => prev.map(u => 
      u.username === user.username ? { ...u, status: 'active' } : u
    ));
  };

  const handleMessageUser = (user: AdminUser) => {
    Alert.alert('Message', `Opening chat with ${user.fullName}`);
  };

  const canManageUser = (user: AdminUser): boolean => {
    return currentUserLevel > user.roleLevel && currentUserLevel >= 3;
  };

  const filteredUsers = users.filter(user =>
    user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return COLORS.success;
      case 'suspended': return COLORS.warning;
      case 'banned': return COLORS.error;
      default: return COLORS.neutral[500];
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverviewTab();
      case 'users':
        return renderUsersTab();
      case 'roles':
        return renderRolesTab();
      case 'organization':
        return renderOrganizationTab();
      case 'analytics':
        return renderAnalyticsTab();
      case 'settings':
        return renderSettingsTab();
      default:
        return renderOverviewTab();
    }
  };

  const renderOverviewTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Welcome Card */}
      <View style={styles.welcomeCard}>
        <View style={styles.welcomeHeader}>
          <Shield size={32} color={COLORS.primary[500]} />
          <View style={styles.welcomeText}>
            <Text style={styles.welcomeTitle}>Welcome, {currentUser?.fullName}</Text>
            <Text style={styles.welcomeSubtitle}>
              Role: {currentUserRole.toUpperCase()} (Level {currentUserLevel})
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Stats */}
      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Users size={24} color={COLORS.primary[500]} />
          <Text style={styles.statNumber}>{users.length}</Text>
          <Text style={styles.statLabel}>Total Users</Text>
        </View>
        <View style={styles.statCard}>
          <Shield size={24} color={COLORS.secondary[500]} />
          <Text style={styles.statNumber}>{customRoles.length}</Text>
          <Text style={styles.statLabel}>Custom Roles</Text>
        </View>
        <View style={styles.statCard}>
          <UserCheck size={24} color={COLORS.success} />
          <Text style={styles.statNumber}>{users.filter(u => u.status === 'active').length}</Text>
          <Text style={styles.statLabel}>Active Users</Text>
        </View>
        <View style={styles.statCard}>
          <Ban size={24} color={COLORS.error} />
          <Text style={styles.statNumber}>{users.filter(u => u.status !== 'active').length}</Text>
          <Text style={styles.statLabel}>Restricted</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionButtons}>
          <TouchableOpacity style={styles.actionButton} onPress={() => setActiveTab('users')}>
            <Users size={20} color={COLORS.primary[500]} />
            <Text style={styles.actionButtonText}>Manage Users</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={() => setActiveTab('roles')}>
            <Shield size={20} color={COLORS.secondary[500]} />
            <Text style={styles.actionButtonText}>Create Role</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent Users */}
      <View style={styles.recentUsersSection}>
        <Text style={styles.sectionTitle}>Recent Users</Text>
        {users.slice(0, 5).map((user) => (
          <TouchableOpacity
            key={user.username}
            style={styles.recentUserCard}
            onPress={() => {
              setSelectedUser(user);
              setShowUserModal(true);
            }}
          >
            <Avatar
              source={user.avatar}
              name={user.fullName}
              size="sm"
              showOnlineStatus
              isOnline={user.isOnline}
            />
            <View style={styles.recentUserInfo}>
              <Text style={styles.recentUserName}>{user.fullName}</Text>
              <Text style={styles.recentUserRole}>{user.role}</Text>
            </View>
            <View style={[styles.recentUserStatus, { backgroundColor: getStatusColor(user.status) + '20' }]}>
              <Text style={[styles.recentUserStatusText, { color: getStatusColor(user.status) }]}>
                {user.status}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
        
        {users.length === 0 && (
          <View style={styles.noUsersCard}>
            <Users size={32} color={COLORS.neutral[400]} />
            <Text style={styles.noUsersText}>No users found</Text>
            <Text style={styles.noUsersSubtext}>Users will appear here once they join the platform</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderUsersTab = () => (
    <View style={styles.tabContent}>
      {/* Search Bar */}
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

      {/* Users Count */}
      <View style={styles.usersHeader}>
        <Text style={styles.usersCount}>
          {filteredUsers.length} user{filteredUsers.length !== 1 ? 's' : ''} found
        </Text>
      </View>

      {/* Users List */}
      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.username}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.userCard}
            onPress={() => {
              setSelectedUser(item);
              setShowUserModal(true);
            }}
            onLongPress={(event) => handleUserLongPress(item, event)}
            activeOpacity={0.7}
          >
            <Avatar
              source={item.avatar}
              name={item.fullName}
              size="md"
              showOnlineStatus
              isOnline={item.isOnline}
            />
            
            <View style={styles.userInfo}>
              <Text style={styles.userFullName}>{item.fullName}</Text>
              <Text style={styles.userUsername}>@{item.username}</Text>
              <View style={styles.userMeta}>
                <View style={styles.roleTag}>
                  <Crown size={12} color={COLORS.primary[600]} />
                  <Text style={styles.roleTagText}>{item.role} (L{item.roleLevel})</Text>
                </View>
                <View style={[styles.statusTag, { backgroundColor: getStatusColor(item.status) + '20' }]}>
                  <Text style={[styles.statusTagText, { color: getStatusColor(item.status) }]}>
                    {item.status.toUpperCase()}
                  </Text>
                </View>
              </View>
            </View>

            {canManageUser(item) && (
              <TouchableOpacity
                style={styles.moreButton}
                onPress={(event) => handleUserLongPress(item, event)}
              >
                <MoreVertical size={20} color={COLORS.neutral[500]} />
              </TouchableOpacity>
            )}
          </TouchableOpacity>
        )}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Users size={48} color={COLORS.neutral[400]} />
            <Text style={styles.emptyText}>
              {searchQuery ? 'No users match your search' : 'No users found'}
            </Text>
            <Text style={styles.emptySubtext}>
              {searchQuery ? 'Try adjusting your search terms' : 'Users will appear here once they join the platform'}
            </Text>
          </View>
        }
      />
    </View>
  );

  const renderRolesTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      {/* Level System Guide */}
      <View style={styles.levelGuide}>
        <Text style={styles.sectionTitle}>Role Level System (1-5)</Text>
        <View style={styles.levelItems}>
          <View style={styles.levelItem}>
            <Text style={styles.levelNumber}>5</Text>
            <Text style={styles.levelName}>Superadmin</Text>
            <Text style={styles.levelDescription}>Complete system control</Text>
          </View>
          <View style={styles.levelItem}>
            <Text style={styles.levelNumber}>4</Text>
            <Text style={styles.levelName}>Internal Admin</Text>
            <Text style={styles.levelDescription}>High-level operations</Text>
          </View>
          <View style={styles.levelItem}>
            <Text style={styles.levelNumber}>3</Text>
            <Text style={styles.levelName}>Team Lead</Text>
            <Text style={styles.levelDescription}>Team management</Text>
          </View>
          <View style={styles.levelItem}>
            <Text style={styles.levelNumber}>2</Text>
            <Text style={styles.levelName}>Team Member</Text>
            <Text style={styles.levelDescription}>Active contributor</Text>
          </View>
          <View style={styles.levelItem}>
            <Text style={styles.levelNumber}>1</Text>
            <Text style={styles.levelName}>Basic User</Text>
            <Text style={styles.levelDescription}>Standard access</Text>
          </View>
        </View>
      </View>

      {/* Create Role Button */}
      {currentUserLevel >= 3 && (
        <TouchableOpacity style={styles.createRoleButton} onPress={() => setShowCreateRole(true)}>
          <Plus size={20} color={COLORS.white} />
          <Text style={styles.createRoleButtonText}>Create Custom Role</Text>
        </TouchableOpacity>
      )}

      {/* Custom Roles */}
      <View style={styles.rolesSection}>
        <Text style={styles.sectionTitle}>Custom Roles ({customRoles.length})</Text>
        {customRoles.length > 0 ? (
          customRoles.map((role) => (
            <View key={role.id} style={styles.roleCard}>
              <View style={styles.roleHeader}>
                <View style={[styles.roleIcon, { backgroundColor: role.color + '20' }]}>
                  <Shield size={20} color={role.color} />
                </View>
                <View style={styles.roleInfo}>
                  <Text style={styles.roleName}>{role.displayName}</Text>
                  <Text style={styles.roleDescription}>{role.description}</Text>
                </View>
                <View style={styles.roleMeta}>
                  <Text style={styles.roleLevel}>Level {role.level}</Text>
                  <Text style={styles.roleCategory}>{role.category}</Text>
                </View>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.noRolesCard}>
            <Shield size={32} color={COLORS.neutral[400]} />
            <Text style={styles.noRolesText}>No custom roles created</Text>
            <Text style={styles.noRolesSubtext}>Create custom roles to manage user permissions</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );

  const renderOrganizationTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <View style={styles.organizationContent}>
        <Text style={styles.sectionTitle}>Organizational Structure</Text>
        
        <View style={styles.hierarchyCard}>
          <Text style={styles.hierarchyTitle}>5-Level Hierarchy System</Text>
          
          <View style={styles.hierarchyLevel}>
            <Text style={styles.hierarchyLevelTitle}>Level 5 - Superadmin</Text>
            <Text style={styles.hierarchyLevelDesc}>Complete platform control and oversight</Text>
          </View>
          
          <View style={styles.hierarchyLevel}>
            <Text style={styles.hierarchyLevelTitle}>Level 4 - Internal Admin</Text>
            <Text style={styles.hierarchyLevelDesc}>Internal operations and user management</Text>
          </View>
          
          <View style={styles.hierarchyLevel}>
            <Text style={styles.hierarchyLevelTitle}>Level 3 - Team Lead</Text>
            <Text style={styles.hierarchyLevelDesc}>Team management and role creation</Text>
          </View>
          
          <View style={styles.hierarchyLevel}>
            <Text style={styles.hierarchyLevelTitle}>Level 2 - Team Member</Text>
            <Text style={styles.hierarchyLevelDesc}>Active participation and contribution</Text>
          </View>
          
          <View style={styles.hierarchyLevel}>
            <Text style={styles.hierarchyLevelTitle}>Level 1 - Basic User</Text>
            <Text style={styles.hierarchyLevelDesc}>Standard platform access</Text>
          </View>
        </View>

        <View style={styles.categoriesCard}>
          <Text style={styles.categoriesTitle}>Role Categories</Text>
          
          <View style={styles.categoryItem}>
            <Building2 size={20} color={COLORS.primary[500]} />
            <View style={styles.categoryInfo}>
              <Text style={styles.categoryName}>Internal</Text>
              <Text style={styles.categoryDesc}>For internal team management</Text>
            </View>
          </View>
          
          <View style={styles.categoryItem}>
            <Users size={20} color={COLORS.secondary[500]} />
            <View style={styles.categoryInfo}>
              <Text style={styles.categoryName}>Vendor</Text>
              <Text style={styles.categoryDesc}>For vendor business operations</Text>
            </View>
          </View>
          
          <View style={styles.categoryItem}>
            <Shield size={20} color={COLORS.accent[500]} />
            <View style={styles.categoryInfo}>
              <Text style={styles.categoryName}>Client</Text>
              <Text style={styles.categoryDesc}>For client team management</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderAnalyticsTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>Platform Analytics</Text>
      
      <View style={styles.analyticsGrid}>
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>User Growth</Text>
          <Text style={styles.analyticsValue}>+12%</Text>
          <Text style={styles.analyticsSubtext}>This month</Text>
        </View>
        
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Active Sessions</Text>
          <Text style={styles.analyticsValue}>{users.filter(u => u.isOnline).length}</Text>
          <Text style={styles.analyticsSubtext}>Currently online</Text>
        </View>
        
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Role Distribution</Text>
          <Text style={styles.analyticsValue}>{customRoles.length}</Text>
          <Text style={styles.analyticsSubtext}>Custom roles</Text>
        </View>
        
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>System Health</Text>
          <Text style={styles.analyticsValue}>98.5%</Text>
          <Text style={styles.analyticsSubtext}>Uptime</Text>
        </View>
      </View>
    </ScrollView>
  );

  const renderSettingsTab = () => (
    <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>Admin Settings</Text>
      
      <View style={styles.settingsSection}>
        <TouchableOpacity style={styles.settingItem}>
          <Shield size={20} color={COLORS.primary[500]} />
          <Text style={styles.settingText}>Security Settings</Text>
          <ChevronDown size={16} color={COLORS.neutral[400]} />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem}>
          <Users size={20} color={COLORS.secondary[500]} />
          <Text style={styles.settingText}>User Management</Text>
          <ChevronDown size={16} color={COLORS.neutral[400]} />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem}>
          <BarChart3 size={20} color={COLORS.accent[500]} />
          <Text style={styles.settingText}>Analytics Configuration</Text>
          <ChevronDown size={16} color={COLORS.neutral[400]} />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.settingItem}>
          <Settings size={20} color={COLORS.neutral[600]} />
          <Text style={styles.settingText}>System Configuration</Text>
          <ChevronDown size={16} color={COLORS.neutral[400]} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading admin dashboard...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (currentUserLevel < 3) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.accessDeniedContainer}>
          <Shield size={64} color={COLORS.neutral[400]} />
          <Text style={styles.accessDeniedTitle}>Access Denied</Text>
          <Text style={styles.accessDeniedText}>
            You need Level 3+ access to view the admin dashboard.
          </Text>
          <Text style={styles.accessDeniedSubtext}>
            Current role: {currentUserRole} (Level {currentUserLevel})
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Admin Dashboard</Text>
        <Text style={styles.headerSubtitle}>Manage users, roles, and platform settings</Text>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabNavigation}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScrollView}>
          <View style={styles.tabButtons}>
            {[
              { key: 'overview', label: 'Overview', icon: Eye },
              { key: 'users', label: 'Users', icon: Users },
              { key: 'roles', label: 'Roles', icon: Shield },
              { key: 'organization', label: 'Organization', icon: Building2 },
              { key: 'analytics', label: 'Analytics', icon: BarChart3 },
              { key: 'settings', label: 'Settings', icon: Settings },
            ].map(({ key, label, icon: Icon }) => (
              <TouchableOpacity
                key={key}
                style={[styles.tabButton, activeTab === key && styles.activeTabButton]}
                onPress={() => setActiveTab(key as TabType)}
              >
                <Icon size={18} color={activeTab === key ? COLORS.primary[500] : COLORS.neutral[500]} />
                <Text style={[styles.tabButtonText, activeTab === key && styles.activeTabButtonText]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Tab Content */}
      {renderTabContent()}

      {/* User Dropdown Menu */}
      {showUserDropdown && (
        <Modal transparent visible={!!showUserDropdown} onRequestClose={hideUserDropdown}>
          <TouchableOpacity style={styles.dropdownOverlay} onPress={hideUserDropdown}>
            <Animated.View
              style={[
                styles.userDropdown,
                {
                  transform: [
                    {
                      scale: dropdownAnimation.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.8, 1],
                      }),
                    },
                  ],
                  opacity: dropdownAnimation,
                },
                Platform.OS === 'web' && {
                  position: 'absolute',
                  left: dropdownPosition.x - 100,
                  top: dropdownPosition.y,
                }
              ]}
            >
              {(() => {
                const user = users.find(u => u.username === showUserDropdown);
                if (!user) return null;

                return (
                  <>
                    <TouchableOpacity
                      style={styles.dropdownItem}
                      onPress={() => handleUserAction('view_profile', user)}
                    >
                      <Eye size={16} color={COLORS.neutral[600]} />
                      <Text style={styles.dropdownItemText}>View Profile</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.dropdownItem}
                      onPress={() => handleUserAction('message', user)}
                    >
                      <MessageCircle size={16} color={COLORS.primary[500]} />
                      <Text style={styles.dropdownItemText}>Send Message</Text>
                    </TouchableOpacity>

                    {canManageUser(user) && (
                      <>
                        <TouchableOpacity
                          style={styles.dropdownItem}
                          onPress={() => handleUserAction('change_role', user)}
                        >
                          <Crown size={16} color={COLORS.secondary[500]} />
                          <Text style={styles.dropdownItemText}>Change Role</Text>
                        </TouchableOpacity>

                        {user.status === 'active' ? (
                          <>
                            <TouchableOpacity
                              style={styles.dropdownItem}
                              onPress={() => handleUserAction('suspend', user)}
                            >
                              <UserX size={16} color={COLORS.warning} />
                              <Text style={[styles.dropdownItemText, { color: COLORS.warning }]}>
                                Suspend
                              </Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={styles.dropdownItem}
                              onPress={() => handleUserAction('ban', user)}
                            >
                              <Ban size={16} color={COLORS.error} />
                              <Text style={[styles.dropdownItemText, { color: COLORS.error }]}>
                                Ban
                              </Text>
                            </TouchableOpacity>
                          </>
                        ) : (
                          <TouchableOpacity
                            style={styles.dropdownItem}
                            onPress={() => handleUserAction('reactivate', user)}
                          >
                            <UserCheck size={16} color={COLORS.success} />
                            <Text style={[styles.dropdownItemText, { color: COLORS.success }]}>
                              Reactivate
                            </Text>
                          </TouchableOpacity>
                        )}
                      </>
                    )}
                  </>
                );
              })()}
            </Animated.View>
          </TouchableOpacity>
        </Modal>
      )}

      {/* User Profile Modal */}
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
  accessDeniedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  accessDeniedTitle: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  accessDeniedText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.sm,
  },
  accessDeniedSubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[500],
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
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
  tabNavigation: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  tabScrollView: {
    flexGrow: 0,
  },
  tabButtons: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginRight: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.neutral[100],
  },
  activeTabButton: {
    backgroundColor: COLORS.primary[50],
  },
  tabButtonText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  activeTabButtonText: {
    color: COLORS.primary[500],
  },
  tabContent: {
    flex: 1,
    padding: SPACING.md,
  },
  welcomeCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  welcomeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  welcomeText: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  welcomeTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  welcomeSubtitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginTop: SPACING.xs,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  statCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    flex: 1,
    minWidth: '45%',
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
  quickActions: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.md,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  actionButtonText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
    marginLeft: SPACING.xs,
  },
  recentUsersSection: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  recentUserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
  },
  recentUserInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  recentUserName: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  recentUserRole: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  recentUserStatus: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  recentUserStatusText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  noUsersCard: {
    alignItems: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
  },
  noUsersText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginTop: SPACING.sm,
  },
  noUsersSubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  searchContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
  },
  usersHeader: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  usersCount: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  userCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.lg,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.sm,
  },
  userInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  userFullName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  userUsername: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginBottom: SPACING.xs,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  roleTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  roleTagText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginLeft: SPACING.xs,
  },
  statusTag: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  statusTagText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
  },
  moreButton: {
    padding: SPACING.sm,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginTop: SPACING.md,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  levelGuide: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  levelItems: {
    gap: SPACING.sm,
  },
  levelItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
  },
  levelNumber: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.primary[500],
    width: 30,
  },
  levelName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
    flex: 1,
    marginLeft: SPACING.sm,
  },
  levelDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    flex: 2,
  },
  createRoleButton: {
    backgroundColor: COLORS.primary[500],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  createRoleButtonText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.white,
    marginLeft: SPACING.xs,
  },
  rolesSection: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  roleCard: {
    padding: SPACING.md,
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
  },
  roleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  roleIcon: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  roleInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  roleName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  roleDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginTop: SPACING.xs,
  },
  roleMeta: {
    alignItems: 'flex-end',
  },
  roleLevel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.primary[600],
  },
  roleCategory: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textTransform: 'capitalize',
  },
  noRolesCard: {
    alignItems: 'center',
    padding: SPACING.xl,
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
  },
  noRolesText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginTop: SPACING.sm,
  },
  noRolesSubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  organizationContent: {
    gap: SPACING.lg,
  },
  hierarchyCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  hierarchyTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.md,
  },
  hierarchyLevel: {
    padding: SPACING.md,
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
  },
  hierarchyLevelTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  hierarchyLevelDesc: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginTop: SPACING.xs,
  },
  categoriesCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  categoriesTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.md,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
  },
  categoryInfo: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  categoryName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  categoryDesc: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginTop: SPACING.xs,
  },
  analyticsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  analyticsCard: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    flex: 1,
    minWidth: '45%',
    ...SHADOWS.sm,
  },
  analyticsTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  analyticsValue: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.xs,
  },
  analyticsSubtext: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  settingsSection: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  settingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    flex: 1,
    marginLeft: SPACING.md,
  },
  dropdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userDropdown: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    minWidth: 200,
    ...SHADOWS.lg,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  dropdownItemText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    marginLeft: SPACING.sm,
  },
});