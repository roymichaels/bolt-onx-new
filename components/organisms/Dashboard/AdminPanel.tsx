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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Users,
  Shield,
  Settings,
  ChartBar as BarChart3,
  Building2,
  Eye,
  Plus,
  Search,
  Crown,
  Ban,
  UserCheck,
  UserX,
  MessageCircle,
  MoveVertical as MoreVertical,
  ChevronDown,
  CreditCard,
} from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import UserProfileModal from '@/components/ui/UserProfileModal';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { hasPermission } from '@/utils/helpers';
import { UserRole } from '@/types';
import i18n from '@/i18n';

import CryptoSettings from './CryptoSettings';
import BusinessManagement from './BusinessManagement';
import { Business } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';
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
  color: string;
}

type TabType = 'overview' | 'users' | 'businesses' | 'roles' | 'crypto';

export default function AdminPanel() {
  const { currentUser } = useGlobalState();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [loading, setLoading] = useState(true);
  const [currentUserRole, setCurrentUserRole] = useState<string>('user');
  const [currentUserLevel, setCurrentUserLevel] = useState(1);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [customRoles, setCustomRoles] = useState<CustomRole[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState<string | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0 });

  const dropdownAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) return;
    if (currentUser) {
      loadUserRole();
      loadUsers();
      loadCustomRoles();
      loadBusinesses();
    }
  };

  const loadUserRole = () => {
    if (!currentUser) return;
    gun.get('onx_admin_roles').get(currentUser.username).once((roleData) => {
      const role: UserRole = (roleData?.role || UserRole.Client) as UserRole;
      setCurrentUserRole(role);
      let level = 1;
      if (role === UserRole.SuperAdmin) level = 5;
      else if (role === UserRole.InternalAdmin) level = 4;
      else if (role === UserRole.Vendor || role === UserRole.Client) level = 3;
      else if (role.includes('team')) level = 2;
      setCurrentUserLevel(level);
      setLoading(false);
    });
  };

  const loadUsers = () => {
    if (!currentUser) return;
    const loadedUsers: AdminUser[] = [];
    gun.get('onx_users').map().once((userData, username) => {
      if (userData && username && username !== currentUser.username) {
        gun.get('onx_admin_roles').get(username).once((roleData) => {
          const role = roleData?.role || 'user';
          gun.get('onx_user_status').get(username).once((statusData) => {
            const user: AdminUser = {
              username,
              fullName: userData.fullName || username,
              avatar: userData.avatar,
              role,
              roleLevel: getRoleLevel(role as UserRole),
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
            loadedUsers.push(user);
            setUsers([...loadedUsers]);
          });
        });
      }
    });
  };

  const loadBusinesses = async () => {
    const all = await BusinessService.getAllBusinesses();
    setBusinesses(all);
  };

  const loadCustomRoles = () => {
    gun.get('onx_custom_roles').map().once((roleData, roleId) => {
      if (roleData && roleData.displayName) {
        const role: CustomRole = {
          id: roleId,
          displayName: roleData.displayName,
          description: roleData.description || '',
          level: roleData.level || 1,
          category: roleData.category || 'internal',
          color: roleData.color || COLORS.primary[500],
        };
        setCustomRoles((prev) => [...prev.filter((r) => r.id !== roleId), role]);
      }
    });
  };

  const getRoleLevel = (role: UserRole): number => {
    if (role === UserRole.SuperAdmin) return 5;
    if (role === UserRole.InternalAdmin) return 4;
    if (role === UserRole.Vendor || role === UserRole.Client) return 3;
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
      const { pageX, pageY } = event.nativeEvent;
      setDropdownPosition({ x: pageX, y: pageY });
    } else {
      const { locationX, locationY } = event.nativeEvent;
      setDropdownPosition({ x: locationX, y: locationY });
    }
    setShowUserDropdown(user.username);
    Animated.spring(dropdownAnimation, { toValue: 1, useNativeDriver: true }).start();
  };

  const hideUserDropdown = () => {
    Animated.spring(dropdownAnimation, { toValue: 0, useNativeDriver: true }).start(() => {
      setShowUserDropdown(null);
    });
  };

  const handleUserAction = (action: string, user: AdminUser) => {
    hideUserDropdown();
    if (action === 'view_profile') {
      setSelectedUser(user);
      setShowUserModal(true);
    } else if (action === 'ban' && hasPermission(currentUser, 'canManageUsers')) {
      gun.get('onx_user_status').get(user.username).put({
        status: 'banned',
        reason: 'Administrative action',
        actionBy: currentUser?.username,
        actionAt: new Date().toISOString(),
      });
      setUsers((prev) => prev.map((u) => (u.username === user.username ? { ...u, status: 'banned' } : u)));
    } else if (action === 'reactivate' && hasPermission(currentUser, 'canManageUsers')) {
      gun.get('onx_user_status').get(user.username).put({
        status: 'active',
        actionBy: currentUser?.username,
        actionAt: new Date().toISOString(),
      });
      setUsers((prev) => prev.map((u) => (u.username === user.username ? { ...u, status: 'active' } : u)));
    }
  };

  const canManageUser = (user: AdminUser): boolean => {
    if (!hasPermission(currentUser, 'canManageUsers')) return false;
    return currentUserLevel > user.roleLevel;
  };

  const filteredUsers = users.filter((u) =>
    u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>{i18n.t('dashboardScreen.adminLoading')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const availableTabs: { key: TabType; label: string; icon: any }[] = [
    { key: 'overview', label: i18n.t('dashboardScreen.tabOverview'), icon: Eye },
  ];
  if (hasPermission(currentUser, 'canManageUsers')) {
    availableTabs.push({ key: 'users', label: i18n.t('dashboardScreen.tabUsers'), icon: Users });
    availableTabs.push({ key: 'businesses', label: i18n.t('dashboardScreen.tabBusinesses'), icon: Building2 });
    availableTabs.push({ key: 'roles', label: i18n.t('dashboardScreen.tabRoles'), icon: Shield });
  }
  if (!hasPermission(currentUser, 'canManageUsers')) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.accessDeniedContainer}>
          <Shield size={64} color={COLORS.neutral[400]} />
          <Text style={styles.accessDeniedTitle}>{i18n.t('dashboardScreen.accessDeniedTitle')}</Text>
          <Text style={styles.accessDeniedText}>{i18n.t('dashboardScreen.accessDeniedText')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{i18n.t('dashboardScreen.adminTitle')}</Text>
      </View>
      <View style={styles.tabNavigation}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScrollView}>
          <View style={styles.tabButtons}>
            {availableTabs.map(({ key, label, icon: Icon }) => (
              <TouchableOpacity
                key={key}
                style={[styles.tabButton, activeTab === key && styles.activeTabButton]}
                onPress={() => setActiveTab(key)}
              >
                <Icon
                  size={18}
                  color={activeTab === key ? COLORS.primary[500] : COLORS.neutral[500]}
                />
                <Text style={[styles.tabButtonText, activeTab === key && styles.activeTabButtonText]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </View>
      {activeTab === 'overview' && (
        <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>
            {i18n.t('dashboardScreen.totalUsersCount', { count: users.length })}
          </Text>
          <Text style={styles.sectionTitle}>
            {i18n.t('dashboardScreen.customRolesCount', { count: customRoles.length })}
          </Text>
        </ScrollView>
      )}
      {activeTab === 'users' && (
        <View style={styles.tabContent}>
          <View style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <Search size={20} color={COLORS.neutral[400]} />
              <TextInput
                style={styles.searchInput}
                placeholder={i18n.t('dashboardScreen.searchUsersPlaceholder')}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholderTextColor={COLORS.neutral[400]}
              />
            </View>
          </View>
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
                onLongPress={(e) => handleUserLongPress(item, e)}
              >
                <Avatar source={item.avatar} name={item.fullName} size="md" />
                <View style={styles.userInfo}>
                  <Text style={styles.userFullName}>{item.fullName}</Text>
                  <Text style={styles.userUsername}>@{item.username}</Text>
                </View>
                {canManageUser(item) && (
                  <TouchableOpacity style={styles.moreButton} onPress={(e) => handleUserLongPress(item, e)}>
                    <MoreVertical size={20} color={COLORS.neutral[500]} />
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      )}
      {activeTab === 'businesses' && (
        <BusinessManagement onRefresh={loadBusinesses} />
      )}
      {activeTab === 'roles' && (
        <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
          {customRoles.map((role) => (
            <View key={role.id} style={styles.roleCard}>
              <Text style={styles.roleName}>{role.displayName}</Text>
              <Text style={styles.roleDescription}>{role.description}</Text>
            </View>
          ))}
        </ScrollView>
      )}

      {activeTab === 'crypto' && (
        <CryptoSettings />
      )}

      {showUserDropdown && (
        <Modal transparent visible onRequestClose={hideUserDropdown}>
          <TouchableOpacity style={styles.dropdownOverlay} onPress={hideUserDropdown}>
            <Animated.View
              style={[
                styles.userDropdown,
                {
                  transform: [
                    {
                      scale: dropdownAnimation.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }),
                    },
                  ],
                  opacity: dropdownAnimation,
                },
                Platform.OS === 'web' && { position: 'absolute', left: dropdownPosition.x - 100, top: dropdownPosition.y },
              ]}
            >
              {(() => {
                const user = users.find((u) => u.username === showUserDropdown);
                if (!user) return null;
                return (
                  <>
                    <TouchableOpacity style={styles.dropdownItem} onPress={() => handleUserAction('view_profile', user)}>
                      <Eye size={16} color={COLORS.neutral[600]} />
                      <Text style={styles.dropdownItemText}>{i18n.t('dashboardScreen.viewProfile')}</Text>
                    </TouchableOpacity>
                    {user.status === 'active' ? (
                      <TouchableOpacity style={styles.dropdownItem} onPress={() => handleUserAction('ban', user)}>
                        <Ban size={16} color={COLORS.error} />
                        <Text style={[styles.dropdownItemText, { color: COLORS.error }]}>{i18n.t('dashboardScreen.ban')}</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity style={styles.dropdownItem} onPress={() => handleUserAction('reactivate', user)}>
                        <UserCheck size={16} color={COLORS.success} />
                        <Text style={[styles.dropdownItemText, { color: COLORS.success }]}>{i18n.t('dashboardScreen.reactivate')}</Text>
                      </TouchableOpacity>
                    )}
                  </>
                );
              })()}
            </Animated.View>
          </TouchableOpacity>
        </Modal>
      )}

      <UserProfileModal visible={showUserModal} onClose={() => setShowUserModal(false)} user={selectedUser} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.neutral[50] },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { fontSize: FONT_SIZES.md, color: COLORS.neutral[600] },
  accessDeniedContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xl },
  accessDeniedTitle: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.neutral[900], marginTop: SPACING.lg },
  accessDeniedText: { fontSize: FONT_SIZES.md, color: COLORS.neutral[600], textAlign: 'center', marginTop: SPACING.sm },
  header: { backgroundColor: COLORS.white, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.neutral[200] },
  headerTitle: { fontSize: FONT_SIZES.xxl, fontWeight: '700', color: COLORS.neutral[900] },
  tabNavigation: { backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.neutral[200] },
  tabScrollView: { flexGrow: 0 },
  tabButtons: { flexDirection: 'row', paddingHorizontal: SPACING.lg },
  tabButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, marginRight: SPACING.sm, borderRadius: BORDER_RADIUS.md, backgroundColor: COLORS.neutral[100] },
  activeTabButton: { backgroundColor: COLORS.primary[500] + '20' },
  tabButtonText: { fontSize: FONT_SIZES.sm, color: COLORS.neutral[500], marginLeft: SPACING.xs },
  activeTabButtonText: { color: COLORS.primary[500] },
  tabContent: { flex: 1, padding: SPACING.md },
  searchContainer: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.neutral[200] },
  searchInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.neutral[100], borderRadius: BORDER_RADIUS.lg, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm },
  searchInput: { flex: 1, marginLeft: SPACING.sm, fontSize: FONT_SIZES.md, color: COLORS.neutral[900] },
  userCard: { backgroundColor: COLORS.white, padding: SPACING.md, marginVertical: SPACING.xs, borderRadius: BORDER_RADIUS.lg, flexDirection: 'row', alignItems: 'center', ...SHADOWS.sm },
  userInfo: { flex: 1, marginLeft: SPACING.md },
  userFullName: { fontSize: FONT_SIZES.md, color: COLORS.neutral[900] },
  userUsername: { fontSize: FONT_SIZES.sm, color: COLORS.neutral[500] },
  moreButton: { padding: SPACING.sm },
  roleCard: { backgroundColor: COLORS.white, padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, marginBottom: SPACING.sm, ...SHADOWS.sm },
  roleName: { fontSize: FONT_SIZES.md, fontWeight: '500', color: COLORS.neutral[900] },
  roleDescription: { fontSize: FONT_SIZES.sm, color: COLORS.neutral[500] },
  dropdownOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
  userDropdown: { backgroundColor: COLORS.white, borderRadius: BORDER_RADIUS.lg, minWidth: 200, ...SHADOWS.lg },
  dropdownItem: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.neutral[100] },
  dropdownItemText: { fontSize: FONT_SIZES.sm, color: COLORS.neutral[700], marginLeft: SPACING.sm },
  sectionTitle: { fontSize: FONT_SIZES.lg, fontWeight: '700', color: COLORS.neutral[900], marginBottom: SPACING.md },
});
