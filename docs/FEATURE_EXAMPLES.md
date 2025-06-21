# UNDERGROUND Feature Examples 🎯

Real examples of how to build features in the UNDERGROUND architecture.

## 🔔 Example 1: Notifications System

### Step 1: Define Types
```typescript
// types/notification.ts
export interface Notification {
  id: string;
  userId: string;
  type: 'message' | 'like' | 'follow' | 'comment';
  title: string;
  content: string;
  image?: string;
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
  fromUser?: {
    username: string;
    fullName: string;
    avatar?: string;
  };
}
```

### Step 2: Create Service
```typescript
// services/notifications/NotificationService.ts
export class NotificationService {
  static async createNotification(data: Partial<Notification>): Promise<Notification> {
    const notification: Notification = {
      id: generateId(),
      userId: data.userId!,
      type: data.type!,
      title: data.title!,
      content: data.content!,
      isRead: false,
      createdAt: new Date().toISOString(),
      ...data,
    };

    gun.get('onx_notifications').get(notification.userId).get(notification.id).put(notification);
    return notification;
  }

  static async getNotifications(userId: string): Promise<Notification[]> {
    return new Promise((resolve) => {
      const notifications: Notification[] = [];
      
      gun.get('onx_notifications').get(userId).map().once((notificationData, notificationId) => {
        if (notificationData) {
          notifications.push({ ...notificationData, id: notificationId });
        }
      });

      setTimeout(() => {
        resolve(notifications.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ));
      }, 500);
    });
  }

  static async markAsRead(userId: string, notificationId: string): Promise<void> {
    gun.get('onx_notifications').get(userId).get(notificationId).get('isRead').put(true);
  }

  static async markAllAsRead(userId: string): Promise<void> {
    gun.get('onx_notifications').get(userId).map().once((notificationData, notificationId) => {
      if (notificationData && !notificationData.isRead) {
        gun.get('onx_notifications').get(userId).get(notificationId).get('isRead').put(true);
      }
    });
  }
}
```

### Step 3: Build Hook
```typescript
// hooks/useNotifications.ts
export function useNotifications() {
  const { currentUser } = useGlobalState();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadNotifications();
      setupRealtimeListener();
    }
  }, [currentUser]);

  const loadNotifications = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    try {
      const userNotifications = await NotificationService.getNotifications(currentUser.username);
      setNotifications(userNotifications);
      setUnreadCount(userNotifications.filter(n => !n.isRead).length);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeListener = () => {
    if (!currentUser) return;

    gun.get('onx_notifications').get(currentUser.username).map().on((notificationData, notificationId) => {
      if (notificationData) {
        const notification = { ...notificationData, id: notificationId };
        
        setNotifications(prev => {
          const filtered = prev.filter(n => n.id !== notificationId);
          return [notification, ...filtered].sort((a, b) => 
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });

        if (!notificationData.isRead) {
          setUnreadCount(prev => prev + 1);
        }
      }
    });
  };

  const markAsRead = async (notificationId: string) => {
    if (!currentUser) return;
    
    await NotificationService.markAsRead(currentUser.username, notificationId);
    
    setNotifications(prev => 
      prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = async () => {
    if (!currentUser) return;
    
    await NotificationService.markAllAsRead(currentUser.username);
    
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    refresh: loadNotifications,
  };
}
```

### Step 4: Create Components
```typescript
// components/molecules/NotificationItem/NotificationItem.tsx
interface NotificationItemProps {
  notification: Notification;
  onPress: () => void;
  onMarkAsRead: () => void;
}

export function NotificationItem({ notification, onPress, onMarkAsRead }: NotificationItemProps) {
  return (
    <Touchable onPress={onPress} style={styles.container}>
      <View style={styles.content}>
        {notification.fromUser && (
          <Avatar
            source={notification.fromUser.avatar}
            name={notification.fromUser.fullName}
            size="sm"
          />
        )}
        
        <View style={styles.textContent}>
          <Text 
            variant="body" 
            weight={notification.isRead ? 'regular' : 'medium'}
            numberOfLines={1}
          >
            {notification.title}
          </Text>
          <Text 
            variant="caption" 
            color={COLORS.neutral[600]}
            numberOfLines={2}
          >
            {notification.content}
          </Text>
          <Text variant="label" color={COLORS.neutral[400]}>
            {formatTimeAgo(notification.createdAt)}
          </Text>
        </View>
        
        {!notification.isRead && (
          <TouchableOpacity onPress={onMarkAsRead} style={styles.markReadButton}>
            <View style={styles.unreadDot} />
          </TouchableOpacity>
        )}
      </View>
    </Touchable>
  );
}

// components/organisms/NotificationsList/NotificationsList.tsx
export function NotificationsList() {
  const { notifications, loading, markAsRead, markAllAsRead } = useNotifications();

  const handleNotificationPress = (notification: Notification) => {
    if (!notification.isRead) {
      markAsRead(notification.id);
    }
    
    if (notification.actionUrl) {
      // Navigate to the action URL
      router.push(notification.actionUrl);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="h2" weight="bold">Notifications</Text>
        {notifications.some(n => !n.isRead) && (
          <Button
            title="Mark all read"
            onPress={markAllAsRead}
            variant="ghost"
            size="sm"
          />
        )}
      </View>
      
      <FlatList
        data={notifications}
        renderItem={({ item }) => (
          <NotificationItem
            notification={item}
            onPress={() => handleNotificationPress(item)}
            onMarkAsRead={() => markAsRead(item.id)}
          />
        )}
        keyExtractor={(item) => item.id}
        refreshing={loading}
        onRefresh={() => {}}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text variant="body" color={COLORS.neutral[500]}>
              No notifications yet
            </Text>
          </View>
        }
      />
    </View>
  );
}
```

### Step 5: Add to App
```typescript
// app/(tabs)/notifications.tsx
export default function NotificationsScreen() {
  return (
    <MainTemplate>
      <NotificationsList />
    </MainTemplate>
  );
}

// Add to tab navigation
// app/(tabs)/_layout.tsx
<Tabs.Screen
  name="notifications"
  options={{
    title: 'Notifications',
    tabBarIcon: ({ size, color }) => (
      <Bell size={size} color={color} />
    ),
    tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
  }}
/>
```

## 📝 Example 2: Posts & Feed System

### Step 1: Define Types
```typescript
// types/post.ts
export interface Post {
  id: string;
  userId: string;
  content: string;
  images?: string[];
  createdAt: string;
  updatedAt?: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  visibility: 'public' | 'friends' | 'private';
  location?: {
    name: string;
    coordinates: [number, number];
  };
  hashtags: string[];
  mentions: string[];
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  content: string;
  createdAt: string;
  likesCount: number;
  isLiked: boolean;
  parentCommentId?: string;
}
```

### Step 2: Create Service
```typescript
// services/posts/PostsService.ts
export class PostsService {
  static async createPost(data: Partial<Post>): Promise<Post> {
    const post: Post = {
      id: generateId(),
      userId: data.userId!,
      content: data.content!,
      images: data.images || [],
      createdAt: new Date().toISOString(),
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      isLiked: false,
      isBookmarked: false,
      visibility: data.visibility || 'public',
      hashtags: this.extractHashtags(data.content!),
      mentions: this.extractMentions(data.content!),
      ...data,
    };

    gun.get('onx_posts').get(post.id).put(post);
    
    // Update user's post count
    gun.get('onx_users').get(post.userId).get('postsCount').once((count) => {
      gun.get('onx_users').get(post.userId).get('postsCount').put((count || 0) + 1);
    });

    return post;
  }

  static async getFeedPosts(userId: string, limit: number = 20): Promise<Post[]> {
    // Get posts from followed users + own posts
    const posts: Post[] = [];
    
    // Get following list
    gun.get('onx_connections').get(userId).map().once((connection, targetUserId) => {
      if (connection && connection.status === 'following') {
        // Get posts from this user
        gun.get('onx_posts').map().once((postData, postId) => {
          if (postData && postData.userId === targetUserId) {
            posts.push({ ...postData, id: postId });
          }
        });
      }
    });

    // Get own posts
    gun.get('onx_posts').map().once((postData, postId) => {
      if (postData && postData.userId === userId) {
        posts.push({ ...postData, id: postId });
      }
    });

    return posts
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  }

  static async likePost(postId: string, userId: string): Promise<void> {
    gun.get('onx_post_likes').get(postId).get(userId).put({
      likedAt: new Date().toISOString(),
    });

    // Update like count
    gun.get('onx_posts').get(postId).get('likesCount').once((count) => {
      gun.get('onx_posts').get(postId).get('likesCount').put((count || 0) + 1);
    });
  }

  private static extractHashtags(content: string): string[] {
    const hashtagRegex = /#(\w+)/g;
    const matches = content.match(hashtagRegex);
    return matches ? matches.map(tag => tag.slice(1)) : [];
  }

  private static extractMentions(content: string): string[] {
    const mentionRegex = /@(\w+)/g;
    const matches = content.match(mentionRegex);
    return matches ? matches.map(mention => mention.slice(1)) : [];
  }
}
```

### Step 3: Build Hook
```typescript
// hooks/usePosts.ts
export function usePosts() {
  const { currentUser } = useGlobalState();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadFeed();
    }
  }, [currentUser]);

  const loadFeed = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    try {
      const feedPosts = await PostsService.getFeedPosts(currentUser.username);
      setPosts(feedPosts);
    } catch (error) {
      console.error('Error loading feed:', error);
    } finally {
      setLoading(false);
    }
  };

  const createPost = async (content: string, images?: string[]) => {
    if (!currentUser) return;
    
    const post = await PostsService.createPost({
      userId: currentUser.username,
      content,
      images,
    });
    
    setPosts(prev => [post, ...prev]);
    return post;
  };

  const likePost = async (postId: string) => {
    if (!currentUser) return;
    
    await PostsService.likePost(postId, currentUser.username);
    
    setPosts(prev => prev.map(post => 
      post.id === postId 
        ? { ...post, isLiked: !post.isLiked, likesCount: post.isLiked ? post.likesCount - 1 : post.likesCount + 1 }
        : post
    ));
  };

  return {
    posts,
    loading,
    createPost,
    likePost,
    refresh: loadFeed,
  };
}
```

### Step 4: Create Components
```typescript
// components/organisms/PostCard/PostCard.tsx
interface PostCardProps {
  post: Post;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  onUserPress: () => void;
}

export function PostCard({ post, onLike, onComment, onShare, onUserPress }: PostCardProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.header} onPress={onUserPress}>
        <UserInfo
          username={post.userId}
          fullName={post.user?.fullName || post.userId}
          avatar={post.user?.avatar}
          subtitle={formatTimeAgo(post.createdAt)}
        />
      </TouchableOpacity>

      <Text style={styles.content}>{post.content}</Text>

      {post.images && post.images.length > 0 && (
        <ScrollView horizontal style={styles.imagesContainer}>
          {post.images.map((image, index) => (
            <Image key={index} source={{ uri: image }} style={styles.postImage} />
          ))}
        </ScrollView>
      )}

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionButton} onPress={onLike}>
          <Heart 
            size={20} 
            color={post.isLiked ? COLORS.error : COLORS.neutral[500]}
            fill={post.isLiked ? COLORS.error : 'transparent'}
          />
          <Text style={styles.actionText}>{post.likesCount}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={onComment}>
          <MessageCircle size={20} color={COLORS.neutral[500]} />
          <Text style={styles.actionText}>{post.commentsCount}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={onShare}>
          <Share size={20} color={COLORS.neutral[500]} />
          <Text style={styles.actionText}>{post.sharesCount}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// components/organisms/Feed/Feed.tsx
export function Feed() {
  const { posts, loading, likePost, refresh } = usePosts();

  return (
    <FlatList
      data={posts}
      renderItem={({ item }) => (
        <PostCard
          post={item}
          onLike={() => likePost(item.id)}
          onComment={() => {/* Navigate to comments */}}
          onShare={() => {/* Share post */}}
          onUserPress={() => {/* Navigate to profile */}}
        />
      )}
      keyExtractor={(item) => item.id}
      refreshing={loading}
      onRefresh={refresh}
      showsVerticalScrollIndicator={false}
    />
  );
}
```

## 🎯 Key Patterns You'll Notice

### 1. Consistent Structure
Every feature follows the same pattern:
- **Types** define the data structure
- **Service** handles data operations
- **Hook** manages state and business logic
- **Components** handle UI and user interaction

### 2. Real-time by Default
Gun.js automatically syncs data across all connected devices in real-time.

### 3. Composable Components
Build complex UIs by combining simple, focused components.

### 4. Type Safety
TypeScript ensures you catch errors at compile time, not runtime.

### 5. Testable Architecture
Every layer can be tested independently.

This architecture makes adding new features incredibly fast and maintainable! 🚀
