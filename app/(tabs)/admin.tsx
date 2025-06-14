import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Shield, Users, Settings, User, Lock, Building, ChevronRight, Search, Plus, X } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useUserBusinesses } from '@/hooks/useBusiness';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import UserProfileModal from '@/components/ui/UserProfileModal';
import CreateBusinessModal from '@/components/organisms/CreateBusinessModal/CreateBusinessModal';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';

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
}

export default function AdminScreen() {
  const { currentUser, allUsers } = useGlobalState();
  const { userBusinesses, createBusiness } = useUserBusinesses();
  
  const [activeTab, setActiveTab] = useState('roles');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showCreateBusinessModal, setShowCreateBusinessModal] = useState(false);
  
  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
    
    const user = await AuthService.getCurrentUser();
    if (!user) {
      router.replace('/(auth)/login');
      return;
    }
    
    // Check if user has admin role
    const userRole = await AuthService.getUserRole();
    if (!userRole.includes('admin') && userRole !== 'superadmin' && userRole !== 'internal_admin') {
      Alert.alert('Access Denied', 'You do not have permission to access the admin dashboard.');
      router.replace('/(tabs)');
      return;
    }
    
    loadAdminUsers();
  };

  const loadAdminUsers = () => {
    setLoading(true);
    const users: AdminUser[] = [];
    
    gun.get('onx_admin_roles').map().once((roleData, username) => {
      if (roleData && roleData.role) {
        const user = allUsers.find(u => u.username === username);
        
        if (user) {
          let roleLevel = 1;
          let roleCategory = 'user';
          
          if (roleData.role === 'superadmin') {
            roleLevel = 5;
            roleCategory = 'system';
          } else if (roleData.role === 'internal_admin') {
            roleLevel = 4;
            roleCategory = 'system';
          } else if (roleData.role === 'vendor_role' || roleData.role === 'client_role') {
            roleLevel = 3;
            roleCategory = 'business';
          } else if (roleData.role.includes('team')) {
            roleLevel = 2;
            roleCategory = 'team';
          }
          
          users.push({
            username,
            fullName: user.fullName,
            avatar: user.avatar,
            role: roleData.role,
            roleLevel,
            roleCategory,
            grantedAt: roleData.grantedAt || new Date().toISOString(),
            grantedBy: roleData.grantedBy || 'system',
            isOnline: user.isOnline,
            lastSeen: user.lastSeen,
          });
        }
      }
    });
    
    setTimeout(() => {
      setAdminUsers(users.sort((a, b) => b.roleLevel - a.roleLevel));
      setLoading(false);
    }, 1000);
  };

  const handleUserPress = (user: AdminUser) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const handleCreateBusiness = async (businessData: any) => {
    try {
      await createBusiness(businessData);
      Alert.alert('Success', 'Business created successfully!');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create business');
    }
  };

  const navigateToBusiness = (businessId: string) => {
    router.push({
      pathname: '/business/[id]',
      params: { id: businessId }
    });
  };

  const filteredUsers = searchQuery.trim() 
    ? adminUsers.filter(user => 
        user.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.role.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : adminUsers;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Admin Dashboard</Text>
          <Text style={styles.headerSubtitle}>
            {showSearch ? 'Search users' : 'Manage users and roles'}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={() => setShowSearch(!showSearch)} 
            activeOpacity={0.7}
          >
            {showSearch ? (
              <X size={24} color={COLORS.neutral[600]} />
            ) : (
              <Search size={24} color={COLORS.neutral[600]} />
            )}
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={() => {}} 
            activeOpacity={0.7}
          >
            <Settings size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
        </View>
      </View>
      
      {showSearch && (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search users by name, username, or role..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.neutral[400]}
            autoFocus
          />
        </View>
      )}
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        style={styles.tabsScrollContainer}
        contentContainerStyle={styles.tabsContainer}
      >
        <TouchableOpacity
          style={[styles.tab, activeTab === 'roles' && styles.activeTab]}
          onPress={() => setActiveTab('roles')}
        >
          <Lock size={16} color={activeTab === 'roles' ? COLORS.primary[500] : COLORS.neutral[500]} />
          <Text style={[styles.tabText, activeTab === 'roles' && styles.activeTabText]}>
            Roles & Permissions
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'users' && styles.activeTab]}
          onPress={() => setActiveTab('users')}
        >
          <Users size={16} color={activeTab === 'users' ? COLORS.primary[500] : COLORS.neutral[500]} />
          <Text style={[styles.tabText, activeTab === 'users' && styles.activeTabText]}>
            User Management
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'businesses' && styles.activeTab]}
          onPress={() => setActiveTab('businesses')}
        >
          <Building size={16} color={activeTab === 'businesses' ? COLORS.primary[500] : COLORS.neutral[500]} />
          <Text style={[styles.tabText, activeTab === 'businesses' && styles.activeTabText]}>
            Businesses
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'settings' && styles.activeTab]}
          onPress={() => setActiveTab('settings')}
        >
          <Settings size={16} color={activeTab === 'settings' ? COLORS.primary[500] : COLORS.neutral[500]} />
          <Text style={[styles.tabText, activeTab === 'settings' && styles.activeTabText]}>
            System Settings
          </Text>
        </TouchableOpacity>
      </ScrollView>
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'roles' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Role Management</Text>
              <TouchableOpacity style={styles.addButton}>
                <Plus size={16} color={COLORS.primary[500]} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.rolesContainer}>
              {filteredUsers.map((user) => (
                <TouchableOpacity 
                  key={user.username} 
                  style={styles.userCard}
                  onPress={() => handleUserPress(user)}
                >
                  <View style={styles.userInfo}>
                    <Avatar
                      source={user.avatar}
                      name={user.fullName}
                      size="md"
                      showOnlineStatus
                      isOnline={user.isOnline}
                    />
                    <View style={styles.userDetails}>
                      <Text style={styles.userName}>{user.fullName}</Text>
                      <Text style={styles.userUsername}>@{user.username}</Text>
                      <View style={[
                        styles.roleBadge, 
                        user.roleLevel >= 4 ? styles.adminRoleBadge : 
                        user.roleLevel === 3 ? styles.businessRoleBadge : 
                        user.roleLevel === 2 ? styles.teamRoleBadge : 
                        styles.userRoleBadge
                      ]}>
                        <Text style={styles.roleText}>{user.role.toUpperCase()}</Text>
                      </View>
                    </View>
                  </View>
                  <ChevronRight size={20} color={COLORS.neutral[400]} />
                </TouchableOpacity>
              ))}
              
              {filteredUsers.length === 0 && !loading && (
                <View style={styles.emptyState}>
                  <User size={48} color={COLORS.neutral[400]} />
                  <Text style={styles.emptyTitle}>No users found</Text>
                  <Text style={styles.emptySubtitle}>
                    {searchQuery ? 'Try a different search term' : 'No users with roles yet'}
                  </Text>
                </View>
              )}
              
              {loading && (
                <View style={styles.loadingContainer}>
                  <Text style={styles.loadingText}>Loading users...</Text>
                </View>
              )}
            </View>
          </View>
        )}
        
        {activeTab === 'users' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>User Management</Text>
            </View>
            
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{allUsers.length}</Text>
                <Text style={styles.statLabel}>Total Users</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>
                  {allUsers.filter(user => user.isOnline).length}
                </Text>
                <Text style={styles.statLabel}>Online Users</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{adminUsers.length}</Text>
                <Text style={styles.statLabel}>Admin Users</Text>
              </View>
            </View>
            
            <View style={styles.userManagementContainer}>
              <Text style={styles.subsectionTitle}>User List</Text>
              
              {/* User list would go here */}
              <Text style={styles.placeholderText}>
                User management features coming soon
              </Text>
            </View>
          </View>
        )}
        
        {activeTab === 'businesses' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Business Management</Text>
              <TouchableOpacity 
                style={styles.addButton}
                onPress={() => setShowCreateBusinessModal(true)}
              >
                <Plus size={16} color={COLORS.primary[500]} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.businessStatsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{userBusinesses.length}</Text>
                <Text style={styles.statLabel}>Total Businesses</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>
                  {userBusinesses.filter(b => b.isVerified).length}
                </Text>
                <Text style={styles.statLabel}>Verified</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>
                  {userBusinesses.reduce((sum, b) => sum + b.followersCount, 0)}
                </Text>
                <Text style={styles.statLabel}>Total Followers</Text>
              </View>
            </View>
            
            <Text style={styles.subsectionTitle}>Your Businesses</Text>
            
            {userBusinesses.length > 0 ? (
              <View style={styles.businessList}>
                {userBusinesses.map((business) => (
                  <TouchableOpacity 
                    key={business.id} 
                    style={styles.businessCard}
                    onPress={() => navigateToBusiness(business.id)}
                  >
                    <View style={styles.businessHeader}>
                      <View style={styles.businessLogo}>
                        {business.logo ? (
                          <Image source={{ uri: business.logo }} style={styles.logoImage} />
                        ) : (
                          <Building size={24} color={COLORS.primary[500]} />
                        )}
                      </View>
                      <View style={styles.businessInfo}>
                        <Text style={styles.businessName}>{business.name}</Text>
                        <View style={styles.businessCategoryContainer}>
                          <Text style={styles.businessCategory}>{business.category}</Text>
                        </View>
                        {business.isVerified && (
                          <View style={styles.verifiedBadge}>
                            <Text style={styles.verifiedText}>Verified</Text>
                          </View>
                        )}
                      </View>
                      <ChevronRight size={20} color={COLORS.neutral[400]} />
                    </View>
                    
                    <View style={styles.businessStats}>
                      <View style={styles.businessStat}>
                        <Users size={14} color={COLORS.neutral[500]} />
                        <Text style={styles.businessStatText}>
                          {business.followersCount} followers
                        </Text>
                      </View>
                      <View style={styles.businessStat}>
                        <Star size={14} color={COLORS.warning} />
                        <Text style={styles.businessStatText}>
                          {business.averageRating.toFixed(1)} ({business.reviewsCount})
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Building size={48} color={COLORS.neutral[400]} />
                <Text style={styles.emptyTitle}>No businesses yet</Text>
                <Text style={styles.emptySubtitle}>
                  Create your first business to get started
                </Text>
                <Button
                  title="Create Business"
                  onPress={() => setShowCreateBusinessModal(true)}
                  variant="primary"
                  style={styles.createButton}
                />
              </View>
            )}
          </View>
        )}
        
        {activeTab === 'settings' && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>System Settings</Text>
            </View>
            
            <View style={styles.settingsContainer}>
              <Text style={styles.placeholderText}>
                System settings coming soon
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
      
      {/* User Profile Modal */}
      <UserProfileModal
        visible={showUserModal}
        onClose={() => setShowUserModal(false)}
        user={selectedUser}
      />
      
      {/* Create Business Modal */}
      <CreateBusinessModal
        visible={showCreateBusinessModal}
        onClose={() => setShowCreateBusinessModal(false)}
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
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    padding: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  searchContainer: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  searchInput: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
  },
  tabsScrollContainer: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    marginRight: SPACING.sm,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary[500],
  },
  tabText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  activeTabText: {
    color: COLORS.primary[500],
  },
  content: {
    flex: 1,
    padding: SPACING.md,
  },
  section: {
    marginBottom: SPACING.lg,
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
    color: COLORS.neutral[900],
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
  },
  rolesContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  userCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userDetails: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  userName: {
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
  roleBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
  },
  adminRoleBadge: {
    backgroundColor: COLORS.error + '20',
  },
  businessRoleBadge: {
    backgroundColor: COLORS.primary[500] + '20',
  },
  teamRoleBadge: {
    backgroundColor: COLORS.secondary[500] + '20',
  },
  userRoleBadge: {
    backgroundColor: COLORS.neutral[300] + '20',
  },
  roleText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptySubtitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  loadingContainer: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    marginRight: SPACING.sm,
    ...SHADOWS.sm,
  },
  statNumber: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginTop: SPACING.xs,
  },
  userManagementContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm,
  },
  subsectionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[800],
    marginBottom: SPACING.md,
  },
  placeholderText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    fontStyle: 'italic',
    textAlign: 'center',
    padding: SPACING.lg,
  },
  businessStatsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
  },
  businessList: {
    marginBottom: SPACING.lg,
  },
  businessCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  businessHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  businessLogo: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  logoImage: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.md,
  },
  businessInfo: {
    flex: 1,
  },
  businessName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.xs,
  },
  businessCategoryContainer: {
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
    marginBottom: SPACING.xs,
  },
  businessCategory: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
  },
  verifiedBadge: {
    backgroundColor: COLORS.success + '20',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
  },
  verifiedText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.success,
  },
  businessStats: {
    flexDirection: 'row',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[100],
  },
  businessStat: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.lg,
  },
  businessStatText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginLeft: SPACING.xs,
  },
  settingsContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.sm,
  },
  createButton: {
    minWidth: 200,
    marginTop: SPACING.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  errorTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[800],
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  errorMessage: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  errorButton: {
    minWidth: 150,
  },
});