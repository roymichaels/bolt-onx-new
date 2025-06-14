// Legacy types for backward compatibility
import { User } from './user';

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