import { User } from './user';

// Re-export all types
export type { ApiResponse, PaginatedResponse, ApiError } from './api';
export type { User, AuthUser, UserProfile } from './user';
export type { Message, Chat, ChatParticipant, ContactCard } from './message';
export { UserRole } from './roles';

export type {
  Business,
  BusinessPost,
  BusinessReview,
  BusinessFollower,
} from './business';

export type { CryptoSettings } from './payment';
export type { Order } from './order';
export type {
  SystemSettings,
  VendorSettings,
  DriverSettings,
} from './settings';
export type {
  KYCVerification,
  UserReputation,
  CrossBusinessActivity,
} from './kyc';

// Post types
export interface Post {
  id: string;
  userId: string;
  tenantId: string;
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
  /** If true, only verified users can view this post */
  verifiedOnly?: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  tenantId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  timestamp: string;
  likesCount: number;
  isLiked: boolean;
  parentCommentId?: string;
}

export interface Community {
  id: string;
  name: string;
  description: string;
  image?: string;
  category: string;
  memberCount: number;
  isPrivate: boolean;
  createdBy: string;
  createdAt: string;
  tags: string[];
  isMember: boolean;
}

export interface Connection {
  id: string;
  userId: string;
  connectedUserId: string;
  connectedUser?: User;
  status: 'pending' | 'accepted' | 'blocked';
  createdAt: string;
}

export type { Notification } from './notification';
export type { Story } from './story';
export type { Banner } from './banner';
export type {
  LocationCoordinates,
  DriverInfo,
  DeliveryAssignment,
} from './delivery';
export type { Channel, ChannelPost } from './channel';
export type { PWAConfig } from './PWAConfig';
export type { PWADeployment } from './PWADeployment';
