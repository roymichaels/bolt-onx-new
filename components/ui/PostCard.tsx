import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Platform } from 'react-native';
import { Heart, MessageSquare, Bookmark, MapPin, MoveVertical as MoreVertical, CreditCard as Edit2, Trash2 } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import Avatar from '@/components/ui/Avatar';
import PostCarousel from '@/components/organisms/PostCarousel/PostCarousel';
import { formatTimeAgo } from '@/utils/helpers';

interface Post {
  id: string;
  username: string;
  fullName: string;
  avatar?: string;
  content: string;
  images?: string[];
  timestamp?: string;
  createdAt: string;
  likes?: number;
  likesCount: number;
  comments?: number;
  commentsCount: number;
  isLiked: boolean;
  location?: string;
  tags?: string[];
}

interface PostCardProps {
  post: Post;
  currentUsername?: string;
  currentUserRole?: string;
  onLike: (postId: string) => void;
  onComment: (post: Post) => void;
  onBookmark: (postId: string) => void;
  onEdit?: (post: Post) => void;
  onDelete?: (postId: string) => void;
  isBookmarked: boolean;
  onUserPress?: (username: string) => void;
}

const { width } = Dimensions.get('window');
const MAX_POST_WIDTH = Platform.OS === 'web' ? Math.min(600, width * 0.9) : width;

export default function PostCard({
  post,
  currentUsername,
  currentUserRole,
  onLike,
  onComment,
  onBookmark,
  onEdit,
  onDelete,
  isBookmarked,
  onUserPress
}: PostCardProps) {
  const [showOptions, setShowOptions] = useState(false);

  const isOwnPost = currentUsername === post.username;
  const isSuperAdmin = currentUserRole === 'superadmin';
  const images = post.images || [];
  
  // Use timestamp if available, otherwise fall back to createdAt
  const displayDate = post.timestamp || post.createdAt;

  const handleUserPress = () => {
    if (onUserPress) {
      onUserPress(post.username);
    } else {
      // Dispatch event to open user profile modal
      if (typeof window !== 'undefined') {
        const event = new CustomEvent('openProfileModal', {
          detail: {
            username: post.username,
            fullName: post.fullName,
            avatar: post.avatar,
            isOnline: false,
            lastSeen: new Date().toISOString(),
            joinedAt: post.createdAt,
            interests: ['Cannabis', 'Wellness']
          }
        });
        window.dispatchEvent(event);
      }
    }
  };
  
  return (
    <View style={styles.postCardWrapper}>
      <View style={styles.postCard}>
        {/* Post Header */}
        <View style={styles.postHeader}>
          <TouchableOpacity style={styles.postUser} onPress={handleUserPress}>
            <Avatar 
              source={post.avatar} 
              name={post.fullName} 
              size="md" 
            />
            <View style={styles.postUserInfo}>
              <Text style={styles.postUserName}>{post.fullName}</Text>
              <Text style={styles.postUserHandle}>@{post.username}</Text>
            </View>
          </TouchableOpacity>
          
          <View style={styles.postHeaderRight}>
            <Text style={styles.postTime}>{formatTimeAgo(displayDate)}</Text>
            
            {(isOwnPost || isSuperAdmin) && (
              <TouchableOpacity
                style={styles.postOptionsButton}
                onPress={() => setShowOptions(!showOptions)}
              >
                <MoreVertical size={16} color={COLORS.neutral[300]} />
              </TouchableOpacity>
            )}
          </View>
        </View>
        
        {/* Images first, like Instagram */}
        {images.length > 0 && (
          <View style={styles.imageContainer}>
            <PostCarousel 
              images={images} 
              onImagePress={() => onComment(post)}
            />
          </View>
        )}
        
        {/* Post Content */}
        <TouchableOpacity onPress={() => onComment(post)}>
          <Text style={styles.postContent}>{post.content}</Text>
          
          {/* Location display */}
          {post.location && (
            <View style={styles.locationContainer}>
              <MapPin size={16} color={COLORS.primary[500]} />
              <Text style={styles.locationText}>{post.location}</Text>
            </View>
          )}
          
          {/* Tags display */}
          {post.tags && post.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {post.tags.map((tag, index) => (
                <View key={index} style={styles.tagItem}>
                  <Text style={styles.tagText}>#{tag}</Text>
                </View>
              ))}
            </View>
          )}
        </TouchableOpacity>
        
        {/* Post Actions */}
        <View style={styles.postActions}>
          <TouchableOpacity 
            style={styles.postAction}
            onPress={() => onLike(post.id)}
          >
            <Heart 
              size={20} 
              color={post.isLiked ? COLORS.error : COLORS.neutral[300]} 
              fill={post.isLiked ? COLORS.error : 'transparent'}
            />
            <Text style={[styles.postActionText, post.isLiked && styles.likedText]}>
              {post.likesCount || post.likes || 0}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.postAction}
            onPress={() => onComment(post)}
          >
            <MessageSquare size={20} color={COLORS.neutral[300]} />
            <Text style={styles.postActionText}>{post.commentsCount || post.comments || 0}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.postAction}
            onPress={() => onBookmark(post.id)}
          >
            <Bookmark 
              size={20} 
              color={isBookmarked ? COLORS.primary[500] : COLORS.neutral[300]} 
              fill={isBookmarked ? COLORS.primary[500] : 'transparent'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Options Menu - Moved outside the post card to ensure it appears on top */}
      {showOptions && (
        <View style={styles.postOptionsMenuOverlay}>
          <View style={styles.postOptionsMenu}>
            {onEdit && isOwnPost && (
              <TouchableOpacity
                style={styles.postOptionsItem}
                onPress={() => {
                  setShowOptions(false);
                  onEdit(post);
                }}
              >
                <Edit2 size={16} color={COLORS.primary[500]} />
                <Text style={styles.postOptionsText}>Edit</Text>
              </TouchableOpacity>
            )}
            
            {onDelete && (isOwnPost || isSuperAdmin) && (
              <TouchableOpacity
                style={styles.postOptionsItem}
                onPress={() => {
                  setShowOptions(false);
                  onDelete(post.id);
                }}
              >
                <Trash2 size={16} color={COLORS.error} />
                <Text style={[styles.postOptionsText, { color: COLORS.error }]}>Delete</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  postCardWrapper: {
    width: '100%',
    alignItems: 'center',
    marginBottom: SPACING.md,
    position: 'relative',
  },
  postCard: {
    backgroundColor: COLORS.neutral[100],
    width: '100%',
    maxWidth: MAX_POST_WIDTH,
    borderRadius: Platform.OS === 'web' ? BORDER_RADIUS.lg : 0,
    borderWidth: Platform.OS === 'web' ? 1 : 0,
    borderColor: COLORS.neutral[200],
    marginBottom: Platform.OS === 'web' ? SPACING.md : 8,
    overflow: 'hidden',
    ...Platform.select({
      web: {
        ...SHADOWS.sm,
      },
    }),
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  postUser: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  postUserInfo: {
    marginLeft: SPACING.sm,
  },
  postUserName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  postUserHandle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
  },
  postHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  postTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginRight: SPACING.xs,
  },
  postOptionsButton: {
    padding: SPACING.xs,
    zIndex: 1,
  },
  postOptionsMenuOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999, // Extremely high z-index to ensure it's above everything
    pointerEvents: 'box-none', // Allow touches to pass through except for the menu
  },
  postOptionsMenu: {
    position: 'absolute',
    top: SPACING.xl,
    right: '5%',
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xs,
    width: 120,
    zIndex: 10000, // Even higher z-index
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    ...SHADOWS.md, // Add shadow for better visibility
  },
  postOptionsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
  },
  postOptionsText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
  },
  postContent: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    lineHeight: 22,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  locationText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.primary[500],
    marginLeft: SPACING.xs,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  tagItem: {
    backgroundColor: COLORS.primary[500] + '10',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.xs,
    marginBottom: SPACING.xs,
  },
  tagText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  imageContainer: {
    width: '100%',
    marginBottom: SPACING.md,
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
  },
  postAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  postActionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginLeft: SPACING.xs,
  },
  likedText: {
    color: COLORS.error,
  },
});