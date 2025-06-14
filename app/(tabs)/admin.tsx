import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Shield, Users, Database, Settings, UserCheck, UserX, Crown } from 'lucide-react-native';
import { router } from 'expo-router';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { StorageInfo } from '@/components/organisms/StorageInfo/StorageInfo';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';

interface AdminUser {
  username: string;
  fullName: string;
  role: string;
  status: string;
  lastSeen: string;
  isOnline: boolean;
}

export default function AdminScreen() {
  const { currentUser, allUsers } = useGlobalState();
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [userRole, setUserRole] = useState<string>('user');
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
      await loadUserRole();
      await loadAdminUsers();
    }
    setLoading(false);
  };

  const loadUserRole = async () => {
    if (!currentUser) return;

    gun.get('onx_admin_roles').get(currentUser.username).once((roleData) => {
      if (roleData && roleData.role) {
        setUserRole(roleData.role);
        console.log('Admin: Current user role:', roleData.role);
      }
    });
  };

  const loadAdminUsers = async () => {
    const adminUsersList: AdminUser[] = [];

    // Load all users with admin roles
    gun.get('onx_admin_roles').map().once((roleData, username) => {
      if (roleData && roleData.role && roleData.role !== 'user') {
        const user = allUsers.find(u => u.username === username);
        if (user) {
          adminUsersList.push({
            username,
            fullName: user.fullName,
            role: roleData.role,
            status: roleData.status || 'active',
            lastSeen: user.lastSeen,
            isOnline: user.isOnline,
          });
        }
      }
    });

    setTimeout(() => {
      setAdminUsers(adminUsersList);
    }, 1000);
  };

  const promoteUser = (username: string, newRole: string) => {
    if (!currentUser) return;

    Alert.alert(
      'Promote User',
      `Promote ${username} to ${newRole}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Promote',
          onPress: () => {
            gun.get('onx_admin_roles').get(username).put({
              role: newRole,
              status: 'active',
              grantedAt: new Date().toISOString(),
              grantedBy: currentUser.username,
            });

            Alert.alert('Success', `${username} has been promoted to ${newRole}`);
            loadAdminUsers();
          },
        },
      ]
    );
  };

  const revokeRole = (username: string) => {
    if (!currentUser) return;

    Alert.alert(
      'Revoke Role',
      `Remove admin role from ${username}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: () => {
            gun.get('onx_admin_roles').get(username).put({
              role: 'user',
              status: 'active',
              grantedAt: new Date().toISOString(),
              grantedBy: currentUser.username,
            });

            Alert.alert('Success', `Admin role revoked from ${username}`);
            loadAdminUsers();
          },
        },
      ]
    );
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'superadmin': return COLORS.error;
      case 'admin': return COLORS.primary[500];
      case 'moderator': return COLORS.secondary[500];
      default: return COLORS.neutral[500];
    }
  };

  const canManageUser = (targetRole: string) => {
    const roleHierarchy = {
      'user': 1,
      'moderator': 2,
      'admin': 3,
      'superadmin': 4,
    };

    const currentLevel = roleHierarchy[userRole as keyof typeof roleHierarchy] || 1;
    const targetLevel = roleHierarchy[targetRole as keyof typeof roleHierarchy] || 1;

    return currentLevel > targetLevel;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading admin panel...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (userRole === 'user') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.accessDeniedContainer}>
          <Shield size={64} color={COLORS.neutral[400]} />
          <Text style={styles.accessDeniedTitle}>Access Denied</Text>
          <Text style={styles.accessDeniedText}>
            You need admin privileges to access this panel.
          </Text>
          <Button
            title="Go Back"
            onPress={() => router.back()}
            variant="outline"
            style={styles.backButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Admin Panel</Text>
            <Text style={styles.headerSubtitle}>
              Role: {userRole.charAt(0).toUpperCase() + userRole.slice(1)}
            </Text>
          </View>
          <Shield size={32} color={COLORS.primary[500]} />
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Users size={24} color={COLORS.primary[500]} />
            <Text style={styles.statNumber}>{allUsers.length}</Text>
            <Text style={styles.statLabel}>Total Users</Text>
          </View>
          <View style={styles.statCard}>
            <Crown size={24} color={COLORS.secondary[500]} />
            <Text style={styles.statNumber}>{adminUsers.length}</Text>
            <Text style={styles.statLabel}>Admin Users</Text>
          </View>
          <View style={styles.statCard}>
            <UserCheck size={24} color={COLORS.success} />
            <Text style={styles.statNumber}>
              {allUsers.filter(u => u.isOnline).length}
            </Text>
            <Text style={styles.statLabel}>Online Now</Text>
          </View>
        </View>

        {/* Storage Info */}
        <StorageInfo />

        {/* Admin Users */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Admin Users</Text>
          {adminUsers.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No admin users found</Text>
            </View>
          ) : (
            adminUsers.map((user) => (
              <View key={user.username} style={styles.userCard}>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{user.fullName}</Text>
                  <Text style={styles.userHandle}>@{user.username}</Text>
                  <View style={styles.userMeta}>
                    <View style={[styles.roleBadge, { backgroundColor: getRoleColor(user.role) + '20' }]}>
                      <Text style={[styles.roleText, { color: getRoleColor(user.role) }]}>
                        {user.role.toUpperCase()}
                      </Text>
                    </View>
                    <View style={[styles.statusDot, user.isOnline && styles.onlineStatusDot]} />
                    <Text style={styles.statusText}>
                      {user.isOnline ? 'Online' : 'Offline'}
                    </Text>
                  </View>
                </View>
                
                {canManageUser(user.role) && user.username !== currentUser?.username && (
                  <View style={styles.userActions}>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => promoteUser(user.username, 'admin')}
                    >
                      <UserCheck size={16} color={COLORS.success} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => revokeRole(user.username)}
                    >
                      <UserX size={16} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActions}>
            <Button
              title="Manage Users"
              onPress={() => {/* Navigate to user management */}}
              variant="outline"
              style={styles.quickActionButton}
            />
            <Button
              title="System Settings"
              onPress={() => {/* Navigate to settings */}}
              variant="outline"
              style={styles.quickActionButton}
            />
            <Button
              title="View Logs"
              onPress={() => {/* Navigate to logs */}}
              variant="outline"
              style={styles.quickActionButton}
            />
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
  accessDeniedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  accessDeniedTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[700],
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  accessDeniedText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  backButton: {
    minWidth: 120,
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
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
  statsContainer: {
    flexDirection: 'row',
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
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
  section: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.md,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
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
  },
  roleBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  roleText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.neutral[400],
    marginRight: SPACING.xs,
  },
  onlineStatusDot: {
    backgroundColor: COLORS.success,
  },
  statusText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  userActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionButton: {
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.neutral[100],
  },
  quickActions: {
    gap: SPACING.sm,
  },
  quickActionButton: {
    alignSelf: 'stretch',
  },
});