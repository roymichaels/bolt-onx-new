import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  FlatList,
  ActivityIndicator
} from 'react-native';
import { Send, Heart, MoveVertical as MoreVertical, Trash2, CreditCard as Edit2 } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import Avatar from '@/components/ui/Avatar';
import { formatTimeAgo } from '@/utils/helpers';
import { useGlobalState } from '@/hooks/useGlobalState';
import { CommentsService, Comment } from '@/services/comments/CommentsService';

interface CommentSectionProps {
  postId: string;
  onCommentCountChange?: (count: number) => void;
}

export default function CommentSection({ postId, onCommentCountChange }: CommentSectionProps) {
  const { currentUser } = useGlobalState();
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [showOptions, setShowOptions] = useState<string | null>(null);
  const isMounted = useRef(true);
  const listenerRef = useRef<any>(null);

  React.useEffect(() => {
    loadComments();
    setupRealTimeListener();
    
    return () => {
      isMounted.current = false;
      if (listenerRef.current) {
        listenerRef.current();
      }
    };
  }, [postId]);

  const loadComments = async () => {
    if (!postId) return;
    
    setLoading(true);
    try {
      const postComments = await CommentsService.getComments(postId);
      if (isMounted.current) {
        setComments(postComments);
        onCommentCountChange?.(postComments.length);
      }
    } catch (error) {
      console.error('Error loading comments:', error);
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const setupRealTimeListener = () => {
    if (listenerRef.current) {
      listenerRef.current();
    }
    
    listenerRef.current = CommentsService.onCommentsUpdate(postId, (comment) => {
      if (isMounted.current) {
        setComments(prev => {
          // Check if comment already exists
          const exists = prev.some(c => c.id === comment.id);
          
          let updatedComments;
          if (exists) {
            // Update existing comment
            updatedComments = prev.map(c => c.id === comment.id ? comment : c);
          } else {
            // Add new comment
            updatedComments = [...prev, comment];
          }
          
          // Sort by timestamp
          const sorted = updatedComments.sort((a, b) => 
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
          
          onCommentCountChange?.(sorted.length);
          return sorted;
        });
      }
    });
  };

  const handleSubmitComment = async () => {
    if (!commentText.trim() || !currentUser || submitting) return;
    
    setSubmitting(true);
    try {
      await CommentsService.createComment({
        postId,
        userId: currentUser.username,
        userName: currentUser.fullName,
        userAvatar: currentUser.avatar,
        content: commentText.trim(),
      });
      
      if (isMounted.current) {
        setCommentText('');
      }
    } catch (error) {
      console.error('Error creating comment:', error);
    } finally {
      if (isMounted.current) {
        setSubmitting(false);
      }
    }
  };

  const handleEditComment = (comment: Comment) => {
    setEditingCommentId(comment.id);
    setEditText(comment.content);
    setShowOptions(null);
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await CommentsService.deleteComment(commentId);
      if (isMounted.current) {
        setComments(prev => {
          const filtered = prev.filter(c => c.id !== commentId);
          onCommentCountChange?.(filtered.length);
          return filtered;
        });
        setShowOptions(null);
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
  };

  const handleUpdateComment = async () => {
    if (!editText.trim() || !editingCommentId) return;
    
    try {
      await CommentsService.updateComment(editingCommentId, {
        content: editText.trim(),
      });
      
      if (isMounted.current) {
        setEditingCommentId(null);
        setEditText('');
      }
    } catch (error) {
      console.error('Error updating comment:', error);
    }
  };

  const handleLikeComment = async (commentId: string) => {
    if (!currentUser) return;
    
    try {
      await CommentsService.likeComment(commentId, currentUser.username);
    } catch (error) {
      console.error('Error liking comment:', error);
    }
  };

  const renderComment = ({ item }: { item: Comment }) => {
    const isOwnComment = currentUser && item.userId === currentUser.username;
    
    return (
      <View style={styles.commentContainer}>
        <Avatar
          source={item.userAvatar}
          name={item.userName}
          size="sm"
        />
        
        <View style={styles.commentContent}>
          {editingCommentId === item.id ? (
            <View style={styles.editContainer}>
              <TextInput
                style={styles.editInput}
                value={editText}
                onChangeText={setEditText}
                multiline
                autoFocus
              />
              <View style={styles.editActions}>
                <TouchableOpacity 
                  style={styles.cancelButton}
                  onPress={() => setEditingCommentId(null)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.saveButton}
                  onPress={handleUpdateComment}
                >
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.commentHeader}>
                <Text style={styles.commentUserName}>{item.userName}</Text>
                <Text style={styles.commentTime}>{formatTimeAgo(item.timestamp)}</Text>
                
                {isOwnComment && (
                  <TouchableOpacity 
                    style={styles.optionsButton}
                    onPress={() => setShowOptions(showOptions === item.id ? null : item.id)}
                  >
                    <MoreVertical size={16} color={COLORS.neutral[300]} />
                  </TouchableOpacity>
                )}
                
                {showOptions === item.id && (
                  <View style={styles.optionsMenu}>
                    <TouchableOpacity 
                      style={styles.optionItem}
                      onPress={() => handleEditComment(item)}
                    >
                      <Edit2 size={16} color={COLORS.primary[500]} />
                      <Text style={styles.optionText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.optionItem}
                      onPress={() => handleDeleteComment(item.id)}
                    >
                      <Trash2 size={16} color={COLORS.error} />
                      <Text style={[styles.optionText, { color: COLORS.error }]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              
              <Text style={styles.commentText}>{item.content}</Text>
              
              <View style={styles.commentActions}>
                <TouchableOpacity 
                  style={styles.likeButton}
                  onPress={() => handleLikeComment(item.id)}
                >
                  <Heart 
                    size={16} 
                    color={item.isLiked ? COLORS.error : COLORS.neutral[300]} 
                    fill={item.isLiked ? COLORS.error : 'transparent'}
                  />
                  {item.likesCount > 0 && (
                    <Text style={[
                      styles.likeCount,
                      item.isLiked && styles.likedText
                    ]}>
                      {item.likesCount}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Comments</Text>
      
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={COLORS.primary[500]} />
          <Text style={styles.loadingText}>Loading comments...</Text>
        </View>
      ) : (
        <FlatList
          data={comments}
          renderItem={renderComment}
          keyExtractor={(item) => item.id}
          style={styles.commentsList}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No comments yet</Text>
              <Text style={styles.emptySubtext}>Be the first to comment!</Text>
            </View>
          }
        />
      )}
      
      {currentUser && (
        <View style={styles.inputContainer}>
          <Avatar
            source={currentUser.avatar}
            name={currentUser.fullName}
            size="sm"
          />
          <TextInput
            style={styles.input}
            placeholder="Write a comment..."
            placeholderTextColor={COLORS.neutral[300]}
            value={commentText}
            onChangeText={setCommentText}
            multiline
          />
          <TouchableOpacity 
            style={[
              styles.sendButton,
              (!commentText.trim() || submitting) && styles.sendButtonDisabled
            ]}
            onPress={handleSubmitComment}
            disabled={!commentText.trim() || submitting}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Send size={16} color={COLORS.white} />
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
  },
  commentsList: {
    maxHeight: 300,
  },
  commentContainer: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  commentContent: {
    flex: 1,
    marginLeft: SPACING.sm,
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
    position: 'relative',
  },
  commentUserName: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginRight: SPACING.sm,
  },
  commentTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    flex: 1,
  },
  optionsButton: {
    padding: SPACING.xs,
  },
  optionsMenu: {
    position: 'absolute',
    top: 20,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.xs,
    width: 100,
    zIndex: 1000, // Higher z-index to appear above other elements
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
  },
  optionText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
  },
  commentText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  commentActions: {
    flexDirection: 'row',
    marginTop: SPACING.xs,
  },
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.xs,
  },
  likeCount: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginLeft: SPACING.xs,
  },
  likedText: {
    color: COLORS.error,
  },
  editContainer: {
    marginBottom: SPACING.xs,
  },
  editInput: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    minHeight: 60,
    textAlignVertical: 'top',
    marginBottom: SPACING.xs,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  cancelButton: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    marginRight: SPACING.sm,
  },
  cancelButtonText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[300],
  },
  saveButton: {
    backgroundColor: COLORS.primary[500],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
  },
  saveButtonText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.white,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
    paddingTop: SPACING.md,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginLeft: SPACING.sm,
    marginRight: SPACING.sm,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: COLORS.primary[500],
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.neutral[300],
  },
  loadingContainer: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginTop: SPACING.sm,
  },
  emptyContainer: {
    padding: SPACING.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[300],
  },
  emptySubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginTop: SPACING.xs,
  },
});