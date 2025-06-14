# Complete Gun.js Schema Architecture for ONX Social App

## Overview

This document outlines the complete Gun.js schema architecture for the ONX social application. Gun.js is a decentralized, real-time database that provides peer-to-peer data synchronization without requiring a central server.

## Core Principles

1. **Decentralized**: No single point of failure, data is distributed across peers
2. **Real-time**: Instant data synchronization across all connected peers
3. **Offline-first**: Works without internet connection, syncs when reconnected
4. **Conflict-free**: Automatic conflict resolution using CRDT (Conflict-free Replicated Data Types)
5. **Scalable**: Handles millions of users and messages through peer-to-peer architecture

## Complete Schema Structure

### 1. Users (`onx_users`)

```javascript
gun.get('onx_users').get(username).put({
  // Core Identity
  id: 'unique_user_id',
  username: 'user123',
  fullName: 'John Doe',
  email: 'john@example.com', // Optional, for recovery
  password: 'hashed_password', // Use proper hashing (bcrypt, etc.)
  
  // Profile Information
  avatar: 'https://example.com/avatar.jpg',
  bio: 'Software developer passionate about creating amazing experiences...',
  location: 'San Francisco, CA',
  website: 'https://johndoe.dev',
  dateOfBirth: '1990-01-01', // Optional
  
  // Interests & Skills
  interests: ['Technology', 'Design', 'Photography', 'Travel'],
  skills: ['JavaScript', 'React', 'Node.js', 'Python'],
  languages: ['English', 'Spanish', 'French'],
  
  // Status & Presence
  isOnline: true,
  lastSeen: '2024-01-20T15:30:00Z',
  status: 'active', // active, away, busy, offline
  statusMessage: 'Working on something awesome!',
  
  // Metadata
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-20T15:30:00Z',
  lastLoginAt: '2024-01-20T15:30:00Z',
  
  // Privacy Settings
  isPrivate: false,
  allowMessages: true,
  showOnlineStatus: true,
  showEmail: false,
  showLocation: true,
  profileVisibility: 'public', // public, friends, private
  
  // Statistics (auto-calculated)
  followersCount: 150,
  followingCount: 89,
  postsCount: 45,
  messagesCount: 1250,
  communitiesCount: 8,
  
  // Verification & Trust
  isVerified: false,
  verificationLevel: 'none', // none, email, phone, identity
  trustScore: 85, // 0-100 based on community interactions
  
  // Preferences
  theme: 'light', // light, dark, auto
  language: 'en',
  timezone: 'America/Los_Angeles',
  notificationSettings: {
    messages: true,
    likes: true,
    comments: true,
    follows: true,
    mentions: true,
    communities: true,
    email: false,
    push: true
  }
});
```

### 2. Messages (`onx_chats`)

Messages are organized by chat ID (sorted usernames joined with underscore):

```javascript
const chatId = [user1, user2].sort().join('_'); // e.g., "alice_bob"

gun.get('onx_chats').get(chatId).get(messageId).put({
  // Core Message Data
  id: 'message_id',
  text: 'Hello, how are you?',
  sender: 'alice',
  senderName: 'Alice Johnson',
  timestamp: 1642694400000,
  chatId: 'alice_bob',
  
  // Message Types & Content
  type: 'text', // text, image, file, voice, video, location, contact
  
  // Media (for non-text messages)
  mediaUrl: 'https://example.com/image.jpg',
  mediaType: 'image/jpeg',
  mediaSize: 1024000,
  mediaDuration: 30, // for audio/video in seconds
  mediaWidth: 1920, // for images/videos
  mediaHeight: 1080,
  
  // Message Status
  isDelivered: true,
  isRead: false,
  readAt: null,
  deliveredAt: '2024-01-20T15:30:00Z',
  
  // Reactions & Interactions
  reactions: {
    '👍': ['bob'],
    '❤️': ['alice', 'bob'],
    '😂': ['charlie']
  },
  
  // Reply/Thread System
  replyTo: 'parent_message_id',
  threadId: 'thread_id',
  isThreadStarter: false,
  
  // Message Modifications
  isEdited: false,
  editedAt: null,
  editHistory: [], // Array of previous versions
  isDeleted: false,
  deletedAt: null,
  deletedBy: null, // username who deleted (for admin actions)
  
  // Advanced Features
  isForwarded: false,
  forwardedFrom: 'original_sender',
  mentions: ['@bob', '@charlie'],
  hashtags: ['#important', '#work'],
  
  // Location Data (for location messages)
  location: {
    latitude: 37.7749,
    longitude: -122.4194,
    address: 'San Francisco, CA',
    placeName: 'Golden Gate Park'
  },
  
  // Contact Data (for contact messages)
  contact: {
    name: 'John Doe',
    phone: '+1234567890',
    email: 'john@example.com'
  },
  
  // Message Priority & Flags
  priority: 'normal', // low, normal, high, urgent
  isImportant: false,
  isPinned: false,
  
  // Encryption (if implemented)
  isEncrypted: false,
  encryptionKey: null
});
```

### 3. Posts (`onx_posts`)

```javascript
gun.get('onx_posts').get(postId).put({
  // Core Post Data
  id: 'post_id',
  userId: 'user123',
  content: 'Just shipped a new feature! 🚀',
  
  // Media Content
  images: [
    {
      url: 'https://example.com/image1.jpg',
      width: 1920,
      height: 1080,
      alt: 'Screenshot of new feature'
    }
  ],
  videos: [
    {
      url: 'https://example.com/video.mp4',
      thumbnail: 'https://example.com/thumb.jpg',
      duration: 120,
      width: 1920,
      height: 1080
    }
  ],
  
  // Engagement Metrics
  likesCount: 42,
  commentsCount: 8,
  sharesCount: 3,
  viewsCount: 156,
  bookmarksCount: 12,
  
  // User Interactions (for current user)
  isLiked: false,
  isBookmarked: false,
  isShared: false,
  
  // Metadata
  createdAt: '2024-01-20T14:30:00Z',
  updatedAt: '2024-01-20T14:30:00Z',
  isEdited: false,
  editHistory: [],
  
  // Privacy & Visibility
  visibility: 'public', // public, friends, private, community
  allowComments: true,
  allowShares: true,
  allowReactions: true,
  
  // Location (optional)
  location: {
    name: 'San Francisco, CA',
    coordinates: [37.7749, -122.4194],
    placeId: 'place_123'
  },
  
  // Content Organization
  hashtags: ['#coding', '#javascript', '#react'],
  mentions: ['@bob', '@charlie'],
  categories: ['Technology', 'Programming'],
  
  // Post Type & Features
  type: 'standard', // standard, poll, event, article, question
  
  // Poll Data (if type is poll)
  poll: {
    question: 'What\'s your favorite framework?',
    options: [
      { id: '1', text: 'React', votes: 45 },
      { id: '2', text: 'Vue', votes: 23 },
      { id: '3', text: 'Angular', votes: 12 }
    ],
    allowMultiple: false,
    expiresAt: '2024-01-25T14:30:00Z',
    totalVotes: 80
  },
  
  // Event Data (if type is event)
  event: {
    title: 'React Meetup',
    startDate: '2024-01-25T18:00:00Z',
    endDate: '2024-01-25T20:00:00Z',
    location: 'Tech Hub, SF',
    attendeesCount: 45,
    maxAttendees: 100
  },
  
  // Content Moderation
  isReported: false,
  reportCount: 0,
  isHidden: false,
  moderationStatus: 'approved', // pending, approved, rejected
  
  // SEO & Discovery
  slug: 'just-shipped-new-feature',
  excerpt: 'Brief description of the post...',
  readTime: 2, // estimated read time in minutes
  
  // Community Association
  communityId: null, // if posted in a community
  
  // Advanced Features
  isSponsored: false,
  sponsorInfo: null,
  isPromoted: false,
  promotionEndsAt: null
});
```

### 4. Comments (`onx_comments`)

```javascript
gun.get('onx_comments').get(commentId).put({
  // Core Comment Data
  id: 'comment_id',
  postId: 'post_id',
  userId: 'user123',
  content: 'Great work! Love the new feature.',
  
  // Engagement
  likesCount: 5,
  repliesCount: 2,
  isLiked: false, // for current user
  
  // Threading System
  parentCommentId: null, // null for top-level comments
  threadLevel: 0, // 0 for top-level, 1+ for nested
  rootCommentId: null, // always points to the top-level comment
  
  // Metadata
  createdAt: '2024-01-20T15:00:00Z',
  updatedAt: '2024-01-20T15:00:00Z',
  isEdited: false,
  editedAt: null,
  editHistory: [],
  
  // Content Features
  mentions: ['@alice'],
  hashtags: ['#awesome'],
  
  // Media in Comments
  images: [],
  gifs: [],
  
  // Moderation
  isReported: false,
  reportCount: 0,
  isHidden: false,
  moderationStatus: 'approved',
  
  // Reactions
  reactions: {
    '👍': ['alice', 'bob'],
    '❤️': ['charlie']
  },
  
  // Comment Type
  type: 'comment', // comment, review, question, answer
  
  // Review Data (if type is review)
  review: {
    rating: 5, // 1-5 stars
    pros: ['Easy to use', 'Great design'],
    cons: ['Could be faster']
  }
});
```

### 5. Connections/Follows (`onx_connections`)

```javascript
// Following relationship
gun.get('onx_connections').get(userId).get(targetUserId).put({
  status: 'following', // following, blocked, muted, pending
  createdAt: '2024-01-15T10:00:00Z',
  isNotificationsEnabled: true,
  connectionType: 'follow', // follow, friend, colleague, family
  notes: 'Met at React conference', // private notes about connection
  
  // Interaction History
  lastInteractionAt: '2024-01-20T15:30:00Z',
  interactionCount: 45,
  
  // Privacy Settings
  showInFollowersList: true,
  allowStoryViewing: true,
  
  // Mutual Connection Data
  mutualConnectionsCount: 12,
  connectionStrength: 0.75 // 0-1 based on interactions
});

// Reverse lookup for followers
gun.get('onx_followers').get(targetUserId).get(userId).put({
  status: 'follower',
  createdAt: '2024-01-15T10:00:00Z',
  isNotificationsEnabled: true
});

// Friend requests (bidirectional relationships)
gun.get('onx_friend_requests').get(fromUserId).get(toUserId).put({
  status: 'pending', // pending, accepted, rejected, cancelled
  message: 'Hi! I\'d like to connect with you.',
  createdAt: '2024-01-20T10:00:00Z',
  respondedAt: null,
  expiresAt: '2024-02-20T10:00:00Z' // auto-expire after 30 days
});
```

### 6. Communities (`onx_communities`)

```javascript
gun.get('onx_communities').get(communityId).put({
  // Core Community Data
  id: 'community_id',
  name: 'React Developers',
  description: 'A community for React developers to share knowledge, tips, and best practices...',
  image: 'https://example.com/community.jpg',
  banner: 'https://example.com/banner.jpg',
  
  // Community Settings
  category: 'Technology',
  isPrivate: false,
  requiresApproval: false,
  allowInvites: true,
  allowMemberPosts: true,
  allowMemberEvents: true,
  
  // Metadata
  createdBy: 'user123',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-20T15:30:00Z',
  
  // Statistics
  memberCount: 1250,
  postCount: 456,
  eventCount: 23,
  activeMembers: 890, // active in last 30 days
  
  // Content Organization
  tags: ['React', 'JavaScript', 'Frontend'],
  topics: ['Tutorials', 'Help', 'Showcase', 'Jobs'],
  
  // Community Guidelines
  rules: [
    'Be respectful to all members',
    'No spam or self-promotion',
    'Stay on topic',
    'Help others learn and grow'
  ],
  
  // Location & Events
  location: 'Global',
  timezone: 'UTC',
  allowsEvents: true,
  
  // Moderation
  moderators: ['user123', 'user456'],
  autoModeration: true,
  requiresPostApproval: false,
  
  // Features
  features: {
    polls: true,
    events: true,
    jobs: true,
    resources: true,
    mentorship: true
  },
  
  // Discovery & SEO
  isDiscoverable: true,
  searchKeywords: ['react', 'javascript', 'frontend', 'web development'],
  
  // Community Health
  activityScore: 85, // 0-100 based on engagement
  growthRate: 0.15, // monthly growth rate
  engagementRate: 0.45, // posts/comments per member
  
  // Verification
  isVerified: false,
  verificationBadge: null,
  
  // Monetization (if applicable)
  isPaid: false,
  subscriptionPrice: null,
  currency: 'USD'
});
```

### 7. Community Members (`onx_community_members`)

```javascript
gun.get('onx_community_members').get(communityId).get(userId).put({
  // Member Role & Status
  role: 'member', // admin, moderator, member, contributor, guest
  status: 'active', // active, inactive, banned, suspended
  
  // Membership Data
  joinedAt: '2024-01-15T10:00:00Z',
  invitedBy: 'user456', // who invited this member
  joinMethod: 'invite', // invite, request, direct, discovery
  
  // Preferences
  isNotificationsEnabled: true,
  notificationTypes: {
    newPosts: true,
    events: true,
    announcements: true,
    mentions: false
  },
  
  // Engagement Metrics
  contributionScore: 85,
  postsCount: 12,
  commentsCount: 45,
  likesGiven: 123,
  likesReceived: 89,
  lastActiveAt: '2024-01-20T15:30:00Z',
  
  // Member Achievements
  badges: ['early_adopter', 'helpful_member', 'top_contributor'],
  achievements: [
    {
      type: 'first_post',
      earnedAt: '2024-01-16T10:00:00Z'
    },
    {
      type: 'helpful_member',
      earnedAt: '2024-01-18T14:30:00Z'
    }
  ],
  
  // Moderation History
  warnings: 0,
  strikes: 0,
  lastWarningAt: null,
  moderationNotes: '',
  
  // Custom Fields (community-specific)
  customFields: {
    expertise: 'Frontend Development',
    yearsExperience: 5,
    location: 'San Francisco, CA'
  }
});
```

### 8. Notifications (`onx_notifications`)

```javascript
gun.get('onx_notifications').get(userId).get(notificationId).put({
  // Core Notification Data
  id: 'notification_id',
  type: 'message', // message, like, comment, follow, mention, community, system
  subtype: 'new_message', // specific action within type
  
  // Content
  title: 'New message from Alice',
  content: 'Alice sent you a message',
  summary: 'Hey! How are you doing?', // preview text
  
  // Related Data
  fromUserId: 'alice',
  fromUserName: 'Alice Johnson',
  fromUserAvatar: 'https://example.com/avatar.jpg',
  
  relatedId: 'message_id', // ID of related object
  relatedType: 'message', // message, post, comment, user, community
  
  // Status & Timing
  isRead: false,
  readAt: null,
  createdAt: '2024-01-20T15:30:00Z',
  expiresAt: '2024-02-20T15:30:00Z', // auto-cleanup old notifications
  
  // Action Data
  actionUrl: '/messages?chat=alice',
  actionText: 'View Message',
  actionType: 'navigate', // navigate, api_call, modal
  
  // Grouping (for similar notifications)
  groupId: 'likes_group_123',
  groupCount: 5, // "Alice and 4 others liked your post"
  
  // Priority & Delivery
  priority: 'normal', // low, normal, high, urgent
  channels: ['in_app', 'push'], // in_app, push, email, sms
  
  // Rich Content
  image: 'https://example.com/notification-image.jpg',
  icon: 'message',
  color: '#3b82f6',
  
  // Interaction Tracking
  isClicked: false,
  clickedAt: null,
  
  // Metadata
  deviceId: 'device_123',
  platform: 'web', // web, ios, android
  userAgent: 'Mozilla/5.0...'
});
```

### 9. User Preferences (`onx_preferences`)

```javascript
gun.get('onx_preferences').get(userId).put({
  // Notification Settings
  notifications: {
    messages: {
      enabled: true,
      sound: true,
      vibration: true,
      preview: true
    },
    likes: {
      enabled: true,
      sound: false,
      groupSimilar: true
    },
    comments: {
      enabled: true,
      onMyPosts: true,
      onMyComments: true
    },
    follows: {
      enabled: true,
      newFollowers: true,
      friendSuggestions: false
    },
    mentions: {
      enabled: true,
      inPosts: true,
      inComments: true
    },
    communities: {
      enabled: true,
      newPosts: false,
      events: true,
      announcements: true
    },
    system: {
      enabled: true,
      updates: true,
      maintenance: true,
      security: true
    }
  },
  
  // Privacy Settings
  privacy: {
    showOnlineStatus: true,
    allowMessages: 'everyone', // everyone, friends, nobody
    showEmail: false,
    showPhone: false,
    showLocation: true,
    profileVisibility: 'public', // public, friends, private
    searchable: true,
    allowTagging: 'friends', // everyone, friends, nobody
    showInSuggestions: true
  },
  
  // Content Settings
  content: {
    autoPlayVideos: true,
    showSensitiveContent: false,
    defaultPostVisibility: 'public',
    allowComments: true,
    allowShares: true,
    contentLanguages: ['en', 'es'],
    hideBlockedUsers: true
  },
  
  // App Settings
  app: {
    theme: 'light', // light, dark, auto
    language: 'en',
    timezone: 'America/Los_Angeles',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h', // 12h, 24h
    currency: 'USD'
  },
  
  // Accessibility
  accessibility: {
    fontSize: 'medium', // small, medium, large, extra_large
    highContrast: false,
    reduceMotion: false,
    screenReader: false,
    altTextRequired: false
  },
  
  // Data & Storage
  data: {
    autoDownloadImages: 'wifi', // always, wifi, never
    autoDownloadVideos: 'never',
    cacheSize: '500MB',
    dataUsageWarning: true
  },
  
  // Security
  security: {
    twoFactorEnabled: false,
    loginAlerts: true,
    sessionTimeout: 30, // days
    allowMultipleSessions: true,
    biometricLogin: false
  },
  
  // Experimental Features
  experimental: {
    betaFeatures: false,
    analyticsOptIn: true,
    crashReporting: true
  }
});
```

### 10. Analytics & Metrics (`onx_analytics`)

```javascript
// User Activity Analytics
gun.get('onx_analytics').get('user_activity').get(userId).get(date).put({
  date: '2024-01-20',
  
  // Basic Activity
  messagesCount: 15,
  postsCount: 2,
  commentsCount: 8,
  likesGiven: 25,
  likesReceived: 18,
  sharesGiven: 3,
  sharesReceived: 7,
  
  // Time Metrics
  timeSpent: 3600, // seconds
  sessionsCount: 3,
  avgSessionDuration: 1200, // seconds
  
  // Engagement
  profileViews: 45,
  followersGained: 3,
  followersLost: 1,
  connectionsCount: 2,
  
  // Content Performance
  postViews: 234,
  postEngagementRate: 0.15,
  topPerformingPost: 'post_id_123',
  
  // Community Activity
  communitiesJoined: 1,
  communityPostsCount: 3,
  communityEngagement: 12
});

// App-wide Metrics
gun.get('onx_analytics').get('app_metrics').get(date).put({
  date: '2024-01-20',
  
  // User Metrics
  activeUsers: 1250,
  newUsers: 45,
  returningUsers: 1205,
  userRetentionRate: 0.85,
  
  // Content Metrics
  totalMessages: 15000,
  totalPosts: 890,
  totalComments: 2340,
  totalLikes: 12500,
  
  // Engagement Metrics
  avgSessionTime: 1800, // seconds
  avgPostsPerUser: 0.71,
  avgCommentsPerPost: 2.6,
  avgLikesPerPost: 14.0,
  
  // Community Metrics
  activeCommunities: 45,
  newCommunities: 2,
  avgMembersPerCommunity: 278,
  
  // Performance Metrics
  avgLoadTime: 1.2, // seconds
  errorRate: 0.02,
  uptime: 0.999,
  
  // Platform Distribution
  webUsers: 650,
  mobileUsers: 600,
  desktopUsers: 0
});

// Content Analytics
gun.get('onx_analytics').get('content').get(contentId).put({
  contentId: 'post_123',
  contentType: 'post',
  
  // View Metrics
  views: 1250,
  uniqueViews: 890,
  viewDuration: 45, // average seconds
  
  // Engagement Metrics
  likes: 89,
  comments: 23,
  shares: 12,
  bookmarks: 34,
  engagementRate: 0.18,
  
  // Audience Analytics
  topCountries: ['US', 'UK', 'CA'],
  topCities: ['San Francisco', 'New York', 'London'],
  ageGroups: {
    '18-24': 0.25,
    '25-34': 0.45,
    '35-44': 0.20,
    '45+': 0.10
  },
  
  // Performance Over Time
  hourlyViews: [12, 15, 23, 45, 67, 89, 123, 156, 134, 98, 76, 54],
  peakHour: 7, // 7 AM
  
  // Referral Sources
  referralSources: {
    direct: 0.45,
    search: 0.25,
    social: 0.20,
    other: 0.10
  }
});
```

### 11. Events (`onx_events`)

```javascript
gun.get('onx_events').get(eventId).put({
  // Core Event Data
  id: 'event_id',
  title: 'React Meetup - Building Modern UIs',
  description: 'Join us for an evening of React discussions, networking, and learning...',
  
  // Event Details
  startDate: '2024-02-15T18:00:00Z',
  endDate: '2024-02-15T21:00:00Z',
  timezone: 'America/Los_Angeles',
  
  // Location
  location: {
    type: 'physical', // physical, virtual, hybrid
    name: 'Tech Hub SF',
    address: '123 Tech Street, San Francisco, CA 94105',
    coordinates: [37.7749, -122.4194],
    virtualLink: null, // for virtual events
    instructions: 'Enter through the main lobby'
  },
  
  // Organization
  organizer: 'user123',
  coOrganizers: ['user456', 'user789'],
  communityId: 'community_123', // if organized by a community
  
  // Attendance
  maxAttendees: 100,
  attendeesCount: 45,
  waitlistCount: 12,
  isWaitlistEnabled: true,
  
  // Event Settings
  isPublic: true,
  requiresApproval: false,
  allowsGuestInvites: true,
  isRecurring: false,
  
  // Recurring Event Data
  recurrence: {
    pattern: 'weekly', // daily, weekly, monthly, yearly
    interval: 1, // every 1 week
    daysOfWeek: [2], // Tuesday (0 = Sunday)
    endDate: '2024-12-31T23:59:59Z'
  },
  
  // Content
  image: 'https://example.com/event-banner.jpg',
  tags: ['React', 'JavaScript', 'Networking'],
  category: 'Technology',
  
  // Pricing
  isFree: true,
  price: 0,
  currency: 'USD',
  ticketTypes: [
    {
      id: 'general',
      name: 'General Admission',
      price: 0,
      available: 55,
      description: 'Standard event access'
    }
  ],
  
  // Agenda
  agenda: [
    {
      time: '18:00',
      title: 'Registration & Networking',
      duration: 30,
      speaker: null
    },
    {
      time: '18:30',
      title: 'Building Modern UIs with React',
      duration: 45,
      speaker: 'user123',
      description: 'Deep dive into modern React patterns'
    }
  ],
  
  // Speakers
  speakers: [
    {
      userId: 'user123',
      name: 'John Doe',
      title: 'Senior React Developer',
      bio: 'React expert with 5+ years experience',
      avatar: 'https://example.com/speaker.jpg'
    }
  ],
  
  // Metadata
  createdAt: '2024-01-20T10:00:00Z',
  updatedAt: '2024-01-22T15:30:00Z',
  
  // Status
  status: 'published', // draft, published, cancelled, completed
  
  // Engagement
  viewsCount: 234,
  sharesCount: 12,
  
  // Post-Event
  recordingUrl: null, // for virtual events
  photosUrl: null,
  feedbackSurveyUrl: null,
  
  // Moderation
  isReported: false,
  reportCount: 0
});
```

### 12. Event Attendees (`onx_event_attendees`)

```javascript
gun.get('onx_event_attendees').get(eventId).get(userId).put({
  // Attendance Status
  status: 'attending', // attending, maybe, not_attending, waitlist
  rsvpAt: '2024-01-22T10:00:00Z',
  
  // Ticket Information
  ticketId: 'ticket_123',
  ticketType: 'general',
  checkedIn: false,
  checkedInAt: null,
  
  // Guest Information
  guestCount: 1,
  guestNames: ['Jane Doe'],
  
  // Preferences
  dietaryRestrictions: ['vegetarian'],
  accessibilityNeeds: [],
  
  // Communication
  allowsEventUpdates: true,
  allowsReminders: true,
  
  // Networking
  isOpenToNetworking: true,
  interests: ['React', 'Frontend'],
  
  // Feedback (post-event)
  rating: null, // 1-5 stars
  feedback: null,
  wouldRecommend: null
});
```

### 13. Stories (`onx_stories`)

```javascript
gun.get('onx_stories').get(storyId).put({
  // Core Story Data
  id: 'story_id',
  userId: 'user123',
  
  // Content
  type: 'image', // image, video, text
  content: 'https://example.com/story-image.jpg',
  text: 'Having a great day! ☀️',
  backgroundColor: '#ff6b6b',
  
  // Media Properties
  duration: 5, // seconds for auto-advance
  width: 1080,
  height: 1920,
  
  // Timing
  createdAt: '2024-01-20T15:30:00Z',
  expiresAt: '2024-01-21T15:30:00Z', // 24 hours
  
  // Privacy
  visibility: 'public', // public, friends, close_friends, custom
  allowedViewers: [], // for custom visibility
  
  // Interactions
  viewsCount: 45,
  reactionsCount: 12,
  repliesCount: 3,
  
  // Features
  allowsReplies: true,
  allowsReactions: true,
  allowsScreenshot: true,
  
  // Location
  location: {
    name: 'San Francisco, CA',
    coordinates: [37.7749, -122.4194]
  },
  
  // Music/Audio
  music: {
    title: 'Song Title',
    artist: 'Artist Name',
    url: 'https://example.com/music.mp3',
    startTime: 30 // seconds
  },
  
  // Stickers/Effects
  stickers: [
    {
      type: 'emoji',
      content: '🎉',
      x: 0.5,
      y: 0.3,
      scale: 1.2
    }
  ],
  
  // Highlights
  isHighlighted: false,
  highlightTitle: null,
  highlightCover: null
});
```

### 14. Story Views (`onx_story_views`)

```javascript
gun.get('onx_story_views').get(storyId).get(viewerId).put({
  viewerId: 'user456',
  viewedAt: '2024-01-20T16:00:00Z',
  viewDuration: 4.5, // seconds
  isComplete: true, // watched full duration
  
  // Interaction
  reacted: false,
  replied: false,
  screenshot: false
});
```

### 15. Hashtags (`onx_hashtags`)

```javascript
gun.get('onx_hashtags').get(hashtag).put({
  tag: 'react',
  displayName: '#React',
  
  // Usage Statistics
  usageCount: 1250,
  postsCount: 890,
  commentsCount: 360,
  
  // Trending Data
  trendingScore: 85,
  weeklyGrowth: 0.15,
  
  // Metadata
  createdAt: '2023-01-01T00:00:00Z',
  lastUsedAt: '2024-01-20T15:30:00Z',
  
  // Moderation
  isBlocked: false,
  isSensitive: false,
  
  // Related Tags
  relatedTags: ['javascript', 'frontend', 'webdev'],
  
  // Category
  category: 'Technology'
});
```

## Data Access Patterns & Examples

### 1. Real-time User Presence

```javascript
// Listen for user status changes
gun.get('onx_users').map().on((userData, username) => {
  if (userData && userData.isOnline !== undefined) {
    updateUserPresence(username, userData.isOnline, userData.lastSeen);
  }
});

// Update own presence
const updatePresence = (isOnline) => {
  gun.get('onx_users').get(currentUser.username).get('isOnline').put(isOnline);
  gun.get('onx_users').get(currentUser.username).get('lastSeen').put(new Date().toISOString());
};
```

### 2. Real-time Messages

```javascript
// Listen for new messages in a chat
const chatId = getChatId(user1, user2);
gun.get('onx_chats').get(chatId).map().on((messageData, messageId) => {
  if (messageData && messageData.text) {
    addMessageToChat(messageData);
    
    // Update unread count if not current chat
    if (currentChatId !== chatId) {
      incrementUnreadCount(chatId);
    }
  }
});

// Send a message
const sendMessage = (chatId, text, sender) => {
  const messageId = generateId();
  const message = {
    id: messageId,
    text,
    sender,
    senderName: currentUser.fullName,
    timestamp: Date.now(),
    chatId,
    type: 'text',
    isDelivered: true,
    isRead: false
  };
  
  gun.get('onx_chats').get(chatId).get(messageId).put(message);
};
```

### 3. User Search & Discovery

```javascript
// Search users by name, username, or bio
const searchUsers = (query) => {
  const results = [];
  gun.get('onx_users').map().once((userData, username) => {
    if (userData && (
      userData.fullName.toLowerCase().includes(query.toLowerCase()) ||
      username.toLowerCase().includes(query.toLowerCase()) ||
      (userData.bio && userData.bio.toLowerCase().includes(query.toLowerCase()))
    )) {
      results.push({
        username,
        fullName: userData.fullName,
        avatar: userData.avatar,
        bio: userData.bio,
        isOnline: userData.isOnline
      });
    }
  });
  return results;
};
```

### 4. Feed Generation

```javascript
// Get posts from followed users
const generateFeed = async (userId, limit = 20) => {
  const feedPosts = [];
  
  // Get user's following list
  gun.get('onx_connections').get(userId).map().once((connection, targetUserId) => {
    if (connection && connection.status === 'following') {
      // Get posts from this user
      gun.get('onx_posts').map().once((postData, postId) => {
        if (postData && postData.userId === targetUserId) {
          feedPosts.push({
            ...postData,
            id: postId
          });
        }
      });
    }
  });
  
  // Sort by creation date and limit
  return feedPosts
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, limit);
};
```

### 5. Community Management

```javascript
// Join a community
const joinCommunity = (communityId, userId) => {
  gun.get('onx_community_members').get(communityId).get(userId).put({
    role: 'member',
    status: 'active',
    joinedAt: new Date().toISOString(),
    isNotificationsEnabled: true,
    contributionScore: 0
  });
  
  // Update member count
  gun.get('onx_communities').get(communityId).get('memberCount').once((count) => {
    gun.get('onx_communities').get(communityId).get('memberCount').put((count || 0) + 1);
  });
};

// Get community posts
const getCommunityPosts = (communityId) => {
  const posts = [];
  gun.get('onx_posts').map().once((postData, postId) => {
    if (postData && postData.communityId === communityId) {
      posts.push({ ...postData, id: postId });
    }
  });
  return posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};
```

## Security Considerations

### 1. Data Validation

```javascript
// Validate user data before storing
const validateUser = (userData) => {
  const errors = [];
  
  if (!userData.username || userData.username.length < 3 || userData.username.length > 20) {
    errors.push('Username must be 3-20 characters');
  }
  
  if (!userData.fullName || userData.fullName.length < 2) {
    errors.push('Full name must be at least 2 characters');
  }
  
  if (userData.email && !isValidEmail(userData.email)) {
    errors.push('Invalid email format');
  }
  
  return errors;
};

// Sanitize content
const sanitizeContent = (content) => {
  return content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
};
```

### 2. Access Control

```javascript
// Check permissions before operations
const canSendMessage = (fromUser, toUser) => {
  // Check if user allows messages
  if (!toUser.allowMessages) return false;
  
  // Check if user is blocked
  return !isBlocked(fromUser.id, toUser.id);
};

const canViewProfile = (viewerId, profileUserId) => {
  gun.get('onx_users').get(profileUserId).once((userData) => {
    if (!userData) return false;
    
    switch (userData.profileVisibility) {
      case 'public':
        return true;
      case 'friends':
        return isFollowing(viewerId, profileUserId);
      case 'private':
        return viewerId === profileUserId;
      default:
        return false;
    }
  });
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

// Rate limiting for posts
const postRateLimit = new Map();

const canCreatePost = (userId) => {
  const now = Date.now();
  const userLimit = postRateLimit.get(userId) || { count: 0, resetTime: now };
  
  if (now > userLimit.resetTime) {
    userLimit.count = 0;
    userLimit.resetTime = now + 3600000; // 1 hour
  }
  
  if (userLimit.count >= 5) { // 5 posts per hour
    return false;
  }
  
  userLimit.count++;
  postRateLimit.set(userId, userLimit);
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

// Infinite scroll for posts
const getPostsPaginated = (userId, lastPostId = null, limit = 10) => {
  const posts = [];
  let foundLastPost = !lastPostId;
  
  gun.get('onx_posts').map().once((postData, postId) => {
    if (postData && postData.userId === userId) {
      if (!foundLastPost) {
        if (postId === lastPostId) {
          foundLastPost = true;
        }
        return;
      }
      
      if (posts.length < limit) {
        posts.push({ ...postData, id: postId });
      }
    }
  });
  
  return posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};
```

### 2. Caching Strategy

```javascript
// Implement local caching with TTL
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const getCachedUser = (username) => {
  const cached = cache.get(`user:${username}`);
  
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  
  gun.get('onx_users').get(username).once((userData) => {
    if (userData) {
      cache.set(`user:${username}`, {
        data: userData,
        timestamp: Date.now()
      });
    }
  });
  
  return cached?.data || null;
};

// Cache cleanup
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of cache.entries()) {
    if (now - value.timestamp > CACHE_TTL) {
      cache.delete(key);
    }
  }
}, 60000); // cleanup every minute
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

// Batch notification creation
const createBatchNotifications = (notifications) => {
  notifications.forEach(notification => {
    const notificationId = generateId();
    gun.get('onx_notifications')
      .get(notification.userId)
      .get(notificationId)
      .put({
        ...notification,
        id: notificationId,
        createdAt: new Date().toISOString()
      });
  });
};
```

## Deployment & Scaling

### 1. Relay Peers Configuration

```javascript
// Configure multiple relay peers for redundancy
const peers = [
  'https://gun-manhattan.herokuapp.com/gun',
  'https://relay.peer.ooo/gun',
  'https://peer.wallie.io/gun',
  'https://relay.129.153.59.37.nip.io/gun',
  'wss://your-custom-relay.com/gun'
];

const gun = Gun({ 
  peers,
  localStorage: false, // disable for server environments
  radisk: true, // enable for better performance
  multicast: false // disable for production
});
```

### 2. Data Backup & Sync

```javascript
// Implement periodic data backup
const backupUserData = (userId) => {
  const backup = {
    timestamp: new Date().toISOString(),
    user: null,
    posts: [],
    messages: [],
    connections: []
  };
  
  // Backup user data
  gun.get('onx_users').get(userId).once((userData) => {
    backup.user = userData;
  });
  
  // Backup posts
  gun.get('onx_posts').map().once((postData, postId) => {
    if (postData && postData.userId === userId) {
      backup.posts.push({ ...postData, id: postId });
    }
  });
  
  // Store backup in external storage
  storeBackup(`user_${userId}_${Date.now()}`, backup);
};

// Sync data across multiple Gun instances
const syncData = (sourceGun, targetGun) => {
  sourceGun.get('onx_users').map().on((userData, username) => {
    if (userData) {
      targetGun.get('onx_users').get(username).put(userData);
    }
  });
};
```

### 3. Monitoring & Health Checks

```javascript
// Monitor Gun.js performance and connectivity
const monitoring = {
  peerCount: 0,
  lastSync: null,
  errors: [],
  performance: {
    avgWriteTime: 0,
    avgReadTime: 0,
    operations: 0
  }
};

gun.on('hi', (peer) => {
  monitoring.peerCount++;
  monitoring.lastSync = new Date().toISOString();
  console.log('Connected to peer:', peer);
});

gun.on('bye', (peer) => {
  monitoring.peerCount--;
  console.log('Disconnected from peer:', peer);
});

// Performance monitoring
const measureOperation = (operation) => {
  const start = performance.now();
  
  return operation().then(result => {
    const duration = performance.now() - start;
    monitoring.performance.operations++;
    
    // Update running average
    const total = monitoring.performance.avgWriteTime * (monitoring.performance.operations - 1);
    monitoring.performance.avgWriteTime = (total + duration) / monitoring.performance.operations;
    
    return result;
  });
};

// Health check endpoint
const getHealthStatus = () => {
  return {
    status: monitoring.peerCount > 0 ? 'healthy' : 'degraded',
    peerCount: monitoring.peerCount,
    lastSync: monitoring.lastSync,
    errorCount: monitoring.errors.length,
    performance: monitoring.performance
  };
};
```

## Migration & Versioning

### 1. Schema Versioning

```javascript
// Version your data structures
const SCHEMA_VERSION = '2.1.0';

const createUser = (userData) => {
  gun.get('onx_users').get(userData.username).put({
    ...userData,
    _schemaVersion: SCHEMA_VERSION,
    _createdAt: new Date().toISOString()
  });
};

// Check and migrate data
const checkSchemaVersion = (data) => {
  if (!data._schemaVersion) {
    return migrateFromV1(data);
  }
  
  if (data._schemaVersion < '2.0.0') {
    return migrateToV2(data);
  }
  
  return data;
};
```

### 2. Data Migration

```javascript
// Migrate old data to new schema
const migrateUserData = (userData) => {
  if (!userData._schemaVersion || userData._schemaVersion < '2.0.0') {
    // Add new fields introduced in v2.0.0
    return {
      ...userData,
      interests: userData.interests || [],
      skills: userData.skills || [],
      trustScore: 50, // default trust score
      _schemaVersion: '2.0.0'
    };
  }
  
  if (userData._schemaVersion < '2.1.0') {
    // Add notification preferences
    return {
      ...userData,
      notificationSettings: {
        messages: true,
        likes: true,
        comments: true,
        follows: true,
        mentions: true,
        communities: true
      },
      _schemaVersion: '2.1.0'
    };
  }
  
  return userData;
};

// Batch migration
const migrateAllUsers = () => {
  gun.get('onx_users').map().once((userData, username) => {
    if (userData && (!userData._schemaVersion || userData._schemaVersion < SCHEMA_VERSION)) {
      const migratedData = migrateUserData(userData);
      gun.get('onx_users').get(username).put(migratedData);
      console.log(`Migrated user: ${username}`);
    }
  });
};
```

This comprehensive Gun.js schema provides a solid foundation for building a scalable, real-time social application with decentralized data storage, real-time synchronization, and robust feature support. The schema covers all major social media features while maintaining flexibility for future enhancements.