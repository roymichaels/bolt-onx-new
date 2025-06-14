import React, { useState, useEffect, useRef } from 'react';
import { View, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, Alert, Platform, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, Users, MessageCircle, Settings, X, LogOut, Shield, Building, Plus, Heart, MessageSquare, Repeat2, Bookmark } from 'lucide-react-native';
import { router } from 'expo-router';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useUserBusinesses } from '@/hooks/useBusiness';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import CreateBusinessModal from '@/components/organisms/CreateBusinessModal/CreateBusinessModal';
import CreatePostForm from '@/components/organisms/CreatePostForm/CreatePostForm';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo } from '@/utils/helpers';
import { Business } from '@/types/business';

// Post interface for the feed
interface Post {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  content: string;
  image?: string;
  timestamp: string;
  likes: number;
  comments: number;
  shares?: number;
  isLiked: boolean;
  isBookmarked?: boolean;
}

export default function HomeScreen() {
  const isMounted = useRef(true);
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
  const [posts, setPosts] = useState<Post[]>([]);
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [bookmarkedPosts, setBookmarkedPosts] = useState<string[]>([]);
  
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
      loadPosts();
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

  const loadPosts = () => {
    if (!currentUser || !isMounted.current) return;
    
    setLoading(true);
    
    // In a real app, this would fetch posts from Gun.js
    // For now, we'll generate dynamic posts based on users in the system
    const dynamicPosts: Post[] = [];
    
    // Create posts from online users
    onlineUsers.forEach((user, index) => {
      if (dynamicPosts.length < 10) { // Limit to 10 posts for performance
        const postContent = [
          "Just shared some thoughts on the latest developments in our community. What do you all think?",
          "Had an amazing experience at the local meetup yesterday. Met so many like-minded people!",
          "Working on something exciting. Can't wait to share it with everyone soon!",
          "Just discovered an incredible new strain that's perfect for creativity and focus.",
          "Question for the community: What's your favorite method of consumption and why?",
          "Sharing my journey with plant medicine and how it's transformed my approach to wellness.",
          "The future of natural medicine is looking brighter every day. So many exciting developments!"
        ];
        
        const randomImages = [
          "https://images.pexels.com/photos/606506/pexels-photo-606506.jpeg?auto=compress&cs=tinysrgb&w=600",
          "https://images.pexels.com/photos/6692038/pexels-photo-6692038.jpeg?auto=compress&cs=tinysrgb&w=600",
          "https://images.pexels.com/photos/7667731/pexels-photo-7667731.jpeg?auto=compress&cs=tinysrgb&w=600",
          "https://images.pexels.com/photos/1466434/pexels-photo-1466434.jpeg?auto=compress&cs=tinysrgb&w=600"
        ];
        
        // Create a post with random content
        const post: Post = {
          id: `post_${user.username}_${index}`,
          username: user.username,
          fullName: user.fullName,
          avatar: user.avatar,
          content: postContent[Math.floor(Math.random() * postContent.length)],
          image: Math.random() > 0.5 ? randomImages[Math.floor(Math.random() * randomImages.length)] : undefined,
          timestamp: new Date(Date.now() - Math.floor(Math.random() * 86400000)).toISOString(), // Random time in last 24h
          likes: Math.floor(Math.random() * 200),
          comments: Math.floor(Math.random() * 50),
          shares: Math.floor(Math.random() * 30),
          isLiked: Math.random() > 0.7,
        };
        
        dynamicPosts.push(post);
      }
    });
    
    // Add a post from the current user
    if (currentUser) {
      dynamicPosts.push({
        id: `post_${currentUser.username}_0`,
        username: currentUser.username,
        fullName: currentUser.fullName,
        avatar: currentUser.avatar,
        content: "Just joined this amazing community! Looking forward to connecting with everyone.",
        timestamp: new Date().toISOString(),
        likes: 0,
        comments: 0,
        isLiked: false,
      });
    }
    
    // Sort by timestamp (newest first)
    dynamicPosts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    
    // Initialize liked posts
    const initialLikedPosts = dynamicPosts
      .filter(post => post.isLiked)
      .map(post => post.id);
    
    if (isMounted.current) {
      setPosts(dynamicPosts);
      setLikedPosts(initialLikedPosts);
      setLoading(false);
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
    if (!isMounted.current) return;
    
    if (likedPosts.includes(postId)) {
      setLikedPosts(likedPosts.filter(id => id !== postId));
      setPosts(posts.map(post => 
        post.id === postId ? {...post, likes: post.likes - 1, isLiked: false} : post
      ));
    } else {
      setLikedPosts([...likedPosts, postId]);
      setPosts(posts.map(post => 
        post.id === postId ? {...post, likes: post.likes + 1, isLiked: true} : post
      ));
    }
  };

  const handleBookmarkPost = (postId: string) => {
    if (!isMounted.current) return;
    
    if (bookmarkedPosts.includes(postId)) {
      setBookmarkedPosts(bookmarkedPosts.filter(id => id !== postId));
    } else {
      setBookmarkedPosts([...bookmarkedPosts, postId]);
    }
  };

  const handlePostCreated = () => {
    // Reload posts after a new post is created
    loadPosts();
  };

  const renderPost = ({ item }: { item: Post }) => {
    const isLiked = likedPosts.includes(item.id) || item.isLiked;
    const isBookmarked = bookmarkedPosts.includes(item.id);
    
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
          <Text style={styles.postTime}>{formatTimeAgo(item.timestamp)}</Text>
        </View>
        
        <Text style={styles.postContent}>{item.content}</Text>
        
        {item.image && (
          <Image 
            source={{ uri: item.image }}
            style={styles.postImage}
            resizeMode="cover"
          />
        )}
        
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
            <Text style={styles.postActionText}>{item.likes}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.postAction}>
            <MessageSquare size={20} color={COLORS.neutral[300]} />
            <Text style={styles.postActionText}>{item.comments}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.postAction}>
            <Repeat2 size={20} color={COLORS.neutral[300]} />
            <Text style={styles.postActionText}>{item.shares || 0}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.postAction}
            onPress={() => handleBookmarkPost(item.id)}
          >
            <Bookmark 
              size={20} 
              color={COLORS.neutral[300]} 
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
        ListHeaderComponent={
          !showSearch && !showSettings ? (
            <>
              {/* Create Post Component */}
              <CreatePostForm onPostCreated={handlePostCreated} />
              
              {/* Stories Section */}
              <View style={styles.storiesContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <TouchableOpacity style={styles.storyItem}>
                    <View style={styles.addStoryButton}>
                      <Plus size={24} color={COLORS.primary[500]} />
                    </View>
                    <Text style={styles.storyUsername}>Add Story</Text>
                  </TouchableOpacity>
                  
                  {onlineUsers.slice(0, 10).map((user, index) => (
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
            </>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  header: {
    backgroundColor: COLORS.neutral[50],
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
    backgroundColor: COLORS.neutral[50],
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  searchInput: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  settingsContainer: {
    backgroundColor: COLORS.neutral[50],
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
    backgroundColor: COLORS.neutral[50],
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
    backgroundColor: COLORS.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    borderStyle: 'dashed',
  },
  storyUsername: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[300],
    textAlign: 'center',
  },
  myBusinessesSection: {
    marginBottom: SPACING.lg,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    backgroundColor: COLORS.neutral[50],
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
    backgroundColor: COLORS.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  businessesScrollContent: {
    paddingRight: SPACING.lg,
    paddingBottom: SPACING.md,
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
    backgroundColor: COLORS.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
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
  postCard: {
    backgroundColor: COLORS.white,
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
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  postUserHandle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  postTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  postContent: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
    lineHeight: 22,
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
});