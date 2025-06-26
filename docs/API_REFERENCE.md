# UNDERGROUND API Reference

## Introduction

This document provides a comprehensive reference for all services, hooks, and utilities in the UNDERGROUND application. It serves as the definitive guide for developers working with the codebase.

## Services

### AuthService

Handles user authentication, registration, and session management.

#### Methods

```typescript
// Initialize the auth service
static async initialize(): Promise<void>

// Login with username and password
static async login(username: string, password: string): Promise<ApiResponse<AuthUser>>

// Register a new user
static async signup(username: string, password: string, fullName: string): Promise<ApiResponse<AuthUser>>

// Logout the current user
static async logout(): Promise<void>

// Get the current authenticated user
static async getCurrentUser(): Promise<AuthUser | null>

// Check if a user is authenticated
static async isAuthenticated(): Promise<boolean>

// Update the user's role
static async updateUserRole(newRole: string): Promise<void>

// Update the user's profile
static async updateUserProfile(updatedUser: AuthUser): Promise<void>

// Get the user's role
static async getUserRole(): Promise<UserRole>
```

#### Usage Example

```typescript
// Login
const result = await AuthService.login('username', 'password');
if (result.success) {
  console.log('Logged in as:', result.data.username);
} else {
  console.error('Login failed:', result.error);
}

// Signup
const result = await AuthService.signup('newuser', 'password123', 'New User');
if (result.success) {
  console.log('Account created for:', result.data.username);
}

// Logout
await AuthService.logout();
```

### PostsService

Manages social posts, likes, comments, and bookmarks.

#### Methods

```typescript
// Create a new post
static async createPost(data: {
  userId: string;
  username: string;
  fullName: string;
  avatar?: string;
  content: string;
  images?: string[];
  tags?: string[];
  location?: string;
}): Promise<Post>

// Update an existing post
static async updatePost(postId: string, updates: {
  content?: string;
  images?: string[] | null;
  tags?: string[] | null;
  location?: string | null;
  visibility?: string;
}): Promise<boolean>

// Get all posts
static async getPosts(): Promise<Post[]>

// Like a post
static async likePost(postId: string, userId: string): Promise<void>

// Unlike a post
static async unlikePost(postId: string, userId: string): Promise<void>

// Check if a post is liked by a user
static async isPostLiked(postId: string, userId: string): Promise<boolean>

// Bookmark a post
static async bookmarkPost(postId: string, userId: string): Promise<void>

// Unbookmark a post
static async unbookmarkPost(postId: string, userId: string): Promise<void>

// Check if a post is bookmarked by a user
static async isPostBookmarked(postId: string, userId: string): Promise<boolean>

// Delete a post
static async deletePost(postId: string): Promise<void>
```

#### Usage Example

```typescript
// Create a post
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

// Like a post
await PostsService.likePost(postId, currentUser.username);

// Delete a post
await PostsService.deletePost(postId);
```

### CommentsService

Manages comments on posts.

#### Methods

```typescript
// Create a comment
static async createComment(commentData: Partial<Comment>): Promise<Comment>

// Get comments for a post
static async getComments(postId: string): Promise<Comment[]>

// Update a comment
static async updateComment(commentId: string, updates: Partial<Comment>): Promise<boolean>

// Delete a comment
static async deleteComment(commentId: string): Promise<boolean>

// Like a comment
static async likeComment(commentId: string, userId: string): Promise<void>

// Subscribe to comment updates
static onCommentsUpdate(postId: string, callback: (comment: Comment) => void): () => void
```

#### Usage Example

```typescript
// Create a comment
const comment = await CommentsService.createComment({
  postId: 'post_id',
  userId: currentUser.username,
  userName: currentUser.fullName,
  userAvatar: currentUser.avatar,
  content: 'Great post!',
});

// Get comments for a post
const comments = await CommentsService.getComments(postId);

// Subscribe to comment updates
const unsubscribe = CommentsService.onCommentsUpdate(postId, (comment) => {
  console.log('New or updated comment:', comment);
});

// Clean up subscription
unsubscribe();
```

### BusinessService

Manages business profiles, posts, reviews, and followers.

#### Methods

```typescript
// Create a business
static async createBusiness(businessData: Partial<Business>): Promise<Business>

// Get a business by ID
static async getBusiness(businessId: string): Promise<Business | null>

// Update a business
static async updateBusiness(businessId: string, updates: Partial<Business>): Promise<void>

// Get all businesses
static async getAllBusinesses(): Promise<Business[]>

// Get businesses owned by a user
static async getUserBusinesses(userId: string): Promise<Business[]>

// Get businesses owned by admins
static async getAdminBusinesses(): Promise<Business[]>

// Create a business post
static async createBusinessPost(postData: Partial<BusinessPost>): Promise<BusinessPost>

// Get posts for a business
static async getBusinessPosts(businessId: string): Promise<BusinessPost[]>

// Create a business review
static async createBusinessReview(reviewData: Partial<BusinessReview>): Promise<BusinessReview>

// Get reviews for a business
static async getBusinessReviews(businessId: string): Promise<BusinessReview[]>

// Follow a business
static async followBusiness(businessId: string, userId: string): Promise<void>

// Unfollow a business
static async unfollowBusiness(businessId: string, userId: string): Promise<void>

// Check if a user is following a business
static async isFollowingBusiness(businessId: string, userId: string): Promise<boolean>
```

#### Usage Example

```typescript
// Create a business
const business = await BusinessService.createBusiness({
  name: 'Green Leaf Dispensary',
  description: 'Premium cannabis products',
  category: 'Cannabis',
  ownerId: currentUser.username,
  ownerName: currentUser.fullName,
});

// Follow a business
await BusinessService.followBusiness(businessId, currentUser.username);

// Create a business post
const post = await BusinessService.createBusinessPost({
  businessId: businessId,
  type: 'announcement',
  title: 'New Products',
  content: 'Check out our new products!',
});
```

### SEAService

Provides encryption and security features using OrbitDB's keystore. If the keystore is not
available (such as when running without OrbitDB authentication), the service
falls back to AES encryption via the `crypto-js` library.

#### Methods

```typescript
// Initialize a user's cryptographic key pair
async initializeUser(username: string, password: string): Promise<boolean>

// Authenticate a user and load their key pair
async authenticateUser(username: string, password: string): Promise<boolean>

// Encrypt data
async encryptData(data: any, recipientPublicKey?: string): Promise<string | null>

// Decrypt data
async decryptData(encryptedData: string, senderPublicKey?: string): Promise<any>

// Encrypt sensitive user data
async encryptSensitiveUserData(data: any, username: string): Promise<string | null>

// Decrypt sensitive user data
async decryptSensitiveUserData(encryptedData: string, username: string): Promise<any>

// Store user's public key
async storePublicKey(username: string): Promise<void>

// Clear user session
clearSession(): void

// Check if user is authenticated
isAuthenticated(): boolean
```

#### Usage Example

```typescript
// Encrypt sensitive data
const encryptedData = await seaService.encryptSensitiveUserData(
  { role: 'admin' },
  username
);

// Decrypt sensitive data
const decryptedData = await seaService.decryptSensitiveUserData(
  encryptedData,
  username
);
```

### StorageService

Manages local storage operations.

#### Methods

```typescript
// Store data
static async set(key: string, value: any): Promise<void>

// Retrieve data
static async get<T>(key: string): Promise<T | null>

// Remove data
static async remove(key: string): Promise<void>

// Clear all storage
static async clear(): Promise<void>

// Get all storage keys
static async getAllKeys(): Promise<string[]>
```

#### Usage Example

```typescript
// Store data
await StorageService.set('user_preferences', { theme: 'dark' });

// Retrieve data
const preferences = await StorageService.get('user_preferences');

// Remove data
await StorageService.remove('temporary_data');
```

### GlobalStateManager

Manages global application state.

#### Methods

```typescript
// Set current user
setCurrentUser(user: AuthUser | null): void

// Get current user
getCurrentUser(): AuthUser | null

// Get online users
getOnlineUsers(): OnlineUser[]

// Get all users
getAllUsers(): OnlineUser[]

// Add a user
addUser(user: OnlineUser): void

// Update chat information
updateChat(chatId: string, chatInfo: Partial<ChatInfo>): void

// Get chat information
getChat(chatId: string): ChatInfo | undefined

// Get all chats
getAllChats(): ChatInfo[]

// Get total unread message count
getTotalUnreadCount(): number

// Mark a chat as read
markChatAsRead(chatId: string): void

// Increment unread count for a chat
incrementUnreadCount(chatId: string): void

// Search users
searchUsers(query: string): OnlineUser[]

// Subscribe to state changes
subscribe(listener: () => void): () => void

// Clear all state
clear(): void
```

#### Usage Example

```typescript
// Set current user
globalState.setCurrentUser(user);

// Get online users
const onlineUsers = globalState.getOnlineUsers();

// Subscribe to state changes
const unsubscribe = globalState.subscribe(() => {
  console.log('Global state updated');
});

// Clean up subscription
unsubscribe();
```

## Hooks

### useAuth

Provides authentication state and functions.

#### Returns

```typescript
{
  currentUser: AuthUser | null;       // Current authenticated user
  isLoading: boolean;                 // Loading state
  isAuthenticated: boolean;           // Authentication status
  login: (username: string, password: string) => Promise<ApiResponse<AuthUser>>;
  signup: (username: string, password: string, fullName: string) => Promise<ApiResponse<AuthUser>>;
  logout: () => Promise<void>;
  updateRole: (newRole: string) => Promise<void>;
  refresh: () => Promise<void>;
}
```

#### Usage Example

```typescript
function LoginScreen() {
  const { login, isLoading } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  const handleLogin = async () => {
    const result = await login(username, password);
    if (result.success) {
      // Navigate to home screen
    } else {
      // Show error
    }
  };
  
  return (
    <View>
      <Input
        label="Username"
        value={username}
        onChangeText={setUsername}
      />
      <Input
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <Button
        title="Login"
        onPress={handleLogin}
        loading={isLoading}
      />
    </View>
  );
}
```

### useAdminBusinesses

```typescript
const { adminBusinesses, loading, refresh } = useAdminBusinesses();
```

### usePosts

Provides post management functions and state.

#### Returns

```typescript
{
  posts: Post[];                      // Array of posts
  loading: boolean;                   // Loading state
  error: string | null;               // Error state
  likedPostIds: string[];             // Array of liked post IDs
  bookmarkedPostIds: string[];        // Array of bookmarked post IDs
  createPost: (content: string, images?: string[], tags?: string[], location?: string) => Promise<Post | null>;
  updatePost: (postId: string, updates: object) => Promise<boolean>;
  likePost: (postId: string) => Promise<void>;
  bookmarkPost: (postId: string) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  refresh: () => Promise<void>;
}
```

#### Usage Example

```typescript
function FeedScreen() {
  const {
    posts,
    loading,
    likedPostIds,
    createPost,
    likePost,
    refresh
  } = usePosts();
  
  const [newPostContent, setNewPostContent] = useState('');
  
  const handleCreatePost = async () => {
    await createPost(newPostContent);
    setNewPostContent('');
  };
  
  return (
    <View>
      <TextInput
        value={newPostContent}
        onChangeText={setNewPostContent}
        placeholder="What's on your mind?"
      />
      <Button title="Post" onPress={handleCreatePost} />
      
      <FlatList
        data={posts}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            isLiked={likedPostIds.includes(item.id)}
            onLike={() => likePost(item.id)}
          />
        )}
        refreshing={loading}
        onRefresh={refresh}
      />
    </View>
  );
}
```

### useGlobalState

Provides access to global application state.

#### Returns

```typescript
{
  currentUser: AuthUser | null;       // Current authenticated user
  onlineUsers: OnlineUser[];          // Array of online users
  allUsers: OnlineUser[];             // Array of all users
  totalUnreadCount: number;           // Total unread message count
  chats: ChatInfo[];                  // Array of chat info
  searchUsers: (query: string) => OnlineUser[];
  setCurrentUser: (user: AuthUser | null) => void;
  addUser: (user: OnlineUser) => void;
  updateChat: (chatId: string, chatInfo: Partial<ChatInfo>) => void;
  getChat: (chatId: string) => ChatInfo | undefined;
  getAllChats: () => ChatInfo[];
  markChatAsRead: (chatId: string) => void;
  incrementUnreadCount: (chatId: string) => void;
  clear: () => void;
}
```

#### Usage Example

```typescript
function UserList() {
  const { onlineUsers, searchUsers } = useGlobalState();
  const [searchQuery, setSearchQuery] = useState('');
  
  const filteredUsers = searchQuery ? searchUsers(searchQuery) : onlineUsers;
  
  return (
    <View>
      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search users..."
      />
      
      <FlatList
        data={filteredUsers}
        renderItem={({ item }) => (
          <UserCard user={item} />
        )}
      />
    </View>
  );
}
```

### useBusiness

Provides business management functions and state.

#### Returns

```typescript
{
  business: Business | null;          // Business data
  posts: BusinessPost[];              // Business posts
  reviews: BusinessReview[];          // Business reviews
  isFollowing: boolean;               // Following status
  loading: boolean;                   // Loading state
  followBusiness: () => Promise<void>;
  createPost: (postData: Partial<BusinessPost>) => Promise<BusinessPost>;
  createReview: (reviewData: Partial<BusinessReview>) => Promise<BusinessReview>;
  refresh: () => Promise<void>;
}
```

#### Usage Example

```typescript
function BusinessScreen({ businessId }) {
  const {
    business,
    posts,
    isFollowing,
    loading,
    followBusiness,
    createPost
  } = useBusiness(businessId);
  
  if (loading || !business) {
    return <LoadingSpinner />;
  }
  
  return (
    <View>
      <BusinessHeader
        business={business}
        isFollowing={isFollowing}
        onFollow={followBusiness}
      />
      
      <BusinessPostsList
        posts={posts}
        onCreatePost={createPost}
      />
    </View>
  );
}
```

### useMessages

Provides messaging functions and state.

#### Returns

```typescript
{
  messages: DatabaseMessage[];        // Array of messages
  loading: boolean;                   // Loading state
  sendMessage: (text: string) => Promise<boolean>;
  chatId: string | null;              // Current chat ID
}
```

#### Usage Example

```typescript
function ChatScreen({ chatUsername }) {
  const { messages, loading, sendMessage } = useMessages(chatUsername);
  const [messageText, setMessageText] = useState('');
  
  const handleSend = async () => {
    if (!messageText.trim()) return;
    
    const success = await sendMessage(messageText);
    if (success) {
      setMessageText('');
    }
  };
  
  return (
    <View>
      <FlatList
        data={messages}
        renderItem={({ item }) => (
          <MessageBubble message={item} />
        )}
      />
      
      <View style={styles.inputContainer}>
        <TextInput
          value={messageText}
          onChangeText={setMessageText}
          placeholder="Type a message..."
        />
        <Button title="Send" onPress={handleSend} />
      </View>
    </View>
  );
}
```

## Utility Functions

### formatTimeAgo

Formats a date string as a relative time.

```typescript
function formatTimeAgo(dateString: string): string
```

#### Usage Example

```typescript
const timeAgo = formatTimeAgo('2024-01-20T15:30:00Z');
// Output: "2h ago"
```

### formatNumber

Formats a number with K/M suffixes for large numbers.

```typescript
function formatNumber(num: number): string
```

#### Usage Example

```typescript
const formattedNumber = formatNumber(1500);
// Output: "1.5K"
```

### generateId

Generates a unique ID.

```typescript
function generateId(): string
```

#### Usage Example

```typescript
const id = generateId();
// Output: "1h8j2k3l4m5n6o7p"
```

### validateUsername

Validates a username against the required format.

```typescript
function validateUsername(username: string): boolean
```

#### Usage Example

```typescript
const isValid = validateUsername('user123');
// Output: true
```


### getInitials

Gets initials from a name.

```typescript
function getInitials(name: string): string
```

#### Usage Example

```typescript
const initials = getInitials('John Doe');
// Output: "JD"
```

### truncateText

Truncates text to a specified length.

```typescript
function truncateText(text: string, maxLength: number): string
```

#### Usage Example

```typescript
const truncated = truncateText('This is a long text that needs to be shortened', 20);
// Output: "This is a long text..."
```

## Constants

### COLORS

Color palette for the application.

```typescript
export const COLORS = {
  primary: {
    50: '#FFF8E1',
    100: '#FFECB3',
    500: '#B99C5A', // Gold primary color
    600: '#B37F00',
    700: '#996A00',
    900: '#664600',
  },
  neutral: {
    50: '#0E0D0A', // Darkest background
    100: '#1B1A17', // Card background
    200: '#262521', // Borders
    300: '#403F3B', // Disabled text
    400: '#6B6A65', // Placeholder text
    500: '#9E9D96', // Secondary text
    600: '#DAD7CE', // Primary text
    700: '#EDEBE6', // Highlighted text
    800: '#F6F5F2', // Bright text
    900: '#FFFFFF', // White text
  },
  success: '#17BF63',
  warning: '#FFAD1F',
  error: '#E0245E',
  white: '#1B1A17', // Card background in dark mode
  black: '#000000',
};
```

### SPACING

Spacing values for consistent layout.

```typescript
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};
```

### FONT_SIZES

Font sizes for typography.

```typescript
export const FONT_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};
```

### BORDER_RADIUS

Border radius values for UI elements.

```typescript
export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};
```

### SHADOWS

Shadow styles for elevation.

```typescript
export const SHADOWS = {
  sm: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  lg: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 6,
  },
  xl: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 8,
  },
};
```

## Types

### AuthUser

Represents an authenticated user.

```typescript
export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  token: string;
  role?: string;
}
```

### Post

Represents a social post.

```typescript
export interface Post {
  id: string;
  userId: string;
  username?: string;
  fullName?: string;
  avatar?: string;
  content: string;
  images?: string[];
  timestamp?: string;
  createdAt: string;
  updatedAt?: string;
  likes?: number;
  likesCount: number;
  comments?: number;
  commentsCount: number;
  sharesCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  location?: string;
  tags?: string[];
  visibility?: 'public' | 'friends' | 'private';
}
```

### Comment

Represents a comment on a post.

```typescript
export interface Comment {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  timestamp: string;
  likesCount: number;
  isLiked: boolean;
  parentCommentId?: string;
}
```

### Business

Represents a business profile.

```typescript
export interface Business {
  id: string;
  name: string;
  description: string;
  category: string;
  logo?: string;
  banner?: string;
  website?: string;
  phone?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  ownerId: string;
  ownerName: string;
  businessType: 'retail' | 'service' | 'producer' | 'delivery' | 'education' | 'wellness' | 'other';
  tags: string[];
  isOnline: boolean;
  acceptsOrders: boolean;
  hasDelivery: boolean;
  operatingHours: {
    [key: string]: {
      open: string;
      close: string;
      isOpen: boolean;
    };
  };
  followersCount: number;
  postsCount: number;
  productsCount: number;
  reviewsCount: number;
  averageRating: number;
  createdAt: string;
  updatedAt: string;
  isVerified: boolean;
  isActive: boolean;
  settings: {
    allowReviews: boolean;
    allowMessages: boolean;
    showContactInfo: boolean;
    requireApprovalForPosts: boolean;
  };
}
```

### ApiResponse

Generic API response type.

```typescript
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  success: boolean;
}
```

This API reference provides a comprehensive guide to all the services, hooks, and utilities available in the UNDERGROUND application, making it easier for developers to understand and use the codebase effectively.
