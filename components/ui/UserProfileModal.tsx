import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  ScrollView,
  Alert,
  Platform
} from 'react-native';
import i18n from '@/i18n';
import {
  X, 
  MessageCircle, 
  UserX, 
  Shield, 
  Ban, 
  UserCheck, 
  Calendar, 
  MapPin, 
  Crown,
  Settings,
  Eye,
  EyeOff
} from 'lucide-react-native';
import { router } from 'expo-router';
import Avatar from './Avatar';
import Button from './Button';
import EditProfileModal from './EditProfileModal';
import { gun } from '@/services/gun';
import { encrypt as seaEncrypt } from '@/services/sea';
import { useGlobalState } from '@/hooks/useGlobalState';
import { AuthService } from '@/services/auth';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { formatTimeAgo, formatNumber } from '@/utils/helpers';
import { UserRole } from '@/types';

interface UserProfileModalProps {
  visible: boolean;
  onClose: () => void;
  user: {
    username: string;
    fullName: string;
    avatar?: string;
    role?: string;
    roleLevel?: number;
    roleCategory?: string;
    grantedAt?: string;
    grantedBy?: string;
    isOnline?: boolean;
    lastSeen?: string;
    bio?: string;
    location?: string;
    joinedAt?: string;
    interests?: string[];
  } | null;
}

interface UserStats {
  followersCount: number;
  followingCount: number;
  postsCount: number;
  communitiesCount: number;
}

interface UserStatus {
  status: 'active' | 'suspended' | 'banned';
  reason?: string;
  suspendedUntil?: string;
  actionBy?: string;
  actionAt?: string;
}

export default function UserProfileModal({ visible, onClose, user }: UserProfileModalProps) {
  const { currentUser, setCurrentUser } = useGlobalState();
  const [userStats, setUserStats] = useState<UserStats>({
    followersCount: 0,
    followingCount: 0,
    postsCount: 0,
    communitiesCount: 0,
  });
  const [userStatus, setUserStatus] = useState<UserStatus>({ status: 'active' });
  const [loading, setLoading] = useState(false);
  const [currentUserLevel, setCurrentUserLevel] = useState(1);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(user);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (user && isMounted.current) {
      setUserProfile(user);
    }
  }, [user]);

  useEffect(() => {
    if (visible && user && currentUser) {
      loadUserData();
      loadCurrentUserLevel();
      checkBlockStatus();
      checkFollowStatus();
    }
  }, [visible, user, currentUser]);

  const loadCurrentUserLevel = () => {
    if (!currentUser) return;

    gun.get('onx_admin_roles').get(currentUser.username).once((roleData) => {
      if (roleData && roleData.role && isMounted.current) {
        let level = 1;
        if (roleData.role === UserRole.SuperAdmin) level = 5;
        else if (roleData.role === UserRole.InternalAdmin) level = 4;
        else if (roleData.role === UserRole.Vendor || roleData.role === UserRole.Client) level = 3;
        else if (roleData.role.includes('team')) level = 2;
        
        setCurrentUserLevel(level);
      }
    });
  };

  const loadUserData = () => {
    if (!user) return;

    // Load user stats
    loadUserStats();
    
    // Load user status
    gun.get('onx_user_status').get(user.username).once((statusData) => {
      if (statusData && isMounted.current) {
        setUserStatus(statusData);
      } else {
        setUserStatus({ status: 'active' });
      }
    });
  };

  const loadUserStats = () => {
    if (!user) return;

    let stats = {
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      communitiesCount: 0,
    };

    // Load followers count
    gun.get('onx_followers').get(user.username).map().once((followerData, followerId) => {
      if (followerData && followerData.status === 'follower' && isMounted.current) {
        stats.followersCount++;
        setUserStats({ ...stats });
      }
    });

    // Load following count
    gun.get('onx_connections').get(user.username).map().once((connectionData, targetUserId) => {
      if (connectionData && connectionData.status === 'following' && isMounted.current) {
        stats.followingCount++;
        setUserStats({ ...stats });
      }
    });

    // Load posts count
    gun.get('onx_posts').map().once((postData, postId) => {
      if (postData && postData.userId === user.username && isMounted.current) {
        stats.postsCount++;
        setUserStats({ ...stats });
      }
    });

    // Load communities count
    gun.get('onx_community_members').map().once((communityData, communityId) => {
      if (communityData && isMounted.current) {
        gun.get('onx_community_members').get(communityId).get(user.username).once((memberData) => {
          if (memberData && memberData.role && isMounted.current) {
            stats.communitiesCount++;
            setUserStats({ ...stats });
          }
        });
      }
    });
  };

  const checkBlockStatus = () => {
    if (!user || !currentUser) return;

    gun.get('onx_blocked_users').get(currentUser.username).get(user.username).once((blockData) => {
      if (isMounted.current) {
        setIsBlocked(!!blockData);
      }
    });
  };

  const checkFollowStatus = () => {
    if (!user || !currentUser) return;

    gun.get('onx_connections').get(currentUser.username).get(user.username).once((connectionData) => {
      if (isMounted.current) {
        setIsFollowing(connectionData?.status === 'following');
      }
    });
  };

  const canPerformAction = (action: string): boolean => {
    if (!user || !currentUser) return false;
    
    // Can't perform actions on yourself
    if (user.username === currentUser.username) return false;

    // Check role hierarchy for admin actions
    if (['ban', 'suspend', 'change_role'].includes(action)) {
      const userRoleLevel = user.roleLevel || 1;
      return currentUserLevel > userRoleLevel && currentUserLevel >= 3;
    }

    // Basic actions available to all users
    if (['message', 'block', 'follow'].includes(action)) {
      return true;
    }

    return false;
  };

  const handleSendMessage = () => {
    if (!user) return;
    
    onClose();
    // Navigate to messages with this user
    router.push({
      pathname: '/(tabs)/messages',
      params: { 
        chatWith: user.username,
        openChat: 'true'
      }
    });
  };

  const handleFollow = () => {
    if (!user || !currentUser) return;

    const newFollowStatus = !isFollowing;
    
    if (newFollowStatus) {
      // Follow user
      gun.get('onx_connections').get(currentUser.username).get(user.username).put({
        status: 'following',
        createdAt: new Date().toISOString(),
        isNotificationsEnabled: true
      });
      
      // Add to followers
      gun.get('onx_followers').get(user.username).get(currentUser.username).put({
        status: 'follower',
        createdAt: new Date().toISOString()
      });
    } else {
      // Unfollow user
      gun.get('onx_connections').get(currentUser.username).get(user.username).put(null);
      gun.get('onx_followers').get(user.username).get(currentUser.username).put(null);
    }
    
    setIsFollowing(newFollowStatus);
  };

  const handleBlock = () => {
    if (!user || !currentUser) return;

    Alert.alert(
      isBlocked ? i18n.t('userProfileModal.unblockTitle') : i18n.t('userProfileModal.blockTitle'),
      isBlocked
        ? i18n.t('userProfileModal.unblockMessage', { name: user.fullName })
        : i18n.t('userProfileModal.blockMessage', { name: user.fullName }),
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: isBlocked ? i18n.t('userProfileModal.unblock') : i18n.t('userProfileModal.block'),
          style: isBlocked ? 'default' : 'destructive',
          onPress: () => {
            if (isBlocked) {
              // Unblock user
              gun.get('onx_blocked_users').get(currentUser.username).get(user.username).put(null);
              setIsBlocked(false);
            } else {
              // Block user
              gun.get('onx_blocked_users').get(currentUser.username).get(user.username).put({
                blockedAt: new Date().toISOString(),
                reason: 'user_initiated'
              });
              setIsBlocked(true);
              
              // Also unfollow if following
              if (isFollowing) {
                handleFollow();
              }
            }
          },
        },
      ]
    );
  };

  const handleSuspend = () => {
    if (!user || !currentUser) return;

    Alert.alert(
      i18n.t('userProfileModal.suspendTitle'),
      i18n.t('userProfileModal.suspendMessage', { name: user.fullName }),
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: i18n.t('userProfileModal.suspendTitle'),
          style: 'destructive',
          onPress: () => {
            const suspensionData = {
              status: 'suspended',
              reason: 'Administrative action',
              suspendedUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
              actionBy: currentUser.username,
              actionAt: new Date().toISOString()
            };

            gun.get('onx_user_status').get(user.username).put(suspensionData);
            setUserStatus(suspensionData as UserStatus);
            
            Alert.alert(
              i18n.t('general.success'),
              i18n.t('userProfileModal.suspended', { name: user.fullName })
            );
          },
        },
      ]
    );
  };

  const handleBan = () => {
    if (!user || !currentUser) return;

    Alert.alert(
      i18n.t('userProfileModal.banTitle'),
      i18n.t('userProfileModal.banMessage', { name: user.fullName }),
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: i18n.t('userProfileModal.banTitle'),
          style: 'destructive',
          onPress: () => {
            const banData = {
              status: 'banned',
              reason: 'Administrative action',
              actionBy: currentUser.username,
              actionAt: new Date().toISOString()
            };

            gun.get('onx_user_status').get(user.username).put(banData);
            setUserStatus(banData as UserStatus);
            
            Alert.alert(
              i18n.t('general.success'),
              i18n.t('userProfileModal.banned', { name: user.fullName })
            );
          },
        },
      ]
    );
  };

  const handleReactivate = () => {
    if (!user || !currentUser) return;

    Alert.alert(
      i18n.t('userProfileModal.reactivateTitle'),
      i18n.t('userProfileModal.reactivateMessage', { name: user.fullName }),
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: i18n.t('userProfileModal.reactivateTitle'),
          onPress: () => {
            const reactivationData = {
              status: 'active',
              actionBy: currentUser.username,
              actionAt: new Date().toISOString()
            };

            gun.get('onx_user_status').get(user.username).put(reactivationData);
            setUserStatus(reactivationData as UserStatus);
            
            Alert.alert(
              i18n.t('general.success'),
              i18n.t('userProfileModal.reactivated', { name: user.fullName })
            );
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return COLORS.success;
      case 'suspended': return COLORS.warning;
      case 'banned': return COLORS.error;
      default: return COLORS.neutral[500];
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <UserCheck size={16} color={COLORS.success} />;
      case 'suspended': return <EyeOff size={16} color={COLORS.warning} />;
      case 'banned': return <Ban size={16} color={COLORS.error} />;
      default: return <Eye size={16} color={COLORS.neutral[500]} />;
    }
  };

  const handleSaveProfile = async (profileData: any) => {
    if (!currentUser || !userProfile || userProfile.username !== currentUser.username || !isMounted.current) return;

    try {
      const encryptedBio = profileData.bio
        ? await seaEncrypt(profileData.bio, gun.user().is?.pub)
        : null;
      const encryptedLocation = profileData.location
        ? await seaEncrypt(profileData.location, gun.user().is?.pub)
        : null;
      const encryptedInterests = profileData.interests
        ? await seaEncrypt(
            JSON.stringify(profileData.interests),
            gun.user().is?.pub,
          )
        : null;

      const updatedData = {
        ...userProfile,
        ...profileData,
        bio: encryptedBio || null,
        location: encryptedLocation || null,
        interests: encryptedInterests || null,
        updatedAt: new Date().toISOString(),
      };

      // Save encrypted data to Gun.js
      gun.get('onx_users').get(currentUser.username).put(updatedData);

      // Update local state with decrypted data to avoid type errors
      if (isMounted.current) {
        setUserProfile({
          ...userProfile,
          ...profileData,
          updatedAt: updatedData.updatedAt,
        });
      }

      if (profileData.avatar !== currentUser.avatar) {
        const updatedUser = {
          ...currentUser,
          avatar: profileData.avatar,
          fullName: profileData.fullName,
        };
        setCurrentUser(updatedUser);
        await AuthService.updateUserProfile(updatedUser);
      }

      Alert.alert(
        i18n.t('general.success'),
        i18n.t('profileModal.updateSuccess')
      );
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

  if (!user) return null;

  const profile = userProfile || user;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>User Profile</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Profile Section */}
          <View style={styles.profileSection}>
            <Avatar
              source={profile.avatar}
              name={profile.fullName}
              size="xl"
              showOnlineStatus
              isOnline={profile.isOnline}
            />

            <Text style={styles.fullName}>{profile.fullName}</Text>
            <Text style={styles.username}>@{profile.username}</Text>

            {/* Status Badge */}
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(userStatus.status) + '20' }]}>
              {getStatusIcon(userStatus.status)}
              <Text style={[styles.statusText, { color: getStatusColor(userStatus.status) }]}>
                {userStatus.status.toUpperCase()}
              </Text>
            </View>

            {/* Role Information */}
            {profile.role && (
              <View style={styles.roleSection}>
                <Crown size={16} color={COLORS.primary[500]} />
                <Text style={styles.roleText}>
                  {profile.role} {profile.roleLevel ? `(Level ${profile.roleLevel})` : ''}
                </Text>
              </View>
            )}

            {profile.location && (
              <View style={styles.locationContainer}>
                <MapPin size={16} color={COLORS.neutral[500]} />
                <Text style={styles.location}>{profile.location}</Text>
              </View>
            )}

            <View style={styles.joinedContainer}>
              <Calendar size={16} color={COLORS.neutral[500]} />
              <Text style={styles.joinedText}>
                Joined {formatTimeAgo(profile.joinedAt || profile.grantedAt || new Date().toISOString())}
              </Text>
            </View>

            {profile.bio && (
              <Text style={styles.bio}>{profile.bio}</Text>
            )}

            {/* Stats */}
            <View style={styles.stats}>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>{formatNumber(userStats.followersCount)}</Text>
                <Text style={styles.statLabel}>Followers</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>{formatNumber(userStats.followingCount)}</Text>
                <Text style={styles.statLabel}>Following</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>{formatNumber(userStats.postsCount)}</Text>
                <Text style={styles.statLabel}>Posts</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNumber}>{formatNumber(userStats.communitiesCount)}</Text>
                <Text style={styles.statLabel}>Businesses</Text>
              </View>
            </View>

            {currentUser && userProfile?.username === currentUser.username && (
              <Button
                title="Edit Profile"
                onPress={() => setShowEditModal(true)}
                variant="outline"
                size="sm"
                style={styles.editButton}
              />
            )}

            {/* Interests */}
            {profile.interests && profile.interests.length > 0 && (
              <View style={styles.interestsSection}>
                <Text style={styles.interestsTitle}>Interests</Text>
                <View style={styles.interests}>
                  {profile.interests.map((interest, index) => (
                    <View key={index} style={styles.interestTag}>
                      <Text style={styles.interestText}>{interest}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>

          {/* Admin Information */}
          {currentUserLevel >= 3 && (
            <View style={styles.adminSection}>
              <Text style={styles.adminSectionTitle}>Admin Information</Text>
              
              <View style={styles.adminInfo}>
                <Text style={styles.adminInfoLabel}>Role granted by:</Text>
                <Text style={styles.adminInfoValue}>{profile.grantedBy || 'System'}</Text>
              </View>
              
              <View style={styles.adminInfo}>
                <Text style={styles.adminInfoLabel}>Role granted on:</Text>
                <Text style={styles.adminInfoValue}>{formatTimeAgo(profile.grantedAt || new Date().toISOString())}</Text>
              </View>

              <View style={styles.adminInfo}>
                <Text style={styles.adminInfoLabel}>Last seen:</Text>
                <Text style={styles.adminInfoValue}>
                  {profile.isOnline ? 'Online now' : formatTimeAgo(profile.lastSeen || new Date().toISOString())}
                </Text>
              </View>

              {userStatus.status !== 'active' && (
                <>
                  <View style={styles.adminInfo}>
                    <Text style={styles.adminInfoLabel}>Status reason:</Text>
                    <Text style={styles.adminInfoValue}>{userStatus.reason || 'No reason provided'}</Text>
                  </View>
                  
                  {userStatus.actionBy && (
                    <View style={styles.adminInfo}>
                      <Text style={styles.adminInfoLabel}>Action by:</Text>
                      <Text style={styles.adminInfoValue}>{userStatus.actionBy}</Text>
                    </View>
                  )}

                  {userStatus.suspendedUntil && (
                    <View style={styles.adminInfo}>
                      <Text style={styles.adminInfoLabel}>Suspended until:</Text>
                      <Text style={styles.adminInfoValue}>{formatTimeAgo(userStatus.suspendedUntil)}</Text>
                    </View>
                  )}
                </>
              )}
            </View>
          )}
        </ScrollView>

        {/* Action Buttons */}
        <View style={styles.actionsSection}>
          {/* Basic Actions */}
          <View style={styles.basicActions}>
            {canPerformAction('message') && (
              <Button
                title="Message"
                onPress={handleSendMessage}
                variant="primary"
                size="sm"
                style={styles.actionButton}
              />
            )}
            
            {canPerformAction('follow') && (
              <Button
                title={isFollowing ? 'Unfollow' : 'Follow'}
                onPress={handleFollow}
                variant={isFollowing ? 'outline' : 'primary'}
                size="sm"
                style={styles.actionButton}
              />
            )}
            
            {canPerformAction('block') && (
              <TouchableOpacity style={styles.iconButton} onPress={handleBlock}>
                <UserX size={20} color={isBlocked ? COLORS.success : COLORS.error} />
              </TouchableOpacity>
            )}
          </View>

          {/* Admin Actions */}
          {currentUserLevel >= 3 && canPerformAction('ban') && (
            <View style={styles.adminActions}>
              {userStatus.status === 'active' && (
                <>
                  <Button
                    title="Suspend"
                    onPress={handleSuspend}
                    variant="outline"
                    size="sm"
                    style={[styles.actionButton, styles.warningButton]}
                  />
                  <Button
                    title="Ban"
                    onPress={handleBan}
                    variant="outline"
                    size="sm"
                    style={[styles.actionButton, styles.dangerButton]}
                  />
                </>
              )}
              
              {userStatus.status !== 'active' && (
                <Button
                  title="Reactivate"
                  onPress={handleReactivate}
                  variant="primary"
                  size="sm"
                  style={styles.actionButton}
                />
              )}
            </View>
          )}
        </View>

        {currentUser && userProfile?.username === currentUser.username && (
          <EditProfileModal
            visible={showEditModal}
            onClose={() => setShowEditModal(false)}
            onSave={handleSaveProfile}
            currentData={{
              fullName: userProfile.fullName || '',
              bio: userProfile.bio || '',
              location: userProfile.location || '',
              avatar: userProfile.avatar,
              interests: userProfile.interests || [],
            }}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  closeButton: {
    padding: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  profileSection: {
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  fullName: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginTop: SPACING.md,
  },
  username: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginBottom: SPACING.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.sm,
  },
  statusText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    marginLeft: SPACING.xs,
  },
  roleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  roleText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginLeft: SPACING.xs,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  location: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  joinedContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  joinedText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  bio: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.lg,
  },
  stats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[100],
    marginBottom: SPACING.lg,
  },
  stat: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textTransform: 'uppercase',
    marginTop: SPACING.xs,
  },
  interestsSection: {
    width: '100%',
  },
  interestsTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.sm,
  },
  interests: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  interestTag: {
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  interestText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
  },
  adminSection: {
    padding: SPACING.lg,
    backgroundColor: COLORS.neutral[50],
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  adminSectionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.md,
  },
  adminInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  adminInfoLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  adminInfoValue: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  actionsSection: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
  },
  basicActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  adminActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  actionButton: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  editButton: {
    alignSelf: 'stretch',
    borderColor: COLORS.primary[500],
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
  },
  warningButton: {
    borderColor: COLORS.warning,
  },
  dangerButton: {
    borderColor: COLORS.error,
  },
});