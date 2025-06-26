import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  MapPin,
  Calendar,
  LogOut,
  CreditCard as Edit,
  X,
  Settings,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Avatar from './Avatar';
import Button from './Button';
import EditProfileModal from './EditProfileModal';
import PushNotificationSettings from '@/components/organisms/Settings/PushNotificationSettings';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { encrypt as seaEncrypt, decrypt as seaDecrypt } from '@/services/sea';
import { useGlobalState } from '@/hooks/useGlobalState';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  BORDER_RADIUS,
  SHADOWS,
} from '@/utils/constants';
import { formatNumber, formatTimeAgo } from '@/utils/helpers';
import i18n from '@/i18n';

const HEADER_GRADIENT = [
  COLORS.profile[500],
  COLORS.profile[600],
  COLORS.profile[700],
];

interface ProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

interface UserStats {
  followersCount: number;
  followingCount: number;
  postsCount: number;
  communitiesCount: number;
}

export default function ProfileModal({ visible, onClose }: ProfileModalProps) {
  const isMounted = useRef(true);
  const { currentUser, setCurrentUser } = useGlobalState();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [userStats, setUserStats] = useState<UserStats>({
    followersCount: 0,
    followingCount: 0,
    postsCount: 0,
    communitiesCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [privateProfile, setPrivateProfile] = useState(false);

  useEffect(() => {
    if (visible && currentUser && isMounted.current) {
      loadUserProfile();
      loadUserStats();
    }

    return () => {
      isMounted.current = false;
    };
  }, [visible, currentUser]);

  const loadUserProfile = () => {
    if (!currentUser) return;

    gun
      .get('onx_users')
      .get(currentUser.username)
      .on(async (userData) => {
        if (userData && isMounted.current) {
          let bio = userData.bio;
          let location = userData.location;
          let interests: any = userData.interests;

          if (bio) {
            try {
              const decrypted = await seaDecrypt(bio, gun.user().is?.pub);
              bio = typeof decrypted === 'string' ? decrypted : bio;
            } catch {}
          }

          if (location) {
            try {
              const decrypted = await seaDecrypt(location, gun.user().is?.pub);
              location = typeof decrypted === 'string' ? decrypted : location;
            } catch {}
          }

          if (interests) {
            try {
              const decrypted = await seaDecrypt(interests, gun.user().is?.pub);
              if (typeof decrypted === 'string') {
                try {
                  interests = JSON.parse(decrypted);
                } catch {
                  interests = [];
                }
              }
            } catch {}
          }

          setUserProfile({
            ...userData,
            bio,
            location,
            interests,
            joinedAt: userData.createdAt || new Date().toISOString(),
          });

          setPrivateProfile(userData.isPrivate === true);
        }
        if (isMounted.current) {
          setLoading(false);
        }
      });
  };

  const loadUserStats = () => {
    if (!currentUser) return;

    let stats = {
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      communitiesCount: 0,
    };

    gun
      .get('onx_followers')
      .get(currentUser.username)
      .map()
      .once((followerData, followerId) => {
        if (
          followerData &&
          followerData.status === 'follower' &&
          isMounted.current
        ) {
          stats.followersCount++;
          setUserStats({ ...stats });
        }
      });

    gun
      .get('onx_connections')
      .get(currentUser.username)
      .map()
      .once((connectionData, targetUserId) => {
        if (
          connectionData &&
          connectionData.status === 'following' &&
          isMounted.current
        ) {
          stats.followingCount++;
          setUserStats({ ...stats });
        }
      });

    gun
      .get('onx_posts')
      .map()
      .once((postData, postId) => {
        if (
          postData &&
          postData.userId === currentUser.username &&
          isMounted.current
        ) {
          stats.postsCount++;
          setUserStats({ ...stats });
        }
      });

    gun
      .get('onx_community_members')
      .map()
      .once((communityData, communityId) => {
        if (communityData && isMounted.current) {
          gun
            .get('onx_community_members')
            .get(communityId)
            .get(currentUser.username)
            .once((memberData) => {
              if (memberData && memberData.role && isMounted.current) {
                stats.communitiesCount++;
                setUserStats({ ...stats });
              }
            });
        }
      });
  };

  const handleSaveProfile = async (profileData: any) => {
    if (!currentUser || !isMounted.current) return;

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

      // Update local state with decrypted data to keep UI consistent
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
        i18n.t('profileModal.updateSuccess'),
      );
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

  const handlePrivacyToggle = (value: boolean) => {
    if (!isMounted.current) return;

    setPrivateProfile(value);
    if (currentUser) {
      gun
        .get('onx_users')
        .get(currentUser.username)
        .get('isPrivate')
        .put(value);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      i18n.t('general.logout'),
      i18n.t('profileModal.signOutConfirm'),
      [
        {
          text: i18n.t('general.cancel'),
          style: 'cancel',
        },
        {
          text: i18n.t('general.logout'),
          style: 'destructive',
          onPress: async () => {
            try {
              await AuthService.logout();
              router.replace('/(auth)/login');
            } catch (error) {
              console.error('Error logging out:', error);
            }
          },
        },
      ],
    );
  };

  const handleSettingsPress = () => {
    Alert.alert(
      i18n.t('profileModal.account'),
      i18n.t('profileModal.selectOption'),
      [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: i18n.t('general.logout'),
          style: 'destructive',
          onPress: handleLogout,
        },
      ],
    );
  };

  const handleClose = () => {
    if (isMounted.current) {
      onClose();
    }
  };

  if (!visible) return null;

  if (loading || !userProfile) {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleClose}
      >
        <SafeAreaView style={styles.container}>
          <LinearGradient colors={HEADER_GRADIENT} style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <X size={24} color={COLORS.neutral[900]} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {i18n.t('profileModal.profile')}
            </Text>
            <TouchableOpacity
              onPress={handleSettingsPress}
              style={styles.settingsButton}
            >
              <Settings size={20} color={COLORS.neutral[900]} />
            </TouchableOpacity>
          </LinearGradient>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>
              {i18n.t('profileModal.loadingProfile')}
            </Text>
          </View>
        </SafeAreaView>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={HEADER_GRADIENT} style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <X size={24} color={COLORS.neutral[900]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {i18n.t('profileModal.profile')}
          </Text>
          <TouchableOpacity
            onPress={handleSettingsPress}
            style={styles.settingsButton}
          >
            <Settings size={20} color={COLORS.neutral[900]} />
          </TouchableOpacity>
        </LinearGradient>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={HEADER_GRADIENT}
            style={styles.profileWrapper}
          >
            <View style={styles.profileSection}>
              <View style={styles.avatarContainer}>
                <Avatar
                  source={userProfile.avatar}
                  name={userProfile.fullName}
                  size="xl"
                />
                <TouchableOpacity
                  style={styles.editAvatarButton}
                  onPress={() => {
                    if (isMounted.current) {
                      setShowEditModal(true);
                    }
                  }}
                  activeOpacity={0.7}
                >
                  <Edit size={16} color={COLORS.white} />
                </TouchableOpacity>
              </View>

              <Text style={styles.fullName}>{userProfile.fullName}</Text>
              <Text style={styles.username}>
                @{userProfile.username || currentUser?.username}
              </Text>

              {userProfile.location && (
                <View style={styles.locationContainer}>
                  <MapPin size={16} color={COLORS.neutral[300]} />
                  <Text style={styles.location}>{userProfile.location}</Text>
                </View>
              )}

              <View style={styles.joinedContainer}>
                <Calendar size={16} color={COLORS.neutral[300]} />
                <Text style={styles.joinedText}>
                  {i18n.t('profileScreen.joined')}{' '}
                  {formatTimeAgo(userProfile.joinedAt)}
                </Text>
              </View>

              {userProfile.bio && (
                <Text style={styles.bio}>{userProfile.bio}</Text>
              )}

              <View style={styles.stats}>
                <View style={styles.stat}>
                  <Text style={styles.statNumber}>
                    {formatNumber(userStats.followersCount)}
                  </Text>
                  <Text style={styles.statLabel}>
                    {i18n.t('profileScreen.followers')}
                  </Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statNumber}>
                    {formatNumber(userStats.followingCount)}
                  </Text>
                  <Text style={styles.statLabel}>
                    {i18n.t('profileScreen.following')}
                  </Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statNumber}>
                    {formatNumber(userStats.postsCount)}
                  </Text>
                  <Text style={styles.statLabel}>
                    {i18n.t('profileScreen.posts')}
                  </Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statNumber}>
                    {formatNumber(userStats.communitiesCount)}
                  </Text>
                  <Text style={styles.statLabel}>
                    {i18n.t('profileModal.businesses')}
                  </Text>
                </View>
              </View>

              <Button
                title={i18n.t('profileModal.editProfile')}
                onPress={() => {
                  if (isMounted.current) {
                    setShowEditModal(true);
                  }
                }}
                variant="outline"
                size="md"
                style={styles.editButton}
              />
            </View>
          </LinearGradient>

          {userProfile.interests && userProfile.interests.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                {i18n.t('profileModal.interests')}
              </Text>
              <View style={styles.interests}>
                {userProfile.interests.map(
                  (interest: string, index: number) => (
                    <View key={index} style={styles.interestTag}>
                      <Text style={styles.interestText}>{interest}</Text>
                    </View>
                  ),
                )}
              </View>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {i18n.t('profileModal.settings')}
            </Text>

            <PushNotificationSettings />

            <View style={styles.settingItem}>
              <Text style={styles.settingLabel}>
                {i18n.t('profileModal.privateProfile')}
              </Text>
              <Switch
                value={privateProfile}
                onValueChange={handlePrivacyToggle}
                trackColor={{
                  false: COLORS.neutral[200],
                  true: COLORS.primary[500],
                }}
                thumbColor={COLORS.white}
              />
            </View>

            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <LogOut size={20} color={COLORS.error} />
              <Text style={styles.logoutText}>{i18n.t('general.logout')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <EditProfileModal
          visible={showEditModal}
          onClose={() => {
            if (isMounted.current) {
              setShowEditModal(false);
            }
          }}
          onSave={handleSaveProfile}
          currentData={{
            fullName: userProfile.fullName || '',
            bio: userProfile.bio || '',
            location: userProfile.location || '',
            avatar: userProfile.avatar,
            interests: userProfile.interests || [],
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.md,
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
  settingsButton: {
    padding: SPACING.sm,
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
    color: COLORS.neutral[300],
  },
  profileWrapper: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    padding: 2,
  },
  profileSection: {
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.xl,
    ...SHADOWS.md,
  },
  avatarContainer: {
    position: 'relative',
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary[500],
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.white,
  },
  fullName: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginTop: SPACING.md,
  },
  username: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginBottom: SPACING.sm,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  location: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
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
    color: COLORS.neutral[300],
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
    marginBottom: SPACING.lg,
  },
  stat: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.primary[500],
  },
  statLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    textTransform: 'uppercase',
    marginTop: SPACING.xs,
  },
  editButton: {
    alignSelf: 'stretch',
    borderColor: COLORS.primary[500],
  },
  section: {
    backgroundColor: COLORS.neutral[100],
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
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
  },
  interests: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  interestTag: {
    backgroundColor: COLORS.primary[500] + '10',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  interestText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[100],
  },
  settingLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.error + '10',
    borderRadius: BORDER_RADIUS.md,
  },
  logoutText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.error,
    marginLeft: SPACING.sm,
  },
});
