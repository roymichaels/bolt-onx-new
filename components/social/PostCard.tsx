import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Heart, MessageCircle, Bookmark, Share } from 'lucide-react-native';
import { Post } from '@/types';
import Avatar from '@/components/ui/Avatar';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { formatTimeAgo, formatNumber } from '@/utils/helpers';

interface PostCardProps {
  post: Post;
  onLike?: () => void;
  onComment?: () => void;
  onBookmark?: () => void;
  onShare?: () => void;
  onUserPress?: () => void;
}

export default function PostCard({
  post,
  onLike,
  onComment,
  onBookmark,
  onShare,
  onUserPress,
}: PostCardProps) {
  // Use timestamp if available, otherwise fall back to createdAt
  const displayDate = post.timestamp || post.createdAt;

  return (
    <View style={styles.container}>
      {/* Header */}
      <TouchableOpacity style={styles.header} onPress={onUserPress} activeOpacity={0.7}>
        <Avatar
          source={post.user.avatar}
          name={post.user.fullName}
          size="md"
          showOnlineStatus
          isOnline={post.user.isOnline}
          onPress={onUserPress}
        />
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{post.user.fullName}</Text>
          <Text style={styles.userHandle}>@{post.user.username}</Text>
        </View>
        <Text style={styles.timestamp}>{formatTimeAgo(displayDate)}</Text>
      </TouchableOpacity>

      {/* Content */}
      <Text style={styles.content}>{post.content}</Text>

      {/* Images */}
      {post.images && post.images.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imagesContainer}>
          {post.images.map((image, index) => (
            <Image key={index} source={{ uri: image }} style={styles.postImage} />
          ))}
        </ScrollView>
      )}

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionButton} onPress={onLike} activeOpacity={0.7}>
          <Heart
            size={20}
            color={post.isLiked ? COLORS.error : COLORS.neutral[500]}
            fill={post.isLiked ? COLORS.error : 'transparent'}
          />
          <Text style={[styles.actionText, post.isLiked && styles.likedText]}>
            {formatNumber(post.likesCount)}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={onComment} activeOpacity={0.7}>
          <MessageCircle size={20} color={COLORS.neutral[500]} />
          <Text style={styles.actionText}>{formatNumber(post.commentsCount)}</Text>
        </TouchableOpacity>

        <View style={styles.rightActions}>
          <TouchableOpacity style={styles.actionButton} onPress={onBookmark} activeOpacity={0.7}>
            <Bookmark
              size={20}
              color={post.isBookmarked ? COLORS.primary[500] : COLORS.neutral[500]}
              fill={post.isBookmarked ? COLORS.primary[500] : 'transparent'}
            />
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={onShare} activeOpacity={0.7}>
            <Share size={20} color={COLORS.neutral[500]} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  userInfo: {
    flex: 1,
    marginLeft: SPACING.sm,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  userHandle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  timestamp: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
  },
  content: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[800],
    lineHeight: 22,
    marginBottom: SPACING.sm,
  },
  imagesContainer: {
    marginBottom: SPACING.sm,
  },
  postImage: {
    width: '100%',
    maxWidth: 540,
    height: 200,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.sm,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[100],
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.lg,
  },
  actionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    marginLeft: SPACING.xs,
  },
  likedText: {
    color: COLORS.error,
  },
  rightActions: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
});