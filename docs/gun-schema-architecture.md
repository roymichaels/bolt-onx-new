# Gun.js Schema Architecture for Generic App Social App

## Overview

This document outlines the complete Gun.js schema architecture for the Generic App social application. Gun.js is a decentralized, real-time database that provides peer-to-peer data synchronization.

## Core Principles

1. **Decentralized**: No single point of failure
2. **Real-time**: Instant data synchronization across all peers
3. **Offline-first**: Works without internet connection
4. **Conflict-free**: Automatic conflict resolution
5. **Scalable**: Handles millions of users and messages

## Schema Structure

### 1. Users (`onx_users`)

```javascript
gun.get('onx_users').get(username).put({
  id: 'unique_user_id',
  username: 'user123',
  fullName: 'John Doe',
  email: 'john@example.com', // Optional, for recovery
  password: 'hashed_password', // Use proper hashing
  avatar: 'https://example.com/avatar.jpg',
  bio: 'Software developer passionate about...',
  location: 'San Francisco, CA',
  interests: ['Technology', 'Design', 'Photography'],
  skills: ['JavaScript', 'React', 'Node.js'],
  
  // Status & Presence
  isOnline: true,
  lastSeen: '2024-01-20T15:30:00Z',
  status: 'active', // active, away, busy, offline
  
  // Metadata
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-20T15:30:00Z',
  
  // Privacy Settings
  isPrivate: false,
  allowMessages: true,
  showOnlineStatus: true,
  
  // Statistics (auto-calculated)
  followersCount: 150,
  followingCount: 89,
  postsCount: 45,
  messagesCount: 1250
});
```

### 2. Messages (`onx_chats`)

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
  type: 'text', // text, image, file, voice, video
  
  // Media (for non-text messages)
  mediaUrl: 'https://example.com/image.jpg',
  mediaType: 'image/jpeg',
  mediaSize: 1024000,
  
  // Message Status
  isDelivered: true,
  isRead: false,
  readAt: null,
  
  // Reactions & Interactions
  reactions: {
    '👍': ['bob'],
    '❤️': ['alice', 'bob']
  },
  
  // Reply/Thread
  replyTo: 'parent_message_id',
  threadId: 'thread_id',
  
  // Metadata
  isEdited: false,
  editedAt: null,
  isDeleted: false,
  deletedAt: null
});
```

### 3. Posts (`onx_posts`)

```javascript
gun.get('onx_posts').get(postId).put({
  id: 'post_id',
  userId: 'user123',
  content: 'Just shipped a new feature! 🚀',
  
  // Media
  images: [
    'https://example.com/image1.jpg',
    'https://example.com/image2.jpg'
  ],
  videos: ['https://example.com/video.mp4'],
  
  // Engagement
  likesCount: 42,
  commentsCount: 8,
  sharesCount: 3,
  viewsCount: 156,
  
  // Metadata
  createdAt: '2024-01-20T14:30:00Z',
  updatedAt: '2024-01-20T14:30:00Z',
  isEdited: false,
  
  // Privacy & Visibility
  visibility: 'public', // public, friends, private
  allowComments: true,
  allowShares: true,
  
  // Location (optional)
  location: {
    name: 'San Francisco, CA',
    coordinates: [37.7749, -122.4194]
  },
  
  // Tags & Mentions
  hashtags: ['#coding', '#javascript'],
  mentions: ['@bob', '@charlie']
});
```

### 4. Comments (`onx_comments`)

```javascript
gun.get('onx_comments').get(commentId).put({
  id: 'comment_id',
  postId: 'post_id',
  userId: 'user123',
  content: 'Great work! Love the new feature.',
  
  // Engagement
  likesCount: 5,
  repliesCount: 2,
  
  // Threading
  parentCommentId: null, // null for top-level comments
  threadLevel: 0, // 0 for top-level, 1+ for nested
  
  // Metadata
  createdAt: '2024-01-20T15:00:00Z',
  isEdited: false,
  editedAt: null,
  
  // Mentions
  mentions: ['@alice']
});
```

### 5. Connections/Follows (`onx_connections`)

```javascript
gun.get('onx_connections').get(userId).get(targetUserId).put({
  status: 'following', // following, blocked, muted
  createdAt: '2024-01-15T10:00:00Z',
  isNotificationsEnabled: true
});

// Reverse lookup for followers
gun.get('onx_followers').get(targetUserId).get(userId).put({
  status: 'follower',
  createdAt: '2024-01-15T10:00:00Z'
});
```

### 6. Communities (`onx_communities`)

```javascript
gun.get('onx_communities').get(communityId).put({
  id: 'community_id',
  name: 'React Developers',
  description: 'A community for React developers...',
  image: 'https://example.com/community.jpg',
  
  // Settings
  category: 'Technology',
  isPrivate: false,
  requiresApproval: false,
  
  // Metadata
  createdBy: 'user123',
  createdAt: '2024-01-01T00:00:00Z',
  memberCount: 1250,
  postCount: 456,
  
  // Tags & Topics
  tags: ['React', 'JavaScript', 'Frontend'],
  topics: ['Tutorials', 'Help', 'Showcase'],
  
  // Rules & Guidelines
  rules: [
    'Be respectful to all members',
    'No spam or self-promotion',
    'Stay on topic'
  ]
});
```

### 7. Community Members (`onx_community_members`)

```javascript
gun.get('onx_community_members').get(communityId).get(userId).put({
  role: 'member', // admin, moderator, member
  joinedAt: '2024-01-15T10:00:00Z',
  isNotificationsEnabled: true,
  contributionScore: 85
});
```

### 8. Notifications (`onx_notifications`)

```javascript
gun.get('onx_notifications').get(userId).get(notificationId).put({
  id: 'notification_id',
  type: 'message', // message, like, comment, follow, mention
  title: 'New message from Alice',
  content: 'Alice sent you a message',
  
  // Related Data
  fromUserId: 'alice',
  fromUserName: 'Alice Johnson',
  relatedId: 'message_id', // ID of related object
  relatedType: 'message', // message, post, comment
  
  // Status
  isRead: false,
  readAt: null,
  createdAt: '2024-01-20T15:30:00Z',
  
  // Action Data
  actionUrl: '/messages?chat=alice',
  actionText: 'View Message'
});
```

### 9. User Preferences (`onx_preferences`)

```javascript
gun.get('onx_preferences').get(userId).put({
  // Notification Settings
  notifications: {
    messages: true,
    likes: true,
    comments: true,
    follows: true,
    mentions: true,
    communities: true
  },
  
  // Privacy Settings
  privacy: {
    showOnlineStatus: true,
    allowMessages: true,
    showEmail: false,
    showLocation: true,
    profileVisibility: 'public' // public, friends, private
  },
  
  // App Settings
  theme: 'light', // light, dark, auto
  language: 'en',
  timezone: 'America/Los_Angeles',
  
  // Content Settings
  autoPlayVideos: true,
  showSensitiveContent: false,
  defaultPostVisibility: 'public'
});
```

### 10. Analytics & Metrics (`onx_analytics`)

```javascript
// User Activity
gun.get('onx_analytics').get('user_activity').get(userId).get(date).put({
  date: '2024-01-20',
  messagesCount: 15,
  postsCount: 2,
  commentsCount: 8,
  likesGiven: 25,
  timeSpent: 3600, // seconds
  sessionsCount: 3
});

// App Metrics
gun.get('onx_analytics').get('app_metrics').get(date).put({
  date: '2024-01-20',
  activeUsers: 1250,
  newUsers: 45,
  totalMessages: 15000,
  totalPosts: 890,
  avgSessionTime: 1800
});
```

## Data Access Patterns

### 1. Real-time User Presence

```javascript
// Listen for user status changes
gun.get('onx_users').map().on((userData, username) => {
  if (userData && userData.isOnline !== undefined) {
    updateUserPresence(username, userData.isOnline, userData.lastSeen);
  }
});
```

### 2. Real-time Messages

```javascript
// Listen for new messages in a chat
const chatId = getChatId(user1, user2);
gun.get('onx_chats').get(chatId).map().on((messageData, messageId) => {
  if (messageData && messageData.text) {
    addMessageToChat(messageData);
  }
});
```

### 3. User Search

```javascript
// Search users by name or username
gun.get('onx_users').map().once((userData, username) => {
  if (userData && (
    userData.fullName.toLowerCase().includes(query.toLowerCase()) ||
    username.toLowerCase().includes(query.toLowerCase())
  )) {
    searchResults.push(userData);
  }
});
```

### 4. Feed Generation

```javascript
// Get posts from followed users
const followingList = await getFollowingList(currentUserId);
followingList.forEach(userId => {
  gun.get('onx_posts').map().once((postData, postId) => {
    if (postData && postData.userId === userId) {
      feedPosts.push(postData);
    }
  });
});
```

## Security Considerations

### 1. Data Validation

```javascript
// Validate data before storing
const validateUser = (userData) => {
  return userData.username && 
         userData.fullName && 
         userData.username.length >= 3 &&
         userData.username.length <= 20;
};
```

### 2. Access Control

```javascript
// Check permissions before operations
const canSendMessage = (fromUser, toUser) => {
  return toUser.allowMessages && 
         !isBlocked(fromUser.id, toUser.id);
};
```

### 3. Rate Limiting

```javascript
// Implement rate limiting for messages
const messageRateLimit = new Map();
const canSendMessage = (userId) => {
  const now = Date.now();
  const userLimit = messageRateLimit.get(userId) || { count: 0, resetTime: now };
  
  if (now > userLimit.resetTime) {
    userLimit.count = 0;
    userLimit.resetTime = now + 60000; // 1 minute
  }
  
  if (userLimit.count >= 10) { // 10 messages per minute
    return false;
  }
  
  userLimit.count++;
  messageRateLimit.set(userId, userLimit);
  return true;
};
```

## Performance Optimization

### 1. Data Pagination

```javascript
// Implement pagination for large datasets
const getMessages = (chatId, limit = 20, offset = 0) => {
  const messages = [];
  gun.get('onx_chats').get(chatId).map().once((messageData, messageId) => {
    if (messageData) {
      messages.push({ ...messageData, id: messageId });
    }
  });
  
  return messages
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(offset, offset + limit);
};
```

### 2. Caching Strategy

```javascript
// Implement local caching
const cache = new Map();
const getCachedUser = (username) => {
  if (cache.has(username)) {
    return cache.get(username);
  }
  
  gun.get('onx_users').get(username).once((userData) => {
    if (userData) {
      cache.set(username, userData);
      // Cache for 5 minutes
      setTimeout(() => cache.delete(username), 300000);
    }
  });
};
```

### 3. Batch Operations

```javascript
// Batch multiple operations
const batchUpdateUserStats = (userId, updates) => {
  const userRef = gun.get('onx_users').get(userId);
  Object.entries(updates).forEach(([key, value]) => {
    userRef.get(key).put(value);
  });
};
```

## Deployment & Scaling

### 1. Relay Peers

```javascript
// Configure multiple relay peers for redundancy
const peers = [
  'https://gun-manhattan.herokuapp.com/gun',
  'https://relay.peer.ooo/gun',
  'https://peer.wallie.io/gun',
  'https://relay.129.153.59.37.nip.io/gun'
];

const gun = Gun({ peers });
```

### 2. Data Backup

```javascript
// Implement periodic data backup
const backupUserData = (userId) => {
  gun.get('onx_users').get(userId).once((userData) => {
    if (userData) {
      // Store backup in external storage
      storeBackup(`user_${userId}_${Date.now()}`, userData);
    }
  });
};
```

### 3. Monitoring

```javascript
// Monitor Gun.js performance
gun.on('hi', (peer) => {
  console.log('Connected to peer:', peer);
  updatePeerCount(+1);
});

gun.on('bye', (peer) => {
  console.log('Disconnected from peer:', peer);
  updatePeerCount(-1);
});
```

## Migration & Versioning

### 1. Schema Versioning

```javascript
// Version your data structures
const SCHEMA_VERSION = '1.0.0';

gun.get('onx_users').get(username).put({
  ...userData,
  _schemaVersion: SCHEMA_VERSION
});
```

### 2. Data Migration

```javascript
// Migrate old data to new schema
const migrateUserData = (userData) => {
  if (!userData._schemaVersion || userData._schemaVersion < '1.0.0') {
    // Perform migration
    return {
      ...userData,
      interests: userData.interests || [],
      _schemaVersion: '1.0.0'
    };
  }
  return userData;
};
```

This comprehensive Gun.js schema provides a solid foundation for building a scalable, real-time social application with decentralized data storage and synchronization.
