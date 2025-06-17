import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal,
  ScrollView,
  Dimensions
} from 'react-native';
import { Heart, MessageSquare, Bookmark, X, MapPin, MoveVertical as MoreVertical, CreditCard as Edit2, Trash2 } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import Avatar from '@/components/ui/Avatar';
import CommentSection from '@/components/ui/CommentSection';
import { formatTimeAgo } from '@/utils/helpers';
import { useGlobalState } from '@/hooks/useGlobalState';
import PostCarousel from '../PostCarousel/PostCarousel';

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

interface PostDetailProps {
  post: Post;
  visible: boolean;
  onClose: () => void;
  onLike: (postId: string) => void;
  onBookmark: (postId: string) => void;
  onEdit?: (post: Post) => void;
  onDelete?: (postId: string) => void;
  isBookmarked: boolean;
}

const { width } = Dimensions.get('window');
const MAX_WIDTH = Math.min(600, width * 0.9);

export default function PostDetail({ 
  post, 
  visible, 
  onClose, 
  onLike, 
  onBookmark,
  onEdit,
  onDelete,
  isBookmarked 
}: PostDetailProps) {
  const { currentUser } = useGlobalState();
  const [showOptions, setShowOptions] = useState(false);
  const [commentCount, setCommentCount] = useState(post.commentsCount || post.comments || 0);

  const isOwnPost = currentUser && post.username === currentUser.username;
  const isSuperAdmin = currentUser && currentUser.role === 'superadmin';
  
  const handleCommentCountChange = (count: number) => {
    setCommentCount(count);
  };

  // Convert single image to array for carousel
  const images = post.images || [];
  
  // Use timestamp if available, otherwise fall back to createdAt
  const displayDate = post.timestamp || post.createdAt;
  
  const handleUserPress = () => {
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
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={COLORS.neutral[300]} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Post</Text>
            <View style={styles.headerSpacer} />
          </View>
          
          <ScrollView style={styles.scrollContent}>
            <View style={styles.postContainer}>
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
                <View style={styles.carouselContainer}>
                  <PostCarousel images={images} />
                </View>
              )}
              
              {/* Content below images */}
              <Text style={styles.postContent}>{post.content}</Text>
              
              {post.location && (
                <View style={styles.locationContainer}>
                  <MapPin size={16} color={COLORS.primary[500]} />
                  <Text style={styles.locationText}>{post.location}</Text>
                </View>
              )}
              
              {post.tags && post.tags.length > 0 && (
                <View style={styles.tagsContainer}>
                  {post.tags.map((tag, index) => (
                    <View key={index} style={styles.tagItem}>
                      <Text style={styles.tagText}>#{tag}</Text>
                    </View>
                  ))}
                </View>
              )}
              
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
                  <Text style={[
                    styles.postActionText,
                    post.isLiked && styles.likedText
                  ]}>
                    {post.likesCount || post.likes || 0}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.postAction}>
                  <MessageSquare size={20} color={COLORS.neutral[300]} />
                  <Text style={styles.postActionText}>{commentCount}</Text>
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
            
            <CommentSection 
              postId={post.id} 
              onCommentCountChange={handleCommentCountChange}
            />
          </ScrollView>

          {/* Options Menu - Positioned absolutely to ensure it's on top */}
          {showOptions && (
            <View style={styles.postOptionsMenuOverlay}>
              <View style={styles.postOptionsMenu}>
                {onEdit && isOwnPost && (
                  <TouchableOpacity
                    style={styles.postOptionsItem}
                    onPress={() => {
                      setShowOptions(false);
                      onEdit(post);
                      onClose();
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
                      onClose();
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
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '95%',
    maxWidth: MAX_WIDTH,
    maxHeight: '90%',
    backgroundColor: COLORS.neutral[50],
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    position: 'relative', // Ensure proper stacking context
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    backgroundColor: COLORS.white,
    zIndex: 10,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  headerSpacer: {
    width: 24,
    height: 24,
  },
  scrollContent: {
    flex: 1,
  },
  postContainer: {
    backgroundColor: COLORS.white,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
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
    right: SPACING.lg,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xs,
    width: 120,
    zIndex: 10000, // Even higher z-index
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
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
  carouselContainer: {
    width: '100%',
    marginBottom: SPACING.md,
  },
  postContent: {
    fontSize: FONT_SIZES.lg, // Larger text for blog-like format
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
    lineHeight: 28, // Increased line height for readability
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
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
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: SPACING.sm,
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