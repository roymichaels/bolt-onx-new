import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  Alert,
  Platform,
  Modal,
  Dimensions,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  Users,
  MessageCircle,
  LogOut,
  Building,
  Plus,
  Heart,
  MessageSquare,
  Bookmark,
  Image as ImageIcon,
  MapPin,
  Smile,
  CreditCard as Edit2,
  MoveVertical as MoreVertical,
  Trash2,
} from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useUserBusinesses } from '@/hooks/useBusiness';
import { usePosts } from '@/hooks/usePosts';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import CreateBusinessModal from '@/components/organisms/CreateBusinessModal/CreateBusinessModal';
import CreatePostModal from '@/components/organisms/CreatePostModal/CreatePostModal';
import PostDetail from '@/components/organisms/PostDetail/PostDetail';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import StoriesList from '@/components/organisms/StoriesList/StoriesList';
import SliderBanner from '@/components/organisms/SliderBanner';
import PostCard from '@/components/ui/PostCard';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  BORDER_RADIUS,
  SHADOWS,
  MOCK_INTERESTS,
} from '@/utils/constants';
import {
  formatTimeAgo,
  formatNumber,
  generateId,
  isAdminOrAbove,
} from '@/utils/helpers';
import i18n from '@/i18n';
import { seaService } from '@/services/sea';
import { Business } from '@/types/business';
import { eventEmitter } from '@/utils';
import { Post } from '@/types';

const { width } = Dimensions.get('window');
const MAX_POST_WIDTH =
  Platform.OS === 'web' ? Math.min(600, width * 0.9) : width; // Full width on mobile, 90% on web up to 600px

const SLIDER_IMAGES = [
  'https://images.pexels.com/photos/918327/pexels-photo-918327.jpeg',
  'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg',
  'https://images.pexels.com/photos/3186654/pexels-photo-3186654.jpeg',
];

export default function HomeScreen() {
  const isMounted = useRef(true);
  const { currentUser, allUsers } = useGlobalState();
  const { userBusinesses, createBusiness } = useUserBusinesses();
  const {
    posts,
    loading: postsLoading,
    likedPostIds,
    bookmarkedPostIds,
    createPost,
    updatePost,
    likePost,
    bookmarkPost,
    deletePost,
    refresh: refreshPosts,
  } = usePosts();

  const userRole = currentUser?.role || 'user';

  const [searchQuery, setSearchQuery] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [showCreateBusinessModal, setShowCreateBusinessModal] = useState(false);
  const [canCreateBusiness, setCanCreateBusiness] = useState(false);
  const [canCreatePost, setCanCreatePost] = useState(false);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [showEditPostModal, setShowEditPostModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [showPostDetail, setShowPostDetail] = useState(false);

  useEffect(() => {
    checkAuthAndLoadData();

    // Cleanup on unmount
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (currentUser && authChecked && isMounted.current) {
      refreshPosts();
    }
  }, [currentUser, authChecked]);

  useEffect(() => {
    if (isMounted.current) {
      setCanCreateBusiness(
        userRole === 'vendor_role' ||
          userRole.includes('vendor') ||
          isAdminOrAbove(userRole)
      );
      setCanCreatePost(isAdminOrAbove(userRole));
    }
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
        if (isMounted.current) {
          setAuthChecked(true);
          setLoading(false);
        }
        return;
      }

      const user = await AuthService.getCurrentUser();
      console.log('Home: Current user:', user?.username);

      if (!user) {
        console.log('Home: No user found, redirecting to login');
        router.replace('/(auth)/login');
        if (isMounted.current) {
          setAuthChecked(true);
          setLoading(false);
        }
        return;
      }

      if (isMounted.current) {
        setAuthChecked(true);
        setLoading(false);
      }
      console.log('Home: Auth check complete, user authenticated');
    } catch (error) {
      console.error('Home: Error checking auth:', error);
      if (isMounted.current) {
        setAuthChecked(true);
        setLoading(false);
      }
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      i18n.t('homeScreen.signOut'),
      i18n.t('homeScreen.signOutConfirm'),
      [
        {
          text: i18n.t('general.cancel'),
          style: 'cancel',
        },
        {
          text: i18n.t('homeScreen.signOut'),
          style: 'destructive',
          onPress: async () => {
            console.log('Home: Logging out...');
            if (isMounted.current) {
              setLoading(true);
            }

            await AuthService.logout();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  const toggleSettings = () => {
    if (!isMounted.current) return;

    setShowSettings(!showSettings);
  };

  const handleCreateBusiness = async (businessData: Partial<Business>) => {
    if (!currentUser || !isMounted.current) return;

    try {
      await createBusiness(businessData);
      Alert.alert(
        i18n.t('general.success'),
        i18n.t('homeScreen.vendorCreated')
      );
    } catch (error: any) {
      Alert.alert(
        i18n.t('general.error'),
        error.message || i18n.t('homeScreen.vendorCreateFailed')
      );
    }
  };

  const handleBecomeVendor = async () => {
    if (!currentUser || !isMounted.current) return;

    try {
      await AuthService.becomeVendor();
      AuthService.updateUserRole('vendor_role');
      setCanCreateBusiness(true);
      Alert.alert(
        i18n.t('general.success'),
        i18n.t('homeScreen.upgradeSuccess')
      );
    } catch (error: any) {
      Alert.alert(
        i18n.t('general.error'),
        error.message || i18n.t('homeScreen.upgradeError')
      );
    }
  };

  const navigateToBusiness = (business: Business) => {
    router.push({
      pathname: '/[username]',
      params: { username: business.id },
    });
  };

  const handleLikePost = (postId: string) => {
    if (!isMounted.current || !currentUser) return;
    likePost(postId);
  };

  const handleBookmarkPost = (postId: string) => {
    if (!isMounted.current || !currentUser) return;
    bookmarkPost(postId);
  };

  const handleEditPost = (post: Post) => {
    if (!isMounted.current || !currentUser) return;

    setSelectedPost(post);
    setShowEditPostModal(true);
  };

  const handleDeletePost = (postId: string) => {
    if (!isMounted.current || !currentUser) return;
    deletePost(postId);
  };

  const handlePostPress = (post: Post) => {
    setSelectedPost(post);
    setShowPostDetail(true);
  };

  const handleUserPress = (username: string) => {
    if (
      userRole !== 'vendor_role' &&
      !userRole.includes('vendor') &&
      !isAdminOrAbove(userRole)
    ) {
      return;
    }
    // Find the user in allUsers
    const user = allUsers.find((u) => u.username === username);

    if (user) {
      eventEmitter.emit('openProfileModal', {
        username: user.username,
        fullName: user.fullName,
        avatar: user.avatar,
        role: user.role || 'user',
        isOnline: user.isOnline,
        lastSeen: user.lastSeen,
        joinedAt: user.joinedAt,
        interests: user.interests || ['Cannabis', 'Wellness'],
        location: user.location,
      });
    }
  };

  // Show loading while checking auth
  if (loading || !authChecked) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>{i18n.t('general.loading')}</Text>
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
      <GlobalHeader
        title={i18n.t('appName')}
        subtitle={`${i18n.t('login.welcome')}, ${currentUser?.fullName}`}
        onSearch={handleSearch}
      />

      {showSettings && (
        <View style={styles.settingsContainer}>
          <TouchableOpacity
            style={styles.settingsItem}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <LogOut size={20} color={COLORS.error} />
            <Text style={styles.settingsItemText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={posts}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            currentUsername={currentUser.username}
            currentUserRole={currentUser.role}
            onLike={handleLikePost}
            onComment={handlePostPress}
            onBookmark={handleBookmarkPost}
            onEdit={handleEditPost}
            onDelete={handleDeletePost}
            isBookmarked={
              bookmarkedPostIds && bookmarkedPostIds.includes(item.id)
            }
            onUserPress={handleUserPress}
          />
        )}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.feedContainer}
        refreshing={postsLoading}
        onRefresh={refreshPosts}
        ListHeaderComponent={
          !searchQuery ? (
            <>
              {/* Stories Section */}
              <StoriesList userRole={userRole} />

              {/* Slider Banner */}
              <SliderBanner images={SLIDER_IMAGES} />

              {/* Explore Tags */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tagsScroll}
              >
                {MOCK_INTERESTS.map((tag, idx) => (
                  <View key={idx} style={styles.tagItem}>
                    <Text style={styles.tagText}>#{tag}</Text>
                  </View>
                ))}
              </ScrollView>

              {/* My Businesses Section */}
              {userBusinesses.length > 0 && (
                <View style={styles.myBusinessesSection}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                      {i18n.t('homeScreen.myVendors')}
                    </Text>
                    {canCreateBusiness && (
                      <TouchableOpacity
                        style={styles.addButton}
                        onPress={() => {
                          if (isMounted.current) {
                            setShowCreateBusinessModal(true);
                          }
                        }}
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
                            <Building size={24} color={COLORS.primary[500]} />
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

              {/* Create Post Button */}
              {canCreatePost && (
                <TouchableOpacity
                  style={styles.createPostButton}
                  onPress={() => setShowCreatePostModal(true)}
                >
                  <View style={styles.createPostButtonContent}>
                    <Avatar
                      source={currentUser.avatar}
                      name={currentUser.fullName}
                      size="sm"
                    />
                    <Text style={styles.createPostPlaceholder}>
                      {i18n.t('homeScreen.whatsOnMind')}
                    </Text>
                  </View>
                  <Plus size={20} color={COLORS.primary[500]} />
                </TouchableOpacity>
              )}
            </>
          ) : null
        }
        ListEmptyComponent={
          !searchQuery ? (
            <View style={styles.emptyFeedContainer}>
              <Text style={styles.emptyFeedTitle}>
                {i18n.t('homeScreen.noPosts')}
              </Text>
              <Text style={styles.emptyFeedText}>
                {i18n.t('homeScreen.beFirst')}
              </Text>
              {canCreatePost && (
                <Button
                  title={i18n.t('homeScreen.createPost')}
                  onPress={() => setShowCreatePostModal(true)}
                  variant="primary"
                  style={styles.emptyFeedButton}
                />
              )}
            </View>
          ) : null
        }
      />

      {/* Create Business Modal */}
      <CreateBusinessModal
        visible={showCreateBusinessModal}
        onClose={() => {
          if (isMounted.current) {
            setShowCreateBusinessModal(false);
          }
        }}
        onCreateBusiness={handleCreateBusiness}
      />

      {/* Create Post Modal */}
      <CreatePostModal
        visible={showCreatePostModal}
        onClose={() => setShowCreatePostModal(false)}
        onPostCreated={() => {
          refreshPosts();
        }}
      />

      {/* Edit Post Modal */}
      <CreatePostModal
        visible={showEditPostModal}
        onClose={() => {
          setShowEditPostModal(false);
          setSelectedPost(null);
        }}
        onPostCreated={() => {
          refreshPosts();
          setSelectedPost(null);
        }}
        editMode={true}
        postToEdit={selectedPost}
      />

      {/* Post Detail Modal */}
      {selectedPost && (
        <PostDetail
          post={selectedPost}
          visible={showPostDetail}
          onClose={() => setShowPostDetail(false)}
          onLike={handleLikePost}
          onBookmark={handleBookmarkPost}
          onEdit={handleEditPost}
          onDelete={handleDeletePost}
          isBookmarked={
            bookmarkedPostIds && bookmarkedPostIds.includes(selectedPost.id)
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  settingsContainer: {
    backgroundColor: COLORS.neutral[100],
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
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
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  feedContainer: {
    paddingBottom: SPACING.xxl,
    width: '100%',
  },
  myBusinessesSection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    width: '100%',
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
    color: COLORS.neutral[600],
  },
  addButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.neutral[200],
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
    backgroundColor: COLORS.neutral[200],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  logoImage: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary[100],
  },
  businessName: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    textAlign: 'center',
  },
  businessCategory: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    textAlign: 'center',
  },
  createPostButton: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    width: Platform.OS === 'web' ? '90%' : '92%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  createPostButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  createPostPlaceholder: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginLeft: SPACING.md,
  },
  emptyFeedContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.neutral[100],
    margin: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    width: '90%',
    maxWidth: MAX_POST_WIDTH,
    alignSelf: 'center',
  },
  emptyFeedTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
  },
  emptyFeedText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  emptyFeedButton: {
    minWidth: 150,
  },
  tagsScroll: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  tagItem: {
    backgroundColor: COLORS.neutral[200],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  tagText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  becomeVendorSection: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    margin: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  becomeVendorText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginVertical: SPACING.sm,
  },
  becomeVendorButton: {
    alignSelf: 'flex-start',
  },
});
