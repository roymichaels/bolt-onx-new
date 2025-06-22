import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, TextInput, Alert, Platform, Modal } from 'react-native';
import { User as UserIcon, Search, Filter, ChevronRight, ShieldCheck, Ban, EyeOff } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { gun } from '@/services/gun';
import i18n from '@/i18n';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { formatTimeAgo } from '@/utils/helpers';

interface UserManagementProps {
  onRefresh: () => void;
  filterByRole?: boolean;
}

const UserManagement = ({ onRefresh, filterByRole = false }: UserManagementProps) => {
  const isMounted = useRef(true);
  const { currentUser } = useGlobalState();
  const [users, setUsers] = useState<any[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [roleModalVisible, setRoleModalVisible] = useState(false);
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);

  useEffect(() => {
    isMounted.current = true;
    loadUsers();
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    filterUsers();
  }, [searchQuery, selectedFilter, users]);

  const loadUsers = async () => {
    if (isMounted.current) {
      setLoading(true);
    }

    try {
      const allUsers: any[] = [];
      
      gun.get('onx_users').map().once((userData, username) => {
        if (userData && username) {
          // Get user status
          gun.get('onx_user_status').get(username).once((statusData) => {
            // Get user role
            gun.get('onx_admin_roles').get(username).once((roleData) => {
              if (isMounted.current) {
                const user = {
                  username,
                  fullName: userData.fullName || username,
                  avatar: userData.avatar,
                  createdAt: userData.createdAt || new Date().toISOString(),
                  isOnline: userData.isOnline || false,
                  lastSeen: userData.lastSeen || new Date().toISOString(),
                  status: statusData?.status || 'active',
                  role: roleData?.role || 'user',
                };
                
                allUsers.push(user);
                setUsers([...allUsers]);
              }
            });
          });
        }
      });

      setTimeout(() => {
        if (isMounted.current) {
          setLoading(false);
        }
      }, 1000);
    } catch (error) {
      console.error('Error loading users:', error);
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const filterUsers = () => {
    if (!isMounted.current) return;

    let filtered = [...users];
    
    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(user => 
        user.username.toLowerCase().includes(query) ||
        user.fullName.toLowerCase().includes(query)
      );
    }
    
    // Apply status or role filter
    if (selectedFilter !== 'all') {
      if (filterByRole) {
        filtered = filtered.filter(user => user.role === selectedFilter);
      } else {
        filtered = filtered.filter(user => user.status === selectedFilter);
      }
    }
    
    setFilteredUsers(filtered);
  };

  const handleChangeRole = (username: string, currentRole: string) => {
    Alert.alert(
      i18n.t('userManagement.changeRole'),
      i18n.t('userManagement.changeRolePrompt', { username }),
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: 'User',
          onPress: () => updateUserRole(username, 'user'),
        },
        {
          text: 'Vendor',
          onPress: () => updateUserRole(username, 'vendor_role'),
        },
        {
          text: 'Admin',
          onPress: () => updateUserRole(username, 'internal_admin'),
        },
      ]
    );
  };

  const updateUserRole = (username: string, newRole: string) => {
    gun.get('onx_admin_roles').get(username).put({
      role: newRole,
      status: 'active',
      grantedAt: new Date().toISOString(),
      grantedBy: currentUser?.username,
    });
    
    Alert.alert(
      i18n.t('general.success'),
      i18n.t('userManagement.roleUpdated', { role: newRole })
    );
    loadUsers();
    onRefresh();
  };

  const handleChangeStatus = (username: string, currentStatus: string) => {
    Alert.alert(
      i18n.t('userManagement.changeStatus'),
      i18n.t('userManagement.changeStatusPrompt', { username }),
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: 'Active',
          onPress: () => updateUserStatus(username, 'active'),
        },
        {
          text: 'Suspended',
          onPress: () => updateUserStatus(username, 'suspended'),
        },
        {
          text: 'Banned',
          onPress: () => updateUserStatus(username, 'banned'),
        },
      ]
    );
  };

  const updateUserStatus = (username: string, newStatus: string) => {
    gun.get('onx_user_status').get(username).put({
      status: newStatus,
      reason: newStatus === 'active' ? '' : 'Administrative action',
      actionBy: currentUser?.username,
      actionAt: new Date().toISOString(),
      suspendedUntil: newStatus === 'suspended' ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() : null,
    });
    
    Alert.alert(
      i18n.t('general.success'),
      i18n.t('userManagement.statusUpdated', { status: newStatus })
    );
    loadUsers();
    onRefresh();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <ShieldCheck size={16} color={COLORS.success} />;
      case 'suspended':
        return <EyeOff size={16} color={COLORS.warning} />;
      case 'banned':
        return <Ban size={16} color={COLORS.error} />;
      default:
        return <ShieldCheck size={16} color={COLORS.success} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return COLORS.success;
      case 'suspended':
        return COLORS.warning;
      case 'banned':
        return COLORS.error;
      default:
        return COLORS.success;
    }
  };

  const renderUserItem = ({ item }: { item: any }) => (
    <View style={styles.userItem}>
      <View style={styles.userInfo}>
        <Avatar
          source={item.avatar}
          name={item.fullName}
          size="sm"
          showOnlineStatus
          isOnline={item.isOnline}
        />
        <View style={styles.userDetails}>
          <Text style={styles.userName}>{item.fullName}</Text>
          <Text style={styles.userUsername}>@{item.username}</Text>
          <View style={styles.userMeta}>
            <View style={[styles.userStatus, { backgroundColor: getStatusColor(item.status) + '20' }]}>
              {getStatusIcon(item.status)}
              <Text style={[styles.userStatusText, { color: getStatusColor(item.status) }]}>
                {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
              </Text>
            </View>
            <Text style={styles.userRole}>{item.role}</Text>
          </View>
        </View>
      </View>
      <View style={styles.userActions}>
        <TouchableOpacity
          style={styles.userAction}
          onPress={() => {
            if (Platform.OS === 'web') {
              setSelectedUser(item);
              setRoleModalVisible(true);
            } else {
              handleChangeRole(item.username, item.role);
            }
          }}
        >
          <Text style={styles.userActionText}>Change Role</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.userAction}
          onPress={() => {
            if (Platform.OS === 'web') {
              setSelectedUser(item);
              setStatusModalVisible(true);
            } else {
              handleChangeStatus(item.username, item.status);
            }
          }}
        >
          <Text style={styles.userActionText}>Change Status</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>User Management</Text>
        <Text style={styles.subtitle}>Manage user roles and permissions</Text>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color={COLORS.neutral[300]} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search users..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={COLORS.neutral[300]}
          />
        </View>
        <View style={styles.filterContainer}>
          {filterByRole ? (
            <>
              <TouchableOpacity
                style={[styles.filterButton, selectedFilter === 'all' && styles.activeFilter]}
                onPress={() => setSelectedFilter('all')}
              >
                <Text style={[styles.filterText, selectedFilter === 'all' && styles.activeFilterText]}>All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, selectedFilter === 'user' && styles.activeFilter]}
                onPress={() => setSelectedFilter('user')}
              >
                <Text style={[styles.filterText, selectedFilter === 'user' && styles.activeFilterText]}>Users</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, selectedFilter === 'vendor_role' && styles.activeFilter]}
                onPress={() => setSelectedFilter('vendor_role')}
              >
                <Text style={[styles.filterText, selectedFilter === 'vendor_role' && styles.activeFilterText]}>Vendors</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, selectedFilter === 'internal_admin' && styles.activeFilter]}
                onPress={() => setSelectedFilter('internal_admin')}
              >
                <Text style={[styles.filterText, selectedFilter === 'internal_admin' && styles.activeFilterText]}>Admins</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, selectedFilter === 'superadmin' && styles.activeFilter]}
                onPress={() => setSelectedFilter('superadmin')}
              >
                <Text style={[styles.filterText, selectedFilter === 'superadmin' && styles.activeFilterText]}>Superadmins</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={[styles.filterButton, selectedFilter === 'all' && styles.activeFilter]}
                onPress={() => setSelectedFilter('all')}
              >
                <Text style={[styles.filterText, selectedFilter === 'all' && styles.activeFilterText]}>All</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, selectedFilter === 'active' && styles.activeFilter]}
                onPress={() => setSelectedFilter('active')}
              >
                <Text style={[styles.filterText, selectedFilter === 'active' && styles.activeFilterText]}>Active</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, selectedFilter === 'suspended' && styles.activeFilter]}
                onPress={() => setSelectedFilter('suspended')}
              >
                <Text style={[styles.filterText, selectedFilter === 'suspended' && styles.activeFilterText]}>Suspended</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, selectedFilter === 'banned' && styles.activeFilter]}
                onPress={() => setSelectedFilter('banned')}
              >
                <Text style={[styles.filterText, selectedFilter === 'banned' && styles.activeFilterText]}>Banned</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      <View style={styles.usersList}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading users...</Text>
          </View>
        ) : filteredUsers.length > 0 ? (
          <FlatList
            data={filteredUsers}
            renderItem={renderUserItem}
            keyExtractor={(item) => item.username}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <UserIcon size={48} color={COLORS.neutral[300]} />
            <Text style={styles.emptyText}>No users found</Text>
            <Text style={styles.emptySubtext}>
              {searchQuery ? 'Try a different search term' : 'There are no users to display'}
            </Text>
          </View>
        )}
      </View>

      {Platform.OS === 'web' && selectedUser && (
        <>
          <Modal
            visible={roleModalVisible}
            transparent
            animationType="fade"
            onRequestClose={() => setRoleModalVisible(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Change User Role</Text>
                <Button title="User" onPress={() => { updateUserRole(selectedUser.username, 'user'); setRoleModalVisible(false); }} />
                <Button title="Vendor" onPress={() => { updateUserRole(selectedUser.username, 'vendor_role'); setRoleModalVisible(false); }} style={styles.modalOption} />
                <Button title="Admin" onPress={() => { updateUserRole(selectedUser.username, 'internal_admin'); setRoleModalVisible(false); }} style={styles.modalOption} />
                <Button title="Cancel" variant="outline" onPress={() => setRoleModalVisible(false)} style={styles.modalOption} />
              </View>
            </View>
          </Modal>

          <Modal
            visible={statusModalVisible}
            transparent
            animationType="fade"
            onRequestClose={() => setStatusModalVisible(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>Change User Status</Text>
                <Button title="Active" onPress={() => { updateUserStatus(selectedUser.username, 'active'); setStatusModalVisible(false); }} />
                <Button title="Suspended" onPress={() => { updateUserStatus(selectedUser.username, 'suspended'); setStatusModalVisible(false); }} style={styles.modalOption} />
                <Button title="Banned" onPress={() => { updateUserStatus(selectedUser.username, 'banned'); setStatusModalVisible(false); }} style={styles.modalOption} />
                <Button title="Cancel" variant="outline" onPress={() => setStatusModalVisible(false)} style={styles.modalOption} />
              </View>
            </View>
          </Modal>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  searchContainer: {
    marginBottom: SPACING.lg,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: Platform.OS === 'ios' ? SPACING.sm : 0,
    marginBottom: SPACING.sm,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
    paddingVertical: Platform.OS === 'ios' ? 0 : SPACING.sm,
  },
  filterContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  filterButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.neutral[100],
  },
  activeFilter: {
    backgroundColor: COLORS.primary[500],
  },
  filterText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  activeFilterText: {
    color: COLORS.white,
  },
  usersList: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  userItem: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
    paddingVertical: SPACING.md,
  },
  userInfo: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  userDetails: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  userUsername: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginBottom: SPACING.xs,
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  userStatusText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    marginLeft: SPACING.xs,
  },
  userRole: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  userActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  userAction: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.neutral[100],
    marginLeft: SPACING.sm,
  },
  userActionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    width: 300,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  modalOption: {
    marginTop: SPACING.sm,
  },
});

export default UserManagement;