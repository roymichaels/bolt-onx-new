import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal,
  ScrollView,
  Dimensions,
  TouchableWithoutFeedback
} from 'react-native';
import { Heart, MessageSquare, Repeat2, Bookmark, X, MapPin, MoveVertical as MoreVertical, CreditCard as Edit2, Trash2 } from 'lucide-react-native';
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
  timestamp: string;
  likes: number;
  comments: number;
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
  const [commentCount, setCommentCount] = useState(post.comments);
  
  const isOwnPost = currentUser && post.username === currentUser.username;
  
  const handleCommentCountChange = (count: number) => {
    setCommentCount(count);
  };

  // Convert single image to array for carousel
  const images = post.images || (post.image ? [post.image] : []);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={e => e.stopPropagation()}>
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
                    <TouchableOpacity style={styles.postUser}>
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
                      <Text style={styles.postTime}>{formatTimeAgo(post.timestamp)}</Text>
                      
                      {isOwnPost && (
                        <TouchableOpacity 
                          style={styles.postOptionsButton}
                          onPress={() => setShowOptions(!showOptions)}
                        >
                          <MoreVertical size={16} color={COLORS.neutral[300]} />
                        </TouchableOpacity>
                      )}
                      
                      {showOptions && (
                        <View style={styles.postOptionsMenu}>
                          <TouchableOpacity 
                            style={styles.postOptionsItem}
                            onPress={() => {
                              setShowOptions(false);
                              onEdit?.(post);
                              onClose();
                            }}
                          >
                            <Edit2 size={16} color={COLORS.primary[500]} />
                            <Text style={styles.postOptionsText}>Edit</Text>
                          </TouchableOpacity>
                          
                          <TouchableOpacity 
                            style={styles.postOptionsItem}
                            onPress={() => {
                              setShowOptions(false);
                              onDelete?.(post.id);
                              onClose();
                            }}
                          >
                            <Trash2 size={16} color={COLORS.error} />
                            <Text style={[styles.postOptionsText, { color: COLORS.error }]}>Delete</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  </View>
                  
                  {/* Instagram-style layout: Images first, then content */}
                  {images.length > 0 && (
                    <View style={styles.carouselContainer}>
                      <PostCarousel images={images} />
                    </View>
                  )}
                  
                  <View style={styles.postContentContainer}>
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
                  </View>
                  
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
                        {post.likes}
                      </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity style={styles.postAction}>
                      <MessageSquare size={20} color={COLORS.neutral[300]} />
                      <Text style={styles.postActionText}>{commentCount}</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity style={styles.postAction}>
                      <Repeat2 size={20} color={COLORS.neutral[300]} />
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
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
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
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    backgroundColor: COLORS.white,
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
    marginBottom: SPACING.md,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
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
    zIndex: 1000,
  },
  postOptionsMenu: {
    position: 'absolute',
    top: 24,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xs,
    width: 120,
    zIndex: 20000, // Higher z-index to appear above other elements
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  postOptionsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    zIndex: 1000,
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
  },
  postContentContainer: {
    padding: SPACING.md,
  },
  postContent: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginBottom: SPACING.sm,
    lineHeight: 22,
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