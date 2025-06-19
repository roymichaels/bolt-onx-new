import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, MessageCircle, Calendar, MapPin, UserPlus, UserCheck } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { AuthUser } from '@/types';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';
import FrostedCard from '@/components/ui/FrostedCard';
import PostCard from '@/components/ui/PostCard';
import ProductCard from '@/components/organisms/ProductCard/ProductCard';
import { useUserPosts } from '@/hooks/useUserPosts';
import { useUserBusinessProducts } from '@/hooks/useUserBusinessProducts';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo, formatNumber } from '@/utils/helpers';
import i18n from '@/i18n';

interface UserProfile {
  username: string;
  fullName: string;
  avatar?: string;
  bio?: string;
  interests: string[];
  location?: string;
  isOnline: boolean;
  lastSeen: string;
  joinedAt: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
}

export default function UserProfileScreen() {
  const isMounted = useRef(true);
  const { username } = useLocalSearchParams<{ username: string }>();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const { posts: userPosts, loading: postsLoading, refresh: refreshPosts } = useUserPosts(username);
  const { products: userProducts, loading: productsLoading, refresh: refreshProducts } = useUserBusinessProducts(username);

  useEffect(() => {
    checkAuthAndLoadProfile();

    return () => {
      isMounted.current = false;
    };
  }, [username]);

  const checkAuthAndLoadProfile = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
    
    const user = await AuthService.getCurrentUser();
    if (isMounted.current) {
      setCurrentUser(user);
    }
    
    if (user && username && isMounted.current) {
      loadUserProfile();
      checkFollowStatus();
    }
  };

  const loadUserProfile = () => {
    if (!username) return;

    gun.get('onx_users').get(username).once((userData) => {
      if (userData && isMounted.current) {
        setUserProfile({
          username,
          fullName: userData.fullName || username,
          avatar: userData.avatar,
          bio: userData.bio || `Hello! I'm ${userData.fullName || username}. Nice to meet you!`,
          interests: userData.interests || ['Technology', 'Design'],
          location: userData.location || 'Earth',
          isOnline: userData.isOnline || false,
          lastSeen: userData.lastSeen || new Date().toISOString(),
          joinedAt: userData.createdAt || new Date().toISOString(),
          followersCount: userData.followersCount || 0,
          followingCount: userData.followingCount || 0,
          postsCount: userData.postsCount || 0,
        });
      }
      if (isMounted.current) {
        setLoading(false);
      }
    });
  };

  const checkFollowStatus = () => {
    if (!currentUser || !username) return;

    gun.get('onx_connections').get(currentUser.username).get(username).once((connectionData) => {
      if (isMounted.current) {
        setIsFollowing(connectionData?.status === 'following');
      }
    });
  };

  const handleFollow = () => {
    if (!currentUser || !username || !isMounted.current) return;

    const newFollowStatus = !isFollowing;
    
    if (newFollowStatus) {
      // Follow user
      gun.get('onx_connections').get(currentUser.username).get(username).put({
        status: 'following',
        createdAt: new Date().toISOString(),
        isNotificationsEnabled: true
      });
      
      // Add to followers
      gun.get('onx_followers').get(username).get(currentUser.username).put({
        status: 'follower',
        createdAt: new Date().toISOString()
      });
    } else {
      // Unfollow user
      gun.get('onx_connections').get(currentUser.username).get(username).put(null);
      gun.get('onx_followers').get(username).get(currentUser.username).put(null);
    }
    
    setIsFollowing(newFollowStatus);
  };

  const startChat = () => {
    if (!username) return;
    
    router.push({
      pathname: '/(tabs)/messages',
      params: { chatWith: username }
    });
  };

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(tabs)/discovery');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <IconButton
            icon={<ArrowLeft size={24} color={COLORS.neutral[600]} />}
            onPress={goBack}
            style={styles.backButton}
            variant="ghost"
          />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!userProfile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <IconButton
            icon={<ArrowLeft size={24} color={COLORS.neutral[600]} />}
            onPress={goBack}
            style={styles.backButton}
            variant="ghost"
          />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>User not found</Text>
          <Button title={i18n.t('general.back')} onPress={goBack} variant="outline" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon={<ArrowLeft size={24} color={COLORS.neutral[600]} />}
          onPress={goBack}
          style={styles.backButton}
          variant="ghost"
        />
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Info */}
        <FrostedCard style={styles.profileSection}>
          <Avatar
            source={userProfile.avatar}
            name={userProfile.fullName}
            size="xl"
            showOnlineStatus
            isOnline={userProfile.isOnline}
          />
          
          <Text style={styles.fullName}>{userProfile.fullName}</Text>
          <Text style={styles.username}>@{userProfile.username}</Text>

          <View style={styles.statusContainer}>
            <Text style={[styles.status, userProfile.isOnline && styles.onlineStatus]}>
              {userProfile.isOnline ? 'Online' : `Last seen ${formatTimeAgo(userProfile.lastSeen)}`}
            </Text>
          </View>

          {userProfile.location && (
            <View style={styles.locationContainer}>
              <MapPin size={16} color={COLORS.neutral[500]} />
              <Text style={styles.location}>{userProfile.location}</Text>
            </View>
          )}

          <View style={styles.joinedContainer}>
            <Calendar size={16} color={COLORS.neutral[500]} />
            <Text style={styles.joinedText}>
              {i18n.t('profileScreen.joined')} {formatTimeAgo(userProfile.joinedAt)}
            </Text>
          </View>

          {userProfile.bio && (
            <Text style={styles.bio}>{userProfile.bio}</Text>
          )}

          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{formatNumber(userProfile.followersCount)}</Text>
              <Text style={styles.statLabel}>{i18n.t('profileScreen.followers')}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{formatNumber(userProfile.followingCount)}</Text>
              <Text style={styles.statLabel}>{i18n.t('profileScreen.following')}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{formatNumber(userProfile.postsCount)}</Text>
              <Text style={styles.statLabel}>{i18n.t('profileScreen.posts')}</Text>
            </View>
          </View>

          <View style={styles.actionButtons}>
            <Button
              title={isFollowing ? i18n.t('profileScreen.followingBtn') : i18n.t('profileScreen.follow')}
              onPress={handleFollow}
              variant={isFollowing ? "outline" : "primary"}
              size="md"
              style={styles.followButton}
            />
            <IconButton
              icon={<MessageCircle size={20} color={COLORS.white} />}
              onPress={startChat}
              style={styles.messageButton}
            />
          </View>
        </FrostedCard>

        {/* Interests */}
        {userProfile.interests.length > 0 && (
          <FrostedCard style={styles.section}>
            <Text style={styles.sectionTitle}>{i18n.t('profileScreen.interests')}</Text>
            <View style={styles.interests}>
              {userProfile.interests.map((interest, index) => (
                <View key={index} style={styles.interestTag}>
                  <Text style={styles.interestText}>{interest}</Text>
                </View>
              ))}
            </View>
          </FrostedCard>
        )}

        {/* Recent Activity */}
        <FrostedCard style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <View style={styles.activityCard}>
            <Text style={styles.activityText}>
              {userProfile.isOnline
                ? `${userProfile.fullName} is currently online`
                : `${userProfile.fullName} was last seen ${formatTimeAgo(userProfile.lastSeen)}`
              }
            </Text>
            <Text style={styles.activityTime}>
              {userProfile.isOnline ? 'Now' : formatTimeAgo(userProfile.lastSeen)}
            </Text>
          </View>
        </FrostedCard>

        {/* User Posts */}
        <FrostedCard style={styles.section}>
          <Text style={styles.sectionTitle}>Posts</Text>
          {postsLoading ? (
            <ActivityIndicator color={COLORS.primary[500]} />
          ) : userPosts.length > 0 ? (
            userPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUsername={currentUser?.username}
                currentUserRole={currentUser?.role}
                onLike={() => {}}
                onComment={() => {}}
                onBookmark={() => {}}
                isBookmarked={false}
              />
            ))
          ) : (
            <Text style={styles.emptyText}>{i18n.t('profileScreen.noPosts')}</Text>
          )}
        </FrostedCard>

        {/* User Products */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Products</Text>
          {productsLoading ? (
            <ActivityIndicator color={COLORS.primary[500]} />
          ) : userProducts.length > 0 ? (
            userProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onPress={() => router.push(`/${product.businessId}/product/${product.id}`)}
              />
            ))
          ) : (
            <Text style={styles.emptyText}>No products found</Text>
          )}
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
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: SPACING.sm,
    marginRight: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  errorText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginBottom: SPACING.lg,
  },
  profileSection: {
    alignItems: 'center',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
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
  statusContainer: {
    marginBottom: SPACING.sm,
  },
  status: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  onlineStatus: {
    color: COLORS.success,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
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
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    gap: SPACING.sm,
  },
  followButton: {
    flex: 1,
  },
  messageButton: {
    backgroundColor: COLORS.primary[500],
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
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
  activityCard: {
    padding: SPACING.sm,
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.md,
  },
  activityText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    marginBottom: SPACING.xs,
  },
  activityTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  emptyText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
  },
});