# UNDERGROUND Technical Reference

## OrbitDB Collection Architecture

### Core Data Structures

#### Users (`onx_users`)

```javascript
gun.get('onx_users').get(username).put({
  id: 'unique_user_id',
  username: 'user123',
  fullName: 'John Doe',
  avatar: 'https://example.com/avatar.jpg',
  bio: 'Cannabis enthusiast passionate about...',
  location: 'San Francisco, CA',
  interests: ['Cannabis', 'Psychedelics', 'Wellness'],
  
  // Status & Presence
  isOnline: true,
  lastSeen: '2024-01-20T15:30:00Z',
  
  // Metadata
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-20T15:30:00Z',
  
  // Privacy Settings
  isPrivate: false,
  allowMessages: true,
  showOnlineStatus: true,
  
  // Statistics
  followersCount: 150,
  followingCount: 89,
  postsCount: 45,
});
```

#### Messages (`onx_chats`)

Messages are organized by chat ID (sorted usernames joined with underscore):

```javascript
const chatId = [user1, user2].sort().join('_'); // e.g., "alice_bob"

gun.get('onx_chats').get(chatId).get(messageId).put({
  id: 'message_id',
  text: 'Hello, how are you?',
  sender: 'alice',
  senderName: 'Alice Johnson',
  timestamp: 1642694400000,
  chatId: 'alice_bob',
  
  // Message Types
  type: 'text', // text, image, file
  
  // Media (for non-text messages)
  mediaUrl: 'https://example.com/image.jpg',
  
  // Message Status
  isDelivered: true,
  isRead: false,
});
```

#### Posts (`onx_posts`)

```javascript
gun.get('onx_posts').get(postId).put({
  id: 'post_id',
  userId: 'user123',
  username: 'user123',
  fullName: 'John Doe',
  avatar: 'https://example.com/avatar.jpg',
  content: 'Just discovered a new strain! 🌿',
  
  // Media
  images: [
    'https://example.com/image1.jpg',
    'https://example.com/image2.jpg'
  ],
  
  // Engagement
  likesCount: 42,
  commentsCount: 8,
  sharesCount: 3,
  
  // Metadata
  createdAt: '2024-01-20T14:30:00Z',
  updatedAt: '2024-01-20T14:30:00Z',
  
  // Tags & Location
  tags: ['cannabis', 'strain', 'review'],
  location: 'San Francisco, CA',
});
```

#### Comments (`onx_comments`)

```javascript
gun.get('onx_comments').get(commentId).put({
  id: 'comment_id',
  postId: 'post_id',
  userId: 'user123',
  userName: 'John Doe',
  userAvatar: 'https://example.com/avatar.jpg',
  content: 'Great strain! I've tried it too.',
  
  // Engagement
  likesCount: 5,
  
  // Metadata
  timestamp: '2024-01-20T15:00:00Z',
});
```

#### Connections/Follows (`onx_connections`)

```javascript
// Following relationship
gun.get('onx_connections').get(userId).get(targetUserId).put({
  status: 'following',
  createdAt: '2024-01-15T10:00:00Z',
  isNotificationsEnabled: true,
});

// Reverse lookup for followers
gun.get('onx_followers').get(targetUserId).get(userId).put({
  status: 'follower',
  createdAt: '2024-01-15T10:00:00Z',
});
```

#### Businesses (`onx_businesses`)

```javascript
gun.get('onx_businesses').get(businessId).put({
  id: 'business_id',
  name: 'Green Leaf Dispensary',
  description: 'Premium cannabis products and accessories',
  category: 'Cannabis',
  logo: 'https://example.com/logo.jpg',
  banner: 'https://example.com/banner.jpg',
  
  // Contact Info
  website: 'https://greenleaf.example.com',
  email: 'contact@greenleaf.example.com',
  phone: '+1234567890',
  address: {
    street: '123 Main St',
    city: 'San Francisco',
    state: 'CA',
    zipCode: '94105',
    country: 'USA',
  },
  
  // Business Details
  ownerId: 'user123',
  ownerName: 'John Doe',
  businessType: 'retail',
  tags: ['dispensary', 'organic', 'edibles'],
  
  // Store Features
  isOnline: true,
  acceptsOrders: true,
  hasDelivery: true,
  
  // Statistics
  followersCount: 250,
  postsCount: 45,
  productsCount: 120,
  reviewsCount: 78,
  averageRating: 4.5,
  
  // Metadata
  createdAt: '2023-06-15T10:00:00Z',
  updatedAt: '2024-01-20T14:30:00Z',
});
```

#### Admin Roles (`onx_admin_roles`)

```javascript
gun.get('onx_admin_roles').get(username).put({
  role: 'admin', // user, vendor, moderator, admin, superadmin
  status: 'active',
  grantedAt: '2024-01-01T00:00:00Z',
  grantedBy: 'superadmin',
});
```

## API Reference

### AuthService

```typescript
// Initialize auth service
await AuthService.initialize();

// Login
const result = await AuthService.login(username, password);
if (result.success) {
  // Login successful
}

// Signup
const result = await AuthService.signup(username, password, fullName);
if (result.success) {
  // Signup successful
}

// Logout
await AuthService.logout();

// Check authentication status
const isAuthenticated = await AuthService.isAuthenticated();

// Get current user
const currentUser = await AuthService.getCurrentUser();

// Update user role
await AuthService.updateUserRole(newRole);
```

### PostsService

```typescript
// Create post
const post = await PostsService.createPost({
  userId: currentUser.username,
  username: currentUser.username,
  fullName: currentUser.fullName,
  avatar: currentUser.avatar,
  content: 'Just discovered a new strain!',
  images: ['https://example.com/image.jpg'],
  tags: ['cannabis', 'strain'],
  location: 'San Francisco, CA',
});

// Get posts
const posts = await PostsService.getPosts();

// Like post
await PostsService.likePost(postId, userId);

// Unlike post
await PostsService.unlikePost(postId, userId);

// Check if post is liked
const isLiked = await PostsService.isPostLiked(postId, userId);

// Bookmark post
await PostsService.bookmarkPost(postId, userId);

// Unbookmark post
await PostsService.unbookmarkPost(postId, userId);

// Check if post is bookmarked
const isBookmarked = await PostsService.isPostBookmarked(postId, userId);

// Delete post
await PostsService.deletePost(postId);
```

### CommentsService

```typescript
// Create comment
const comment = await CommentsService.createComment({
  postId: 'post_id',
  userId: currentUser.username,
  userName: currentUser.fullName,
  userAvatar: currentUser.avatar,
  content: 'Great post!',
});

// Get comments for a post
const comments = await CommentsService.getComments(postId);

// Update comment
await CommentsService.updateComment(commentId, {
  content: 'Updated comment',
});

// Delete comment
await CommentsService.deleteComment(commentId);

// Like comment
await CommentsService.likeComment(commentId, userId);

// Real-time comment updates
const unsubscribe = CommentsService.onCommentsUpdate(postId, (comment) => {
  // Handle new or updated comment
});
```

### BusinessService

```typescript
// Create business
const business = await BusinessService.createBusiness({
  name: 'Green Leaf Dispensary',
  description: 'Premium cannabis products',
  category: 'Cannabis',
  ownerId: currentUser.username,
  ownerName: currentUser.fullName,
});

// Get business
const business = await BusinessService.getBusiness(businessId);

// Get all businesses
const businesses = await BusinessService.getAllBusinesses();

// Get user businesses
const userBusinesses = await BusinessService.getUserBusinesses(userId);

// Get admin-owned businesses
const adminBusinesses = await BusinessService.getAdminBusinesses();

// Follow business
await BusinessService.followBusiness(businessId, userId);

// Unfollow business
await BusinessService.unfollowBusiness(businessId, userId);

// Check if following business
const isFollowing = await BusinessService.isFollowingBusiness(businessId, userId);

// Create business post
const post = await BusinessService.createBusinessPost({
  businessId: 'business_id',
  type: 'announcement',
  title: 'New Products',
  content: 'Check out our new products!',
});

// Get business posts
const posts = await BusinessService.getBusinessPosts(businessId);
```

### AdminService

```typescript
// Approve a KYC request
await AdminService.approveKyc('user123');

// Update a user's reputation score
await AdminService.setReputation('user123', 80);

// List all pending KYC submissions
const pending = await AdminService.listPendingKyc();
```

## Hook Reference

### useAuth

```typescript
const { 
  currentUser,          // Current authenticated user
  isLoading,            // Loading state
  isAuthenticated,      // Authentication status
  login,                // Login function
  signup,               // Signup function
  logout,               // Logout function
  updateRole,           // Update user role
  refresh               // Refresh auth state
} = useAuth();
```

### usePosts

```typescript
const {
  posts,                // Array of posts
  loading,              // Loading state
  error,                // Error state
  likedPostIds,         // Array of liked post IDs
  bookmarkedPostIds,    // Array of bookmarked post IDs
  createPost,           // Create post function
  updatePost,           // Update post function
  likePost,             // Like post function
  bookmarkPost,         // Bookmark post function
  deletePost,           // Delete post function
  refresh               // Refresh posts
} = usePosts();
```

### useGlobalState

```typescript
const {
  currentUser,          // Current authenticated user
  onlineUsers,          // Array of online users
  allUsers,             // Array of all users
  totalUnreadCount,     // Total unread message count
  chats,                // Array of chat info
  searchUsers,          // Search users function
  setCurrentUser,       // Set current user function
  addUser,              // Add user function
  updateChat,           // Update chat function
  getChat,              // Get chat function
  getAllChats,          // Get all chats function
  markChatAsRead,       // Mark chat as read function
  incrementUnreadCount, // Increment unread count function
  clear                 // Clear global state
} = useGlobalState();
```

### useBusiness

```typescript
const {
  business,             // Business data
  posts,                // Business posts
  reviews,              // Business reviews
  isFollowing,          // Following status
  loading,              // Loading state
  followBusiness,       // Follow business function
  createPost,           // Create business post function
  createReview,         // Create business review function
  refresh               // Refresh business data
} = useBusiness(businessId);
```

### useAdminBusinesses

```typescript
const { adminBusinesses, loading, refresh } = useAdminBusinesses();
```

## Component Reference

### UI Components

#### Avatar

```typescript
<Avatar
  source={user.avatar}
  name={user.fullName}
  size="md"
  showOnlineStatus
  isOnline={user.isOnline}
  onPress={handleAvatarPress}
/>
```
If `source` is not provided, the avatar displays the user's initials on a
randomly chosen background color that stays consistent for that user during the
current browser session.

#### Button

```typescript
<Button
  title="Follow"
  onPress={handleFollow}
  variant="primary" // primary, secondary, outline, ghost
  size="md" // sm, md, lg
  loading={isLoading}
  disabled={isDisabled}
  style={styles.customButton}
/>
```

#### Input

```typescript
<Input
  label="Username"
  value={username}
  onChangeText={setUsername}
  placeholder="Enter your username"
  error={errors.username}
  secureTextEntry={false}
/>
```

### Organism Components

#### PostCard

```typescript
<PostCard
  post={post}
  currentUsername={currentUser.username}
  onLike={() => likePost(post.id)}
  onComment={() => handlePostPress(post)}
  onBookmark={() => bookmarkPost(post.id)}
  onEdit={handleEditPost}
  onDelete={handleDeletePost}
  isBookmarked={bookmarkedPostIds.includes(post.id)}
  onUserPress={handleUserPress}
/>
```

#### UserProfileModal

```typescript
<UserProfileModal
  visible={showProfileModal}
  onClose={() => setShowProfileModal(false)}
  user={{
    username: 'user123',
    fullName: 'John Doe',
    avatar: 'https://example.com/avatar.jpg',
    role: 'user',
    isOnline: true,
    lastSeen: new Date().toISOString(),
    bio: 'Cannabis enthusiast',
    location: 'San Francisco, CA',
    joinedAt: '2023-01-01T00:00:00Z',
    interests: ['Cannabis', 'Psychedelics', 'Wellness']
  }}
/>
```

#### GlobalHeader

```typescript
<GlobalHeader
  title="UNDERGROUND"
  subtitle="Welcome back, John"
  onSearch={handleSearch}
  searchPlaceholder="Search..."
/>
```

## Utility Functions

### formatTimeAgo

```typescript
// Format a date string to a relative time
const timeAgo = formatTimeAgo('2024-01-20T15:30:00Z');
// Output: "2h ago"
```

### formatNumber

```typescript
// Format a number with K/M suffixes
const formattedNumber = formatNumber(1500);
// Output: "1.5K"
```

### generateId

```typescript
// Generate a unique ID
const id = generateId();
// Output: "1h8j2k3l4m5n6o7p"
```

### validateUsername

```typescript
// Validate a username
const isValid = validateUsername('user123');
// Output: true
```

### getInitials

```typescript
// Get initials from a name
const initials = getInitials('John Doe');
// Output: "JD"
```

## Error Handling

### Service Error Handling

```typescript
try {
  // Service operation
} catch (error) {
  console.error('Service: Error performing operation:', error);
  return { success: false, error: error.message || 'An error occurred' };
}
```

### Component Error Handling

```typescript
const [error, setError] = useState<string | null>(null);

try {
  // Component operation
} catch (error: any) {
  setError(error.message || 'An error occurred');
}

// In render
{error && (
  <View style={styles.errorContainer}>
    <Text style={styles.errorText}>{error}</Text>
  </View>
)}
```

### Global Error Handling

```typescript
// Error boundary component
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };
  
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error, errorInfo) {
    console.error('Error boundary caught an error:', error, errorInfo);
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorDisplay error={this.state.error} />;
    }
    return this.props.children;
  }
}
```

## Performance Monitoring

### Measuring Performance

```typescript
// Measure function execution time
const result = performanceMonitor.measure('operation-name', () => {
  // Operation to measure
  return someExpensiveOperation();
});

// Measure async function execution time
const result = await performanceMonitor.measureAsync('async-operation', async () => {
  // Async operation to measure
  return await someExpensiveAsyncOperation();
});
```

### Memory Usage Monitoring

```typescript
// Monitor component render count
const renderCount = useRef(0);
renderCount.current++;
console.log(`Component rendered ${renderCount.current} times`);
```

## Security Best Practices

### Input Validation

```typescript
// Validate user input
const validateInput = (input: string): boolean => {
  // Remove potentially dangerous characters
  const sanitized = input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  return sanitized === input;
};
```

### Data Encryption

```typescript
// Encrypt sensitive data
const encryptedData = await seaService.encryptSensitiveUserData(data, username);

// Decrypt sensitive data
const decryptedData = await seaService.decryptSensitiveUserData(encryptedData, username);
```

### Access Control

```typescript
// Check if user has permission
const hasPermission = (user: AuthUser, action: string): boolean => {
  const role = user.role || 'user';
  
  switch (action) {
    case 'edit_post':
      return ['user', 'moderator', 'admin', 'superadmin'].includes(role);
    case 'delete_post':
      return ['moderator', 'admin', 'superadmin'].includes(role);
    case 'manage_users':
      return ['admin', 'superadmin'].includes(role);
    case 'system_settings':
      return ['superadmin'].includes(role);
    default:
      return false;
  }
};
```

This technical reference provides a comprehensive guide to the UNDERGROUND codebase, making it easier for developers to understand and work with the system.
