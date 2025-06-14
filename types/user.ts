export interface User {
  id: string;
  username: string;
  email?: string;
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
}

export interface AuthUser {
  id: string;
  username: string;
  email?: string;
  fullName: string;
  avatar?: string;
  token: string;
  role?: string;
}

export interface UserProfile extends User {
  isFollowing?: boolean;
  isBlocked?: boolean;
  mutualConnections?: number;
}