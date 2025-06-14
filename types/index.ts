export interface User {
  id: string;
  username: string;
  email: string;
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

export interface Post {
  id: string;
  userId: string;
  user: User;
  content: string;
  images?: string[];
  createdAt: string;
  updatedAt: string;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  user: User;
  content: string;
  createdAt: string;
  likesCount: number;
  isLiked: boolean;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  type: 'text' | 'image' | 'voice';
  timestamp: string;
  isRead: boolean;
  isDelivered: boolean;
}

export interface Chat {
  id: string;
  participants: User[];
  lastMessage?: Message;
  unreadCount: number;
  updatedAt: string;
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
  connectedUser: User;
  status: 'pending' | 'accepted' | 'blocked';
  createdAt: string;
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

export interface AdminRole {
  role: 'superadmin' | 'admin' | 'business' | 'community' | 'client' | 'vip' | 'customer' | 'user';
  status: 'active' | 'suspended' | 'banned';
  permissions: string[];
  grantedAt: string;
  grantedBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  success: boolean;
}