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
  role?: import('./roles').UserRole;
  kycStatus?: 'unverified' | 'pending' | 'verified' | 'premium' | 'banned';
  kycLevel?: number;
  kycExpiresAt?: string;
  reputationScore?: number;
  lastKYCUpdate?: string;
  verificationHistory?: string[];
}

export interface AuthUser {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  token: string;
  tokenExpiresAt?: string;
  tenantId?: string;
  role?: import('./roles').UserRole;
  kycStatus?: 'unverified' | 'pending' | 'verified' | 'premium' | 'banned';
  kycLevel?: number;
  kycExpiresAt?: string;
  reputationScore?: number;
  lastKYCUpdate?: string;
  verificationHistory?: string[];
}

export interface UserProfile extends User {
  isFollowing?: boolean;
  isBlocked?: boolean;
  mutualConnections?: number;
}

