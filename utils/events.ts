export interface EventPayloads {
  postCreated: import('../types').Post;
  userLoggedIn: import('../types').AuthUser;
  userLoggedOut: import('../types').AuthUser | null;
  businessFollowed: { businessId: string; userId: string };
  businessProductCreated: import('../types/business').BusinessProduct;
  notificationCreated: import('../types').Notification;
  commentCreated: import('../types').Comment;
  channelPostCreated: import('../types').ChannelPost;
  kycStatusUpdated: import('../types/kyc').KYCVerification;
  driver_location_changed: {
    driverId: string;
    location: import('../types/delivery').LocationCoordinates;
  };
  user_location_updated: {
    username: string;
    location: import('../types/delivery').LocationCoordinates;
  };
  openProfileModal: {
    username: string;
    fullName: string;
    avatar?: string | null;
    role?: import('../types').UserRole;
    isOnline?: boolean;
    lastSeen?: string;
    joinedAt: string;
    interests?: string[];
    location?: string;
    bio?: string;
  };
}

export type EventName = keyof EventPayloads;
