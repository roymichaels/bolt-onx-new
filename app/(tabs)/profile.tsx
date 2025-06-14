import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Settings, MapPin, Calendar, LogOut, CreditCard as Edit, Briefcase, ChartBar as BarChart3, Users, TrendingUp } from 'lucide-react-native';
import { router } from 'expo-router';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import EditProfileModal from '@/components/ui/EditProfileModal';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatNumber, formatTimeAgo } from '@/utils/helpers';

interface UserStats {
  followersCount: number;
  followingCount: number;
  postsCount: number;
  communitiesCount: number;
}

export default function ProfileScreen() {
  const { currentUser } = useGlobalState();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [userStats, setUserStats] = useState<UserStats>({
    followersCount: 0,
    followingCount: 0,
    postsCount: 0,
    communitiesCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [privateProfile, setPrivateProfile] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadUserProfile();
      loadUserStats();
    }
  }, [currentUser]);

  const loadUserProfile = () => {
    if (!currentUser) return;

    gun.get('onx_users').get(currentUser.username).on((userData) => {
      if (userData) {
        setUserProfile({
          ...userData,
          joinedAt: userData.createdAt || new Date().toISOString(),
        });
        
        // Load preferences
        setNotificationsEnabled(userData.notificationsEnabled !== false);
        setPrivateProfile(userData.isPrivate === true);
      }
      setLoading(false);
    });
  };

  const loadUserStats = () => {
    if (!currentUser) return;

    // Load followers count
    gun.get('onx_followers').get(currentUser.username).map().once((followerData, followerId) => {
      if (followerData && followerData.status === 'follower') {
        setUserStats(prev => ({ ...prev, followersCount: prev.followersCount + 1 }));
      }
    });

    // Load following count
    gun.get('onx_connections').get(currentUser.username).map().once((connectionData, targetUserId) => {
      if (connectionData && connectionData.status === 'following') {
        setUserStats(prev => ({ ...prev, followingCount: prev.followingCount + 1 }));
      }
    });

    // Load posts count
    gun.get('onx_posts').map().once((postData, postId) => {
      if (postData && postData.userId === currentUser.username) {
        setUserStats(prev => ({ ...prev, postsCount: prev.postsCount + 1 }));
      }
    });

    // Load communities count
    gun.get('onx_community_members').map().once((communityData, communityId) => {
      if (communityData) {
        gun.get('onx_community_members').get(communityId).get(currentUser.username).once((memberData) => {
          if (memberData && memberData.role) {
            setUserStats(prev => ({ ...prev, communitiesCount: prev.communitiesCount + 1 }));
          }
        });
      }
    });
  };

  const handleSaveProfile = async (profileData: any) => {
    if (!currentUser) return;

    try {
      const updatedData = {
        ...userProfile,
        ...profileData,
        updatedAt: new Date().toISOString(),
      };

      // Update in Gun.js
      gun.get('onx_users').get(currentUser.username).put(updatedData);
      
      // Update local state
      setUserProfile(updatedData);
      
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  };

  const handleNotificationToggle = (value: boolean) => {
    setNotificationsEnabled(value);
    if (currentUser) {
      gun.get('onx_users').get(currentUser.username).get('notificationsEnabled').put(value);
    }
  };

  const handlePrivacyToggle = (value: boolean) => {
    setPrivateProfile(value);
    if (currentUser) {
      gun.get('onx_users').get(currentUser.username).get('isPrivate').put(value);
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
            try {
              await AuthService.logout();
              router.replace('/(auth)/login');
            } catch (error) {
              console.error('Error logging out:', error);
            }
          },
        },
      ]
    );
  };

  const openBusinessDashboard = () => {
    router.push('/business/dashboard');
  };

  const toggleSettings = () => {
    setShowSettings(!showSettings);
  };

  if (loading || !userProfile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.settingsButton} onPress={toggleSettings} activeOpacity={0.7}>
            <Settings size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
        </View>

        {/* Profile Info */}
        <View style={styles.profileSection}>
          <Avatar
            source={userProfile.avatar}
            name={userProfile.fullName}
            size="xl"
          />
          
          <Text style={styles.fullName}>{userProfile.fullName}</Text>
          <Text style={styles.username}>@{userProfile.username || currentUser?.username}</Text>

          {/* Business Badge */}
          {userProfile.isBusiness && (
            <View style={styles.businessBadge}>
              <Briefcase size={16} color={COLORS.primary[500]} />
              <Text style={styles.businessBadgeText}>Business Account</Text>
            </View>
          )}

          {userProfile.location && (
            <View style={styles.locationContainer}>
              <MapPin size={16} color={COLORS.neutral[500]} />
              <Text style={styles.location}>{userProfile.location}</Text>
            </View>
          )}

          <View style={styles.joinedContainer}>
            <Calendar size={16} color={COLORS.neutral[500]} />
            <Text style={styles.joinedText}>
              Joined {formatTimeAgo(userProfile.joinedAt)}
            </Text>
          </View>

          {userProfile.bio && (
            <Text style={styles.bio}>{userProfile.bio}</Text>
          )}

          {/* Business Info */}
          {userProfile.isBusiness && userProfile.businessName && (
            <View style={styles.businessInfo}>
              <Text style={styles.businessName}>{userProfile.businessName}</Text>
              {userProfile.businessDescription && (
                <Text style={styles.businessDescription}>{userProfile.businessDescription}</Text>
              )}
              {userProfile.businessCategory && (
                <Text style={styles.businessCategory}>{userProfile.businessCategory}</Text>
              )}
              {userProfile.businessWebsite && (
                <Text style={styles.businessWebsite}>{userProfile.businessWebsite}</Text>
              )}
            </View>
          )}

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
              <Text style={styles.statLabel}>Communities</Text>
            </View>
          </View>

          {/* Business Dashboard Button */}
          {userProfile.isBusiness && (
            <Button
              title="Business Dashboard"
              onPress={openBusinessDashboard}
              variant="primary"
              size="md"
              style={styles.dashboardButton}
            />
          )}

          <Button
            title="Edit Profile"
            onPress={() => setShowEditModal(true)}
            variant="outline"
            size="md"
            style={styles.editButton}
          />
        </View>

        {/* Interests */}
        {userProfile.interests && userProfile.interests.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Interests</Text>
            <View style={styles.interests}>
              {userProfile.interests.map((interest: string, index: number) => (
                <View key={index} style={styles.interestTag}>
                  <Text style={styles.interestText}>{interest}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Settings Modal */}
      <Modal
        visible={showSettings}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSettings(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={() => setShowSettings(false)}
        >
          <View style={styles.settingsModal}>
            <Text style={styles.settingsTitle}>Settings</Text>
            
            <View style={styles.settingItem}>
              <Text style={styles.settingLabel}>Push Notifications</Text>
              <Switch
                value={notificationsEnabled}
                onValueChange={handleNotificationToggle}
                trackColor={{ false: COLORS.neutral[300], true: COLORS.primary[500] }}
                thumbColor={COLORS.white}
              />
            </View>

            <View style={styles.settingItem}>
              <Text style={styles.settingLabel}>Private Profile</Text>
              <Switch
                value={privateProfile}
                onValueChange={handlePrivacyToggle}
                trackColor={{ false: COLORS.neutral[300], true: COLORS.primary[500] }}
                thumbColor={COLORS.white}
              />
            </View>

            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.7}>
              <LogOut size={20} color={COLORS.error} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Edit Profile Modal */}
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
          isBusiness: userProfile.isBusiness || false,
          businessName: userProfile.businessName || '',
          businessDescription: userProfile.businessDescription || '',
          businessCategory: userProfile.businessCategory || '',
          businessWebsite: userProfile.businessWebsite || '',
        }}
      />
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
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  settingsButton: {
    padding: SPACING.sm,
  },
  profileSection: {
    alignItems: 'center',
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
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
  businessBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.sm,
  },
  businessBadgeText: {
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
  businessInfo: {
    width: '100%',
    backgroundColor: COLORS.primary[50],
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.lg,
  },
  businessName: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.primary[700],
    marginBottom: SPACING.xs,
  },
  businessDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  businessCategory: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginBottom: SPACING.xs,
  },
  businessWebsite: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.primary[500],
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
    fontSize: FONT_SIZES.xl,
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
  dashboardButton: {
    alignSelf: 'stretch',
    marginBottom: SPACING.sm,
  },
  editButton: {
    alignSelf: 'stretch',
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
  interests: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  interestTag: {
    backgroundColor: COLORS.primary[50],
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
    color: COLORS.primary[600],
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsModal: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    margin: SPACING.lg,
    minWidth: 300,
    ...SHADOWS.lg,
  },
  settingsTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    marginBottom: SPACING.lg,
    textAlign: 'center',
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
    color: COLORS.neutral[700],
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