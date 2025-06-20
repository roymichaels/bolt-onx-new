import { UserRole } from '@/types';

export const formatTimeAgo = (dateString: string): string => {
  if (!dateString) return 'Unknown time';
  
  try {
    const now = new Date();
    const date = new Date(dateString);
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      console.warn('Invalid date string:', dateString);
      return 'Invalid date';
    }
    
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 5) {
      return 'Just now';
    }

    if (diffInSeconds < 60) {
      return `${diffInSeconds}s ago`;
    }

    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) {
      return `${diffInMinutes}m ago`;
    }

    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    }

    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) {
      return `${diffInDays}d ago`;
    }

    const diffInWeeks = Math.floor(diffInDays / 7);
    if (diffInWeeks < 4) {
      return `${diffInWeeks}w ago`;
    }

    const diffInMonths = Math.floor(diffInDays / 30);
    if (diffInMonths < 12) {
      return `${diffInMonths}mo ago`;
    }

    const diffInYears = Math.floor(diffInDays / 365);
    return `${diffInYears}y ago`;
  } catch (error) {
    console.error('Error formatting date:', error, dateString);
    return 'Unknown time';
  }
};

export const formatNumber = (num: number): string => {
  if (num < 1000) return num.toString();
  if (num < 1000000) return `${(num / 1000).toFixed(1)}K`;
  return `${(num / 1000000).toFixed(1)}M`;
};

export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};


export const validateUsername = (username: string): boolean => {
  const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
  return usernameRegex.test(username);
};

export const truncateText = (text: string, maxLength: number): string => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substr(0, maxLength) + '...';
};

export const getInitials = (name: string): string => {
  if (!name) return '';
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .substr(0, 2);
};

// Format a date string to a readable format
export const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  
  try {
    const date = new Date(dateString);
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      console.warn('Invalid date string:', dateString);
      return 'Invalid date';
    }
    
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch (error) {
    console.error('Error formatting date:', error, dateString);
    return 'Invalid date';
  }
};

// Format a timestamp to a readable time
export const formatTime = (timestamp: number | string): string => {
  if (!timestamp) return '';
  
  try {
    const date = typeof timestamp === 'string' ? new Date(timestamp) : new Date(timestamp);
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      console.warn('Invalid timestamp:', timestamp);
      return 'Invalid time';
    }
    
    return date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch (error) {
    console.error('Error formatting time:', error, timestamp);
    return 'Invalid time';
  }
};

export const isAdminOrAbove = (role?: UserRole): boolean => {
  if (!role) return false;
  return role === UserRole.SuperAdmin || role.includes('admin');
};

export interface RolePermissions {
  canCreatePosts: boolean;
  canSendMessages: boolean;
  canModerateContent: boolean;
  canManageUsers: boolean;
  canManageSystem?: boolean;
}

export const ROLE_PERMISSIONS: Record<string, RolePermissions> = {
  user: {
    canCreatePosts: true,
    canSendMessages: true,
    canModerateContent: false,
    canManageUsers: false,
  },
  moderator: {
    canCreatePosts: true,
    canSendMessages: true,
    canModerateContent: true,
    canManageUsers: false,
  },
  admin: {
    canCreatePosts: true,
    canSendMessages: true,
    canModerateContent: true,
    canManageUsers: true,
  },
  superadmin: {
    canCreatePosts: true,
    canSendMessages: true,
    canModerateContent: true,
    canManageUsers: true,
    canManageSystem: true,
  },
};

export const hasPermission = (
  user: { role?: UserRole } | UserRole | null | undefined,
  permission: keyof RolePermissions
): boolean => {
  const role = typeof user === 'string' ? (user as UserRole) : user?.role;
  if (!role) return false;
  const perms = ROLE_PERMISSIONS[role];
  return perms ? !!perms[permission] : false;
};

export const getRandomAvatarColor = (): string => {
  const palette = [
    '#FFB703',
    '#219EBC',
    '#FB5607',
    '#FF006E',
    '#8338EC',
    '#3A86FF',
  ];
  return palette[Math.floor(Math.random() * palette.length)];
};

// Use a global cache so dynamically loaded chunks share the same color map
// across the entire app session.
const globalCacheKey = '__onxAvatarColorCache__';
const avatarColorCache: Record<string, string> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any)[globalCacheKey] || {};
// @ts-ignore - storing on global object
(globalThis as any)[globalCacheKey] = avatarColorCache;

export const getSessionAvatarColor = (key: string): string => {
  if (!key) {
    return getRandomAvatarColor();
  }

  if (!avatarColorCache[key]) {
    avatarColorCache[key] = getRandomAvatarColor();
  }

  return avatarColorCache[key];
};

// Remove keys with undefined values from an object recursively
export const removeUndefinedFields = <T extends Record<string, any>>(obj: T): T => {
  return Object.entries(obj).reduce((acc, [key, value]) => {
    if (value !== undefined) {
      // Recursively process nested objects
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        acc[key] = removeUndefinedFields(value as Record<string, any>);
      } else {
        acc[key] = value;
      }
    }
    return acc as T;
  }, {} as T);
};

// Convert a string to a URL-friendly slug
export const generateSlug = (text: string): string => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
};
