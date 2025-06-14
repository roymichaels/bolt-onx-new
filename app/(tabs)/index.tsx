import React, { useState, useEffect, useRef } from 'react';
import { View, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, Alert, Platform, Image, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, Users, MessageCircle, Settings, X, LogOut, Shield, Building, Plus, Heart, MessageSquare, Repeat2, Bookmark, Image as ImageIcon, MapPin, Smile, CreditCard as Edit2, MoveVertical as MoreVertical, Trash2 } from 'lucide-react-native';
import { router } from 'expo-router';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useUserBusinesses } from '@/hooks/useBusiness';
import { usePosts } from '@/hooks/usePosts';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import CreateBusinessModal from '@/components/organisms/CreateBusinessModal/CreateBusinessModal';
import CreatePostModal from '@/components/organisms/CreatePostModal/CreatePostModal';
import PostDetail from '@/components/organisms/PostDetail/PostDetail';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo, formatNumber, generateId } from '@/utils/helpers';
import { Business } from '@/types/business';

interface Post {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  content: string;
  image?: string;
  location?: string;
  tags?: string[];
  timestamp: string;
  likes: number;
  comments: number;
  isLiked: boolean;
}

export default function HomeScreen() {
  const isMounted = useRef(true);
  const { currentUser, setCurrentUser, allUsers, searchUsers, addUser } = useGlobalState();
  const { userBusinesses, createBusiness } = useUserBusinesses();
  const { posts, loading: postsLoading, likedPostIds, bookmarkedPostIds, createPost, likePost, bookmarkPost, deletePost, refresh: refreshPosts } = usePosts();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [userRole, setUserRole] = useState<string>('user');
  const [showRoleAccessModal, setShowRoleAccessModal] = useState(false);
  const [showCreateBusinessModal, setShowCreateBusinessModal] = useState(false);
  const [canCreateBusiness, setCanCreateBusiness] = useState(false);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [showEditPostModal, setShowEditPostModal] = useState(false);
  const [showPostOptions, setShowPostOptions] = useState<string | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [showPostDetail, setShowPostDetail] = useState(false);
  
  // Use refs to prevent infinite loops
  const roleListenerRef = useRef<any>(null);
  const lastRoleRef = useRef<string>('user');

  useEffect(() => {
    checkAuthAndLoadData();
    
    // Cleanup on unmount
    return () => {
      isMounted.current = false;
      if (roleListenerRef.current) {
        roleListenerRef.current.off();
        roleListenerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (currentUser && authChecked && isMounted.current) {
      loadUsers();
      loadUserRole();
      refreshPosts();
    }
  }, [currentUser, authChecked]);

  useEffect(() => {
    // Check if user can create a business based on role
    if (isMounted.current) {
      setCanCreateBusiness(
        userRole === 'vendor_role' || 
        userRole === 'superadmin' || 
        userRole === 'internal_admin' ||
        userRole.includes('vendor') ||
        userRole.includes('admin')
      );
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

  const loadUsers = () => {
    if (!currentUser) return;

    console.log('Home: Loading users for:', currentUser.username);
    
    // Listen for all users from Gun.js with proper scoping
    gun.get('onx_users').map().on((userData, username) => {
      if (userData && username !== currentUser.username && isMounted.current) {
        const userInfo = {
          username,
          fullName: userData.fullName || username,
          avatar: userData.avatar,
          lastSeen: userData.lastSeen || new Date().toISOString(),
          isOnline: userData.isOnline || false,
          bio: userData.bio || `Hello! I'm ${userData.fullName || username}. Nice to meet you!`,
          interests: userData.interests || ['Cannabis', 'Wellness'],
          location: userData.location || 'Earth',
          joinedAt: userData.createdAt || new Date().toISOString(),
          role: userData.adminRole || 'user',
        };

        addUser(userInfo);
      }
    });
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
      
      if (roleData && roleData.role && isMounted.current) {
        const role = roleData.role;
        console.log('Home: Found existing role:', role);
        
        // Only update if role actually changed
        if (role !== lastRoleRef.current) {
          lastRoleRef.current = role;
          setUserRole(role);
          AuthService.updateUserRole(role);
        }
      } else if (isMounted.current) {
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
        if (roleData && roleData.role && roleData.role !== lastRoleRef.current && isMounted.current) {
          console.log('Home: Role updated via real-time listener:', roleData.role);
          lastRoleRef.current = roleData.role;
          setUserRole(roleData.role);
          AuthService.updateUserRole(roleData.role);
        }
      }, 500); // 500ms debounce
    });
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
            if (isMounted.current) {
              setLoading(true);
            }
            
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

  const toggleSearch = () => {
    if (!isMounted.current) return;
    
    setShowSearch(!showSearch);
    setShowSettings(false);
    if (showSearch) {
      setSearchQuery('');
    }
  };

  const toggleSettings = () => {
    if (!isMounted.current) return;
    
    setShowSettings(!showSettings);
    setShowSearch(false);
  };

  const handleCreateBusiness = async (businessData: Partial<Business>) => {
    if (!currentUser || !isMounted.current) return;
    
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
    setShowPostOptions(null);
    setShowEditPostModal(true);
  };

  const handleDeletePost = (postId: string) => {
    if (!isMounted.current || !currentUser) return;
    
    Alert.alert(
      'Delete Post',
      'Are you sure you want to delete this post? This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deletePost(postId);
            setShowPostOptions(null);
          },
        },
      ]
    );
  };

  const handlePostPress = (post: Post) => {
    setSelectedPost(post);
    setShowPostDetail(true);
  };

  const renderPost = ({ item }: { item: Post }) => {
    const isLiked = likedPostIds.includes(item.id) || item.isLiked;
    const isBookmarked = bookmarkedPostIds.includes(item.id);
    const isOwnPost = currentUser && item.username === currentUser.username;
    
    return (
      <View style={styles.postCard}>
        <View style={styles.postHeader}>
          <TouchableOpacity style={styles.postUser}>
            <Avatar 
              source={item.avatar} 
              name={item.fullName} 
              size="md" 
            />
            <View style={styles.postUserInfo}>
              <Text style={styles.postUserName}>{item.fullName}</Text>
              <Text style={styles.postUserHandle}>@{item.username}</Text>
            </View>
          </TouchableOpacity>
          
          <View style={styles.postHeaderRight}>
            <Text style={styles.postTime}>{formatTimeAgo(item.timestamp)}</Text>
            
            {isOwnPost && (
              <TouchableOpacity 
                style={styles.postOptionsButton}
                onPress={() => setShowPostOptions(showPostOptions === item.id ? null : item.id)}
              >
                <MoreVertical size={16} color={COLORS.neutral[300]} />
              </TouchableOpacity>
            )}
            
            {showPostOptions === item.id && (
              <View style={styles.postOptionsMenu}>
                <TouchableOpacity 
                  style={styles.postOptionsItem}
                  onPress={() => handleEditPost(item)}
                >
                  <Edit2 size={16} color={COLORS.primary[500]} />
                  <Text style={styles.postOptionsText}>Edit</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.postOptionsItem}
                  onPress={() => handleDeletePost(item.id)}
                >
                  <Trash2 size={16} color={COLORS.error} />
                  <Text style={[styles.postOptionsText, { color: COLORS.error }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
        
        <TouchableOpacity onPress={() => handlePostPress(item)}>
          <Text style={styles.postContent}>{item.content}</Text>
          
          {/* Location display */}
          {item.location && (
            <View style={styles.locationContainer}>
              <MapPin size={16} color={COLORS.primary[500]} />
              <Text style={styles.locationText}>{item.location}</Text>
            </View>
          )}
          
          {/* Tags display */}
          {item.tags && item.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {item.tags.map((tag, index) => (
                <View key={index} style={styles.tagItem}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}
          
          {item.image && (
            <Image 
              source={{ uri: item.image }} 
              style={styles.postImage} 
              resizeMode="cover"
            />
          )}
        </TouchableOpacity>
        
        <View style={styles.postActions}>
          <TouchableOpacity 
            style={styles.postAction}
            onPress={() => handleLikePost(item.id)}
          >
            <Heart 
              size={20} 
              color={isLiked ? COLORS.error : COLORS.neutral[300]} 
              fill={isLiked ? COLORS.error : 'transparent'}
            />
            <Text style={[styles.postActionText, isLiked && { color: COLORS.error }]}>
              {item.likes}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.postAction}
            onPress={() => handlePostPress(item)}
          >
            <MessageSquare size={20} color={COLORS.neutral[300]} />
            <Text style={styles.postActionText}>{item.comments}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.postAction}>
            <Repeat2 size={20} color={COLORS.neutral[300]} />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.postAction}
            onPress={() => handleBookmarkPost(item.id)}
          >
            <Bookmark 
              size={20} 
              color={isBookmarked ? COLORS.primary[500] : COLORS.neutral[300]} 
              fill={isBookmarked ? COLORS.primary[500] : 'transparent'}
            />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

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
              <X size={24} color={COLORS.neutral[300]} />
            ) : (
              <Search size={24} color={COLORS.neutral[300]} />
            )}
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={toggleSettings} 
            activeOpacity={0.7}
          >
            <Settings size={24} color={COLORS.neutral[300]} />
          </TouchableOpacity>
        </View>
      </View>

      {showSearch && (
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search users..."
            value={searchQuery}
            onChangeText={(text) => {
              if (isMounted.current) {
                setSearchQuery(text);
              }
            }}
            placeholderTextColor={COLORS.neutral[300]}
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

      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.feedContainer}
        refreshing={postsLoading}
        onRefresh={refreshPosts}
        ListHeaderComponent={
          !showSearch && !showSettings ? (
            <>
              {/* Stories Section */}
              <View style={styles.storiesContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <TouchableOpacity style={styles.storyItem}>
                    <View style={styles.addStoryButton}>
                      <Plus size={24} color={COLORS.primary[500]} />
                    </View>
                    <Text style={styles.storyUsername}>Add Story</Text>
                  </TouchableOpacity>
                  
                  {allUsers.filter(user => user.isOnline).slice(0, 10).map((user, index) => (
                    <TouchableOpacity key={index} style={styles.storyItem}>
                      <View style={[styles.storyAvatar, styles.storyAvatarActive]}>
                        <Avatar
                          source={user.avatar}
                          name={user.fullName}
                          size="md"
                        />
                      </View>
                      <Text style={styles.storyUsername} numberOfLines={1}>
                        {user.username}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              
              {/* My Businesses Section */}
              {userBusinesses.length > 0 && (
                <View style={styles.myBusinessesSection}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>My Vendors</Text>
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
                    What's on your mind?
                  </Text>
                </View>
                <Plus size={20} color={COLORS.primary[500]} />
              </TouchableOpacity>
            </>
          ) : null
        }
        ListEmptyComponent={
          !showSearch && !showSettings ? (
            <View style={styles.emptyFeedContainer}>
              <Text style={styles.emptyFeedTitle}>No posts yet</Text>
              <Text style={styles.emptyFeedText}>
                Be the first to share something with the community!
              </Text>
              <Button
                title="Create Post"
                onPress={() => setShowCreatePostModal(true)}
                variant="primary"
                style={styles.emptyFeedButton}
              />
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
          isBookmarked={bookmarkedPostIds.includes(selectedPost.id)}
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
  header: {
    backgroundColor: COLORS.neutral[100],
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
    color: COLORS.primary[500],
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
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
    backgroundColor: COLORS.neutral[100],
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  searchInput: {
    backgroundColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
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
  },
  storiesContainer: {
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  storyItem: {
    alignItems: 'center',
    marginHorizontal: SPACING.sm,
    width: 70,
  },
  storyAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: SPACING.xs,
    padding: 2,
  },
  storyAvatarActive: {
    borderWidth: 2,
    borderColor: COLORS.primary[500],
  },
  addStoryButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.neutral[200],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  storyUsername: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[300],
    textAlign: 'center',
  },
  myBusinessesSection: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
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
  postCard: {
    backgroundColor: COLORS.neutral[100],
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  postUser: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  postUserInfo: {
    marginLeft: SPACING.sm,
  },
  postUserName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  postUserHandle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  postHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  postTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginRight: SPACING.xs,
  },
  postOptionsButton: {
    padding: SPACING.xs,
  },
  postOptionsMenu: {
    position: 'absolute',
    top: 24,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xs,
    width: 120,
    ...SHADOWS.md,
    zIndex: 10,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  postOptionsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
  },
  postOptionsText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
  },
  postContent: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
    lineHeight: 22,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  locationText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.primary[500],
    marginLeft: SPACING.xs,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: SPACING.md,
  },
  tagItem: {
    backgroundColor: COLORS.primary[500] + '10',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  tagText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  postImage: {
    width: '100%',
    height: 300,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.md,
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
  },
  postAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  postActionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginLeft: SPACING.xs,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  createPostModal: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    width: '90%',
    maxWidth: 500,
    padding: SPACING.lg,
    ...SHADOWS.lg,
  },
  createPostHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    paddingBottom: SPACING.sm,
  },
  createPostTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  createPostCloseButton: {
    padding: SPACING.sm,
  },
  createPostUser: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  createPostUserName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
  },
  createPostInput: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    minHeight: 120,
    textAlignVertical: 'top',
    marginBottom: SPACING.md,
  },
  createPostImageInput: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
  },
  createPostActions: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  createPostAction: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  createPostActionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginLeft: SPACING.xs,
  },
  createPostButton: {
    marginTop: SPACING.sm,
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
});