import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Platform, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, Users, MessageCircle, Settings, X, LogOut, Shield, Leaf, Plus, Cannabis } from 'lucide-react-native';
import { router } from 'expo-router';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useUserBusinesses } from '@/hooks/useBusiness';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import CreateBusinessModal from '@/components/organisms/CreateBusinessModal/CreateBusinessModal';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo } from '@/utils/helpers';
import { Business } from '@/types/business';

export default function HomeScreen() {
  const { currentUser, onlineUsers, allUsers, searchUsers, addUser } = useGlobalState();
  const { userBusinesses, createBusiness } = useUserBusinesses();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [userRole, setUserRole] = useState<string>('user');
  const [showRoleAccessModal, setShowRoleAccessModal] = useState(false);
  const [showCreateBusinessModal, setShowCreateBusinessModal] = useState(false);
  const [canCreateBusiness, setCanCreateBusiness] = useState(false);
  
  // Use refs to prevent infinite loops
  const roleListenerRef = useRef<any>(null);
  const lastRoleRef = useRef<string>('user');

  useEffect(() => {
    checkAuthAndLoadData();
    
    // Cleanup on unmount
    return () => {
      if (roleListenerRef.current) {
        roleListenerRef.current.off();
        roleListenerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (currentUser && authChecked) {
      loadUsers();
      loadUserRole();
    }
  }, [currentUser, authChecked]);

  useEffect(() => {
    // Check if user can create a business based on role
    setCanCreateBusiness(
      userRole === 'vendor_role' || 
      userRole === 'superadmin' || 
      userRole === 'internal_admin' ||
      userRole.includes('vendor') ||
      userRole.includes('admin') ||
      true // For demo purposes, allow all users to create businesses
    );
  }, [userRole]);

  const checkAuthAndLoadData = async () => {
    try {
      console.log('Home: Starting auth check...');
      
      // Wait for auth service to be fully initialized
      await AuthService.initialize();
      
      const isAuthenticated = await AuthService.isAuthenticated();
      console.log('Home: Auth result:', isAuthenticated);
      
      if (!isAuthenticated) {
        console.log('Home: Not authenticated, redirecting to login');
        router.replace('/(auth)/login');
        setAuthChecked(true);
        setLoading(false);
        return;
      }
      
      const user = await AuthService.getCurrentUser();
      console.log('Home: Current user:', user?.username);
      
      if (!user) {
        console.log('Home: No user found, redirecting to login');
        router.replace('/(auth)/login');
        setAuthChecked(true);
        setLoading(false);
        return;
      }
      
      setAuthChecked(true);
      setLoading(false);
      console.log('Home: Auth check complete, user authenticated');
    } catch (error) {
      console.error('Home: Error checking auth:', error);
      setAuthChecked(true);
      setLoading(false);
    }
  };

  const loadUserRole = () => {
    if (!currentUser) return;

    console.log('Home: Loading user role for:', currentUser.username);
    
    // Clean up previous listener
    if (roleListenerRef.current) {
      roleListenerRef.current.off();
      roleListenerRef.current = null;
    }

    // Check once immediately
    gun.get('onx_admin_roles').get(currentUser.username).once((roleData) => {
      console.log('Home: Initial role check result:', roleData);
      
      if (roleData && roleData.role) {
        const role = roleData.role;
        console.log('Home: Found existing role:', role);
        
        // Only update if role actually changed
        if (role !== lastRoleRef.current) {
          lastRoleRef.current = role;
          setUserRole(role);
          AuthService.updateUserRole(role);
        }
      } else {
        console.log('Home: No role found, defaulting to user');
        if (lastRoleRef.current !== 'user') {
          lastRoleRef.current = 'user';
          setUserRole('user');
        }
      }
    });

    // Set up real-time listener with debouncing
    let updateTimeout: NodeJS.Timeout;
    roleListenerRef.current = gun.get('onx_admin_roles').get(currentUser.username);
    
    roleListenerRef.current.on((roleData: any) => {
      // Clear previous timeout
      if (updateTimeout) {
        clearTimeout(updateTimeout);
      }
      
      // Debounce updates to prevent rapid changes
      updateTimeout = setTimeout(() => {
        if (roleData && roleData.role && roleData.role !== lastRoleRef.current) {
          console.log('Home: Role updated via real-time listener:', roleData.role);
          lastRoleRef.current = roleData.role;
          setUserRole(roleData.role);
          AuthService.updateUserRole(roleData.role);
        }
      }, 500); // 500ms debounce
    });
  };

  const loadUsers = () => {
    if (!currentUser) return;

    console.log('Home: Loading users for:', currentUser.username);
    
    // Listen for all users from Gun.js with proper scoping
    gun.get('onx_users').map().on((userData, username) => {
      if (userData && username !== currentUser.username) {
        const userInfo = {
          username,
          fullName: userData.fullName || username,
          avatar: userData.avatar,
          lastSeen: userData.lastSeen || new Date().toISOString(),
          isOnline: userData.isOnline || false,
          bio: userData.bio || `Hello! I'm ${userData.fullName || username}. Part of the underground community.`,
          interests: userData.interests || ['Cannabis', 'Wellness'],
          location: userData.location || 'Somewhere discreet',
          joinedAt: userData.createdAt || new Date().toISOString(),
          role: userData.adminRole || 'user',
        };

        addUser(userInfo);
      }
    });
  };

  const showRoleAccessDialog = () => {
    if (Platform.OS === 'web') {
      // For web, use custom modal
      setShowRoleAccessModal(true);
    } else {
      // For mobile, use native Alert
      Alert.alert(
        'Role Access',
        'Access the role management system to create custom roles and manage user permissions.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Open Admin Dashboard',
            onPress: () => {
              // Navigate to admin dashboard
              router.push('/(tabs)/admin');
            },
          },
        ]
      );
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            console.log('Home: Logging out...');
            setLoading(true);
            
            // Clean up listeners before logout
            if (roleListenerRef.current) {
              roleListenerRef.current.off();
              roleListenerRef.current = null;
            }
            
            await AuthService.logout();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  const startChat = (username: string) => {
    // Navigate to messages with the specific user
    router.push({
      pathname: '/(tabs)/messages',
      params: { 
        chatWith: username,
        openChat: 'true'
      }
    });
  };

  const toggleSearch = () => {
    setShowSearch(!showSearch);
    setShowSettings(false);
    if (showSearch) {
      setSearchQuery('');
    }
  };

  const toggleSettings = () => {
    setShowSettings(!showSettings);
    setShowSearch(false);
  };

  const handleCreateBusiness = async (businessData: Partial<Business>) => {
    try {
      await createBusiness(businessData);
      Alert.alert('Success', 'Vendor profile created successfully!');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create vendor profile');
    }
  };

  const navigateToBusiness = (business: Business) => {
    router.push({
      pathname: '/business/[id]',
      params: { id: business.id }
    });
  };

  const filteredUsers = searchQuery.trim() 
    ? searchUsers(searchQuery)
    : onlineUsers;

  // Show loading while checking auth
  if (loading || !authChecked) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // If not authenticated, don't render anything (router.replace will handle navigation)
  if (!currentUser) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>UNDERGROUND</Text>
          <Text style={styles.headerSubtitle}>Welcome back, {currentUser?.fullName}</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={toggleSearch} 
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
            onPress={toggleSettings} 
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
            placeholder="Search users..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.neutral[400]}
            autoFocus
          />
        </View>
      )}

      {showSettings && (
        <View style={styles.settingsContainer}>
          <TouchableOpacity style={styles.settingsItem} onPress={handleLogout} activeOpacity={0.7}>
            <LogOut size={20} color={COLORS.error} />
            <Text style={styles.settingsItemText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {!showSearch && !showSettings && (
          <>
            <View style={styles.statsContainer}>
              <View style={styles.statCard}>
                <Users size={24} color={COLORS.primary[500]} />
                <Text style={styles.statNumber}>{onlineUsers.length}</Text>
                <Text style={styles.statLabel}>Online Users</Text>
              </View>
              <View style={styles.statCard}>
                <MessageCircle size={24} color={COLORS.secondary[500]} />
                <Text style={styles.statNumber}>{allUsers.length}</Text>
                <Text style={styles.statLabel}>Total Users</Text>
              </View>
            </View>

            {/* My Businesses Section */}
            {userBusinesses.length > 0 && (
              <View style={styles.myBusinessesSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>My Vendors</Text>
                  {canCreateBusiness && (
                    <TouchableOpacity 
                      style={styles.addButton}
                      onPress={() => setShowCreateBusinessModal(true)}
                    >
                      <Plus size={16} color={COLORS.primary[500]} />
                    </TouchableOpacity>
                  )}
                </View>
                
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.businessesScrollContent}
                >
                  {userBusinesses.map((business) => (
                    <TouchableOpacity 
                      key={business.id} 
                      style={styles.businessCard}
                      onPress={() => navigateToBusiness(business)}
                    >
                      <View style={styles.businessLogo}>
                        {business.logo ? (
                          <View style={styles.logoImage} />
                        ) : (
                          <Cannabis size={24} color={COLORS.primary[500]} />
                        )}
                      </View>
                      <Text style={styles.businessName} numberOfLines={1}>
                        {business.name}
                      </Text>
                      <Text style={styles.businessCategory} numberOfLines={1}>
                        {business.category}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Business Creation CTA */}
            {canCreateBusiness && userBusinesses.length === 0 && (
              <View style={styles.businessCTA}>
                <Cannabis size={32} color={COLORS.primary[500]} />
                <Text style={styles.businessCTATitle}>Create Your Vendor Profile</Text>
                <Text style={styles.businessCTADescription}>
                  Set up your vendor profile and connect with the community
                </Text>
                <Button
                  title="Create Vendor Profile"
                  onPress={() => setShowCreateBusinessModal(true)}
                  variant="primary"
                  size="md"
                  style={styles.businessCTAButton}
                />
              </View>
            )}

            {/* Role Access Section - Show for all users */}
            <View style={styles.roleAccessSection}>
              <View style={styles.roleAccessCard}>
                <Shield size={32} color={COLORS.primary[500]} />
                <Text style={styles.roleAccessTitle}>Privacy Protection System</Text>
                <Text style={styles.roleAccessDescription}>
                  Create custom roles, assign permissions, and manage user access levels for enhanced privacy
                </Text>
                <Button
                  title="Access Privacy Settings"
                  onPress={showRoleAccessDialog}
                  variant="primary"
                  size="md"
                  style={styles.roleAccessButton}
                />
              </View>
            </View>

            {/* Current Role Display */}
            {userRole !== 'user' && (
              <View style={styles.currentRoleSection}>
                <View style={styles.currentRoleCard}>
                  <Shield size={24} color={COLORS.success} />
                  <View style={styles.currentRoleContent}>
                    <Text style={styles.currentRoleTitle}>Current Role: {userRole.toUpperCase()}</Text>
                    <Text style={styles.currentRoleDescription}>
                      You have elevated privileges in the community
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {showSearch ? 'Search Results' : 'People Online'}
            </Text>
            {searchQuery && (
              <Text style={styles.searchResultsCount}>
                {filteredUsers.length} result{filteredUsers.length !== 1 ? 's' : ''}
              </Text>
            )}
          </View>
          
          {filteredUsers.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>
                {showSearch 
                  ? searchQuery 
                    ? 'No users found'
                    : 'Start typing to search users'
                  : 'No users online right now'
                }
              </Text>
              <Text style={styles.emptySubtext}>
                {showSearch 
                  ? 'Try a different search term'
                  : 'Check back later or invite friends to join!'
                }
              </Text>
            </View>
          ) : (
            <View style={styles.usersList}>
              {filteredUsers.map((user) => (
                <TouchableOpacity
                  key={user.username}
                  style={styles.userCard}
                  onPress={() => startChat(user.username)}
                  activeOpacity={0.7}
                >
                  <Avatar
                    source={user.avatar}
                    name={user.fullName}
                    size="md"
                    showOnlineStatus
                    isOnline={user.isOnline}
                  />
                  <View style={styles.userInfo}>
                    <Text style={styles.userName}>{user.fullName}</Text>
                    <Text style={styles.userHandle}>@{user.username}</Text>
                    {user.role && user.role !== 'user' && (
                      <Text style={styles.userRole}>Role: {user.role}</Text>
                    )}
                    {!user.isOnline && (
                      <Text style={styles.lastSeen}>
                        Last seen {formatTimeAgo(user.lastSeen)}
                      </Text>
                    )}
                  </View>
                  <View style={styles.userActions}>
                    <View style={[styles.statusDot, user.isOnline && styles.onlineStatusDot]} />
                    <MessageCircle size={20} color={COLORS.primary[500]} />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {!showSearch && !showSettings && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <View style={styles.activityCard}>
              <Text style={styles.activityText}>Welcome to UNDERGROUND! Start connecting with the community.</Text>
              <Text style={styles.activityTime}>Just now</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Custom Role Access Modal for Web */}
      {showRoleAccessModal && Platform.OS === 'web' && (
        <View style={styles.modalOverlay}>
          <View style={styles.roleAccessModal}>
            <Shield size={48} color={COLORS.primary[500]} />
            <Text style={styles.modalTitle}>Privacy Protection System</Text>
            <Text style={styles.modalMessage}>
              Access the comprehensive privacy system to create custom roles, assign permissions, and manage user access levels across the platform.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowRoleAccessModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.confirmButton]}
                onPress={() => {
                  setShowRoleAccessModal(false);
                  router.push('/(tabs)/admin');
                }}
              >
                <Text style={styles.confirmButtonText}>Open Privacy Dashboard</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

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
    backgroundColor: COLORS.neutral[900],
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[800],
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
    color: COLORS.primary[500],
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
    backgroundColor: COLORS.neutral[900],
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[800],
  },
  searchInput: {
    backgroundColor: COLORS.neutral[800],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[200],
  },
  settingsContainer: {
    backgroundColor: COLORS.neutral[900],
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[800],
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  settingsItemText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.error,
    marginLeft: SPACING.sm,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[900],
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  content: {
    padding: SPACING.md,
    backgroundColor: COLORS.neutral[50],
  },
  statsContainer: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.neutral[900],
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    marginRight: SPACING.sm,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[800],
  },
  statNumber: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginTop: SPACING.xs,
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
  },
  myBusinessesSection: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  addButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
  },
  businessesScrollContent: {
    paddingRight: SPACING.lg,
  },
  businessCard: {
    width: 100,
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  businessLogo: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.neutral[900],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.neutral[800],
  },
  logoImage: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary[900],
  },
  businessName: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[800],
    textAlign: 'center',
  },
  businessCategory: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
  },
  businessCTA: {
    backgroundColor: COLORS.neutral[900],
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    marginBottom: SPACING.lg,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[800],
  },
  businessCTATitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  businessCTADescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  businessCTAButton: {
    minWidth: 200,
  },
  roleAccessSection: {
    marginBottom: SPACING.lg,
  },
  roleAccessCard: {
    backgroundColor: COLORS.neutral[900],
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary[900],
    ...SHADOWS.sm,
  },
  roleAccessTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  roleAccessDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  roleAccessButton: {
    alignSelf: 'stretch',
  },
  currentRoleSection: {
    marginBottom: SPACING.lg,
  },
  currentRoleCard: {
    backgroundColor: COLORS.success + '10',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: COLORS.success,
  },
  currentRoleContent: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  currentRoleTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.success,
    marginBottom: SPACING.xs,
  },
  currentRoleDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  section: {
    backgroundColor: COLORS.neutral[900],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[800],
  },
  searchResultsCount: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  usersList: {
    gap: SPACING.sm,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm,
    backgroundColor: COLORS.neutral[800],
    borderRadius: BORDER_RADIUS.md,
  },
  userInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  userHandle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  userRole: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginTop: 2,
  },
  lastSeen: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginTop: 2,
  },
  userActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.neutral[400],
  },
  onlineStatusDot: {
    backgroundColor: COLORS.success,
  },
  activityCard: {
    padding: SPACING.sm,
    backgroundColor: COLORS.neutral[800],
    borderRadius: BORDER_RADIUS.md,
  },
  activityText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  activityTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  // Custom Modal Styles for Web
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  roleAccessModal: {
    backgroundColor: COLORS.neutral[900],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    margin: SPACING.lg,
    maxWidth: 400,
    width: '90%',
    alignItems: 'center',
    ...SHADOWS.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[800],
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  modalMessage: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.xl,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: COLORS.neutral[800],
  },
  confirmButton: {
    backgroundColor: COLORS.primary[500],
  },
  cancelButtonText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  confirmButtonText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.white,
  },
});