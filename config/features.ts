export const FEATURES = {
  // Authentication features
  AUTH: {
    SOCIAL_LOGIN: false,
    TWO_FACTOR: false,
    EMAIL_VERIFICATION: false,
    PASSWORD_RESET: true,
  },

  // Messaging features
  MESSAGING: {
    REAL_TIME: true,
    FILE_SHARING: false,
    VOICE_MESSAGES: false,
    GROUP_CHATS: false,
    MESSAGE_REACTIONS: false,
  },

  // Social features
  SOCIAL: {
    POSTS: true,
    COMMENTS: true,
    LIKES: true,
    SHARES: false,
    STORIES: false,
    LIVE_STREAMING: false,
  },

  // Admin features
  ADMIN: {
    USER_MANAGEMENT: true,
    ROLE_MANAGEMENT: true,
    CONTENT_MODERATION: false,
    ANALYTICS: false,
    SYSTEM_SETTINGS: false,
  },

  // Community features
  COMMUNITIES: {
    CREATE_COMMUNITIES: true,
    JOIN_COMMUNITIES: true,
    COMMUNITY_POSTS: false,
    COMMUNITY_EVENTS: false,
    COMMUNITY_ROLES: false,
  },

  // Notification features
  NOTIFICATIONS: {
    // Toggle push notifications across web and native. Set to false to disable.
    PUSH_NOTIFICATIONS: true,
    EMAIL_NOTIFICATIONS: false,
    IN_APP_NOTIFICATIONS: true,
    NOTIFICATION_PREFERENCES: true,
  },
};

export const isFeatureEnabled = (feature: string): boolean => {
  const keys = feature.split('.');
  let current: any = FEATURES;
  
  for (const key of keys) {
    if (current[key] === undefined) return false;
    current = current[key];
  }
  
  return current === true;
};