export interface User {
  id: string;
  username: string;
  fullName: string;
  bio?: string;
  avatar?: string;
  location?: string;
  interests: string[];
  skills: string[];
  joinedAt: string;
  isOnline: boolean;
  lastSeen: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  role?: string;
  kycStatus?: 'pending' | 'approved' | 'rejected';
  kycVerificationId?: string;
  kycExpiresAt?: string;
}

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  token: string;
  role?: string;
  kycStatus?: 'pending' | 'approved' | 'rejected';
  kycVerificationId?: string;
  kycExpiresAt?: string;
}

export interface UserProfile extends User {
  isFollowing?: boolean;
  isBlocked?: boolean;
  mutualConnections?: number;
}