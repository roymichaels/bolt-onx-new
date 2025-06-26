import { generateId } from '@/utils/helpers';
import { NotificationService } from '@/services/notifications/NotificationService';
import { TenantService } from '@/services/tenant/TenantService';
import { loggingService } from '@/services/logging';
import { isFeatureEnabled } from '@/config/features';
import { eventEmitter } from '@/utils';

export interface Comment {
  id: string;
  postId: string;
  tenantId: string;
  userId: string;
  userName: string;
  userAvatar?: string | null;
  content: string;
  timestamp: string;
  likesCount: number;
  isLiked?: boolean;
}

export class CommentsService {
  static async createComment(commentData: Partial<Comment>): Promise<Comment> {
    const commentId = generateId();
    const timestamp = new Date().toISOString();

    const comment: Comment = {
      id: commentId,
      postId: commentData.postId!,
      tenantId: commentData.tenantId || TenantService.getCurrentTenantId(),
      userId: commentData.userId!,
      userName: commentData.userName!,
      userAvatar: commentData.userAvatar || null,
      content: commentData.content!,
      timestamp: timestamp,
      likesCount: 0,
      isLiked: false,
    };
    
    loggingService.info('CommentsService: Creating comment with ID:', commentId);
    
    return new Promise((resolve, reject) => {
        if (ack.err) {
          loggingService.error('CommentsService: Error creating comment:', ack.err);
          reject(new Error(ack.err));
          return;
        }
        
        loggingService.info('CommentsService: Comment created successfully');

        // Update post comment count
        });

          .get(TenantService.dbKey('posts'))
          .get(comment.postId)
          .once((postData) => {
            if (
              postData &&
              postData.userId &&
              postData.userId !== comment.userId &&
              isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')
            ) {
              NotificationService.create(postData.userId, {
                type: 'comment',
                title: `${comment.userName} commented on your post`,
                content: comment.content,
                image: postData.images ? postData.images[0] : null,
                fromUser: {
                  username: comment.userId,
                  fullName: comment.userName,
                  avatar: comment.userAvatar || null,
                },
                relatedId: comment.postId,
              });
            }
          });

        eventEmitter.emit('commentCreated', comment);

        resolve(comment);
      });
    });
  }
  
  static async getComments(postId: string): Promise<Comment[]> {
    loggingService.info('CommentsService: Getting comments for post:', postId);
    
    return new Promise((resolve) => {
      const comments: Comment[] = [];
      
        if (commentData && commentData.postId === postId) {
          loggingService.info('CommentsService: Found comment:', commentId);
          comments.push({
            ...commentData,
            id: commentId,
            userAvatar: commentData.userAvatar || null,
          });
        }
      });
      
      // Give some time for Gun.js to fetch all comments
      setTimeout(() => {
        loggingService.info('CommentsService: Returning', comments.length, 'comments');
        resolve(comments.sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        ));
      }, 500);
    });
  }
  
  static async updateComment(commentId: string, updates: Partial<Comment>): Promise<boolean> {
    loggingService.info('CommentsService: Updating comment:', commentId);
    
    return new Promise((resolve, reject) => {
      const cleanUpdates = {
        content: updates.content,
        updatedAt: new Date().toISOString(),
      };
      
        if (ack.err) {
          loggingService.error('CommentsService: Error updating comment:', ack.err);
          reject(new Error(ack.err));
          return;
        }
        
        loggingService.info('CommentsService: Comment updated successfully');
        resolve(true);
      });
    });
  }
  
  static async deleteComment(commentId: string): Promise<boolean> {
    loggingService.info('CommentsService: Deleting comment:', commentId);
    
    return new Promise((resolve, reject) => {
      // First get the comment to get the postId
        if (!commentData) {
          reject(new Error('Comment not found'));
          return;
        }
        
        const postId = commentData.postId;
        
        // Delete the comment
          if (ack.err) {
            loggingService.error('CommentsService: Error deleting comment:', ack.err);
            reject(new Error(ack.err));
            return;
          }
          
          loggingService.info('CommentsService: Comment deleted successfully');
          
          // Update post comment count
          });
          
          resolve(true);
        });
      });
    });
  }
  
  static async likeComment(commentId: string, userId: string): Promise<void> {
    loggingService.info('CommentsService: Toggling like for comment:', commentId, 'by user:', userId);
    
    return new Promise((resolve, reject) => {
      // Check if user already liked the comment
        if (likeData) {
          loggingService.info('CommentsService: User already liked comment, removing like');
          // Unlike the comment
            if (ack.err) {
              loggingService.error('CommentsService: Error removing like:', ack.err);
              reject(new Error(ack.err));
              return;
            }
            
            // Decrement like count
              const newCount = Math.max(0, (likes || 0) - 1);
              resolve();
            });
          });
        } else {
          loggingService.info('CommentsService: User has not liked comment, adding like');
          // Like the comment
            userId,
            timestamp: new Date().toISOString(),
          }, (ack) => {
            if (ack.err) {
              loggingService.error('CommentsService: Error adding like:', ack.err);
              reject(new Error(ack.err));
              return;
            }
            
            // Increment like count
              resolve();
            });
          });
        }
      });
    });
  }
  
  static onCommentsUpdate(postId: string, callback: (comment: Comment) => void): () => void {
    loggingService.info('CommentsService: Setting up real-time comment listener for post:', postId);
    
      if (commentData && commentData.postId === postId) {
        loggingService.info('CommentsService: Real-time update for comment:', commentId);
        callback({
          ...commentData,
          id: commentId,
          userAvatar: commentData.userAvatar || null,
        });
      }
    });
    
    return () => {
      loggingService.info('CommentsService: Removing real-time comment listener');
      listener.off();
    };
  }
}