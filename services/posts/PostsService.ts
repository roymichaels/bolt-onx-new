import { generateId, isAdminOrAbove } from '@/utils/helpers';
import { Post, UserRole } from '@/types';
import { NotificationService } from '@/services/notifications/NotificationService';
import { BusinessService } from '@/services/business/BusinessService';
import { Business } from '@/types/business';
import { TenantService } from '@/services/tenant/TenantService';
import { loggingService } from '@/services/logging';
import { eventEmitter } from '@/utils';
import { isFeatureEnabled } from '@/config/features';
import { AuthService } from '@/services/auth';

export class PostsService {
  static async createPost(data: {
    userId: string;
    username: string;
    fullName: string;
    avatar?: string;
    content: string;
    images?: string[];
    tags?: string[];
    location?: string;
    verifiedOnly?: boolean;
    role?: UserRole;
  }): Promise<Post> {
    try {
      if (!isAdminOrAbove(data.role as UserRole)) {
        throw new Error('Unauthorized');
      }
      const currentUser = await AuthService.getCurrentUser();
      if (!currentUser || !['verified', 'premium'].includes(currentUser.kycStatus || '')) {
        throw new Error('User must be verified to create posts');
      }
      loggingService.info('PostsService: Creating post for user:', data.userId);
      
      const postId = generateId();
      const timestamp = new Date().toISOString();
      
      // Create basic post object with required fields
      const postData: any = {
        id: postId,
        userId: data.userId,
        tenantId: TenantService.getCurrentTenantId(),
        username: data.username,
        fullName: data.fullName,
        content: data.content,
        verifiedOnly: data.verifiedOnly,
        timestamp: timestamp, // Use timestamp for consistency
        createdAt: timestamp,
        updatedAt: timestamp,
        likes: 0,
        comments: 0,
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
      };

      if (data.avatar) {
        postData.avatar = data.avatar;
      }
      
      // Store the basic post data
      
      // Store images individually (Gun.js doesn't handle arrays well)
      if (data.images && data.images.length > 0) {
        data.images.forEach((imageUrl, index) => {
        });
      }
      
      // Store tags individually
      if (data.tags && data.tags.length > 0) {
        data.tags.forEach((tag, index) => {
        });
      }
      
      // Store location if provided
      if (data.location) {
      }
      
      // Update user's post count
        if (userData) {
          const currentCount = userData.postsCount || 0;
        }
      });
      
      loggingService.info('PostsService: Post created successfully:', postId);

      const finalPost = {
        ...postData,
        images: data.images || [],
        tags: data.tags || [],
        location: data.location,
        isLiked: false,
        isBookmarked: false
      } as Post;

      eventEmitter.emit('postCreated', finalPost);

      return finalPost;
    } catch (error) {
      loggingService.error('PostsService: Error creating post:', error);
      throw error;
    }
  }

  static async updatePost(postId: string, updates: {
    content?: string;
    images?: string[] | null;
    tags?: string[] | null;
    location?: string | null;
    visibility?: string;
  }): Promise<boolean> {
    try {
      loggingService.info('PostsService: Updating post:', postId);
      
      // Update basic post data
      if (updates.content) {
      }
      
      // Update updatedAt timestamp
      
      // Update images if provided
      if (updates.images !== undefined) {
        // Clear existing images
        
        // Add new images if any
        if (updates.images && updates.images.length > 0) {
          updates.images.forEach((imageUrl, index) => {
          });
        }
      }
      
      // Update tags if provided
      if (updates.tags !== undefined) {
        // Clear existing tags
        
        // Add new tags if any
        if (updates.tags && updates.tags.length > 0) {
          updates.tags.forEach((tag, index) => {
          });
        }
      }
      
      // Update location if provided
      if (updates.location !== undefined) {
        if (updates.location) {
        } else {
        }
      }
      
      // Update visibility if provided
      if (updates.visibility) {
      }
      
      loggingService.info('PostsService: Post updated successfully:', postId);
      return true;
    } catch (error) {
      loggingService.error('PostsService: Error updating post:', error);
      return false;
    }
  }

  static async getPosts(): Promise<Post[]> {
    return new Promise(async (resolve) => {
      const currentUser = await AuthService.getCurrentUser();
      const isVerified = ['verified', 'premium'].includes(
        currentUser?.kycStatus || ''
      );
      const posts: Post[] = [];
      const processedPosts = new Set<string>();
      
        if (postData && postData.userId && !processedPosts.has(postId)) {
          processedPosts.add(postId);
          
          // Create a post object with default empty arrays
          const post: Post = {
            ...postData,
            id: postId,
            images: [],
            tags: [],
            isLiked: false,
            isBookmarked: false
          };
          
          if (!post.verifiedOnly || isVerified) {
            posts.push(post);
          }
          
          // Get images
            if (imageUrl && typeof imageUrl === 'string') {
              post.images.push(imageUrl);
            }
          });
          
          // Get tags
            if (tag && typeof tag === 'string') {
              post.tags.push(tag);
            }
          });
          
          // Get location
            if (location && typeof location === 'string') {
              post.location = location;
            }
          });
        }
      });
      
      // Give some time for all the data to be collected
      setTimeout(() => {
        resolve(posts.sort((a, b) => {
          // First try to use timestamp field
          const aTime = a.timestamp ? new Date(a.timestamp).getTime() : 0;
          const bTime = b.timestamp ? new Date(b.timestamp).getTime() : 0;
          
          // If timestamp is not available or equal, fall back to createdAt
          if (aTime === bTime) {
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          }
          
          return bTime - aTime;
        }));
      }, 500);
    });
  }

  static async getFeedPosts(userId: string): Promise<Post[]> {
    const feedPosts: Post[] = [];
    const currentUser = await AuthService.getCurrentUser();
    const isVerified = ['verified', 'premium'].includes(
      currentUser?.kycStatus || ''
    );

    const following: string[] = await new Promise((resolve) => {
      const ids = new Set<string>();
        if (connection && connection.status === 'following') {
          ids.add(target);
        }
      });
      setTimeout(() => resolve(Array.from(ids)), 300);
    });

    following.push(userId);

    await new Promise<void>((resolve) => {
        if (postData && following.includes(postData.userId)) {
          const post: Post = {
            ...postData,
            id: postId,
            images: [],
            tags: [],
            isLiked: false,
            isBookmarked: false,
          };

          if (!post.verifiedOnly || isVerified) {
            feedPosts.push(post);
          }

            .get(TenantService.dbKey('posts'))
            .get(postId)
            .get('images')
            .map()
            .once((img) => {
              if (img && typeof img === 'string') {
                post.images.push(img);
              }
            });

            .get(TenantService.dbKey('posts'))
            .get(postId)
            .get('tags')
            .map()
            .once((tag) => {
              if (tag && typeof tag === 'string') {
                post.tags.push(tag);
              }
            });

            .get(TenantService.dbKey('posts'))
            .get(postId)
            .get('location')
            .once((loc) => {
              if (loc && typeof loc === 'string') {
                post.location = loc;
              }
            });
        }
      });

      setTimeout(() => resolve(), 500);
    });

    const bizPosts = await BusinessService.getFollowedBusinessPosts(userId);
    const bizProducts = await BusinessService.getFollowedBusinessProducts(userId);
    const followedBusinesses = await BusinessService.getBusinessesFollowedByUser(userId);
    const bizMap: Record<string, Business> = {};
    followedBusinesses.forEach((b) => {
      bizMap[b.id] = b;
    });

    const adminBusinesses = await BusinessService.getAdminBusinesses();
    adminBusinesses.forEach((b) => {
      if (!bizMap[b.id]) bizMap[b.id] = b;
    });

      bizPosts.forEach((bp) => {
        const biz = bizMap[bp.businessId];
        feedPosts.push({
          id: `bizpost-${bp.id}`,
          userId: bp.businessId,
          tenantId: TenantService.getCurrentTenantId(),
          username: biz?.name,
          fullName: biz?.name,
          avatar: biz?.logo,
        content: `${bp.title}\n${bp.content}`,
        images: bp.images || [],
        timestamp: bp.createdAt,
        createdAt: bp.createdAt,
        likesCount: bp.likesCount,
        commentsCount: bp.commentsCount,
        sharesCount: bp.sharesCount,
        isLiked: false,
        isBookmarked: false,
      });
    });

      bizProducts.forEach((prod) => {
        const biz = bizMap[prod.businessId];
        feedPosts.push({
          id: `product-${prod.id}`,
          userId: prod.businessId,
          tenantId: TenantService.getCurrentTenantId(),
          username: biz?.name,
          fullName: biz?.name,
          avatar: biz?.logo,
        content: `${prod.name} - $${Number(prod.price ?? 0).toFixed(2)}\n${prod.description}`,
        images: prod.images || [],
        timestamp: prod.createdAt,
        createdAt: prod.createdAt,
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        isLiked: false,
        isBookmarked: false,
      });
    });

    const existingIds = new Set(feedPosts.map((p) => p.id));
    for (const b of adminBusinesses) {
      const posts = await BusinessService.getBusinessPosts(b.id);
        posts.forEach((bp) => {
          const id = `bizpost-${bp.id}`;
          if (!existingIds.has(id)) {
            feedPosts.push({
              id,
              userId: bp.businessId,
              tenantId: TenantService.getCurrentTenantId(),
              username: b.name,
              fullName: b.name,
              avatar: b.logo,
            content: `${bp.title}\n${bp.content}`,
            images: bp.images || [],
            timestamp: bp.createdAt,
            createdAt: bp.createdAt,
            likesCount: bp.likesCount,
            commentsCount: bp.commentsCount,
            sharesCount: bp.sharesCount,
            isLiked: false,
            isBookmarked: false,
          });
          existingIds.add(id);
        }
      });

      const products = await BusinessService.getBusinessProducts(b.id);
      products.forEach((prod) => {
        const id = `product-${prod.id}`;
        if (!existingIds.has(id)) {
          feedPosts.push({
            id,
            userId: prod.businessId,
            tenantId: TenantService.getCurrentTenantId(),
            username: b.name,
            fullName: b.name,
            avatar: b.logo,
            content: `${prod.name} - $${Number(prod.price ?? 0).toFixed(2)}\n${prod.description}`,
            images: prod.images || [],
            timestamp: prod.createdAt,
            createdAt: prod.createdAt,
            likesCount: 0,
            commentsCount: 0,
            sharesCount: 0,
            isLiked: false,
            isBookmarked: false,
          });
          existingIds.add(id);
        }
      });
    }

    return feedPosts.sort((a, b) => {
      const aTime = a.timestamp ? new Date(a.timestamp).getTime() : new Date(a.createdAt).getTime();
      const bTime = b.timestamp ? new Date(b.timestamp).getTime() : new Date(b.createdAt).getTime();
      return bTime - aTime;
    });
  }

  static async getUserPosts(userId: string): Promise<Post[]> {
    return new Promise(async (resolve) => {
      const currentUser = await AuthService.getCurrentUser();
      const isVerified = ['verified', 'premium'].includes(
        currentUser?.kycStatus || ''
      );
      const posts: Post[] = [];
        if (postData && postData.userId === userId) {
          const post: Post = { ...postData, id: postId, images: [], tags: [], isLiked: false, isBookmarked: false };

            if (img && typeof img === 'string') {
              post.images.push(img);
            }
          });

            if (tag && typeof tag === 'string') {
              post.tags.push(tag);
            }
          });

            if (loc && typeof loc === 'string') {
              post.location = loc;
            }
          });

          if (!post.verifiedOnly || isVerified) {
            posts.push(post);
          }
        }
      });

      setTimeout(() => {
        resolve(
          posts.sort((a, b) => {
            const aTime = a.timestamp ? new Date(a.timestamp).getTime() : new Date(a.createdAt).getTime();
            const bTime = b.timestamp ? new Date(b.timestamp).getTime() : new Date(b.createdAt).getTime();
            return bTime - aTime;
          })
        );
      }, 500);
    });
  }

  static async likePost(postId: string, userId: string): Promise<void> {
    try {
      // Store the like
        userId,
        createdAt: new Date().toISOString()
      });
      
      // Update like count
        if (postData) {
          const currentLikes = postData.likesCount || 0;

          // Also update the legacy 'likes' field for backward compatibility
          const legacyLikes = postData.likes || 0;

          if (postData.userId && postData.userId !== userId) {
              if (isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')) {
                NotificationService.create(postData.userId, {
                  type: 'like',
                  title: `${u?.fullName || userId} liked your post`,
                  content: '',
                  image: postData.images ? postData.images[0] : null,
                  fromUser: {
                    username: userId,
                    fullName: u?.fullName,
                    avatar: u?.avatar || null,
                  },
                  relatedId: postId,
                });
              }
            });
          }
        }
      });
    } catch (error) {
      loggingService.error('PostsService: Error liking post:', error);
      throw error;
    }
  }

  static async unlikePost(postId: string, userId: string): Promise<void> {
    try {
      // Remove the like
      
      // Update like count
        if (postData) {
          const currentLikes = postData.likesCount || 0;
          
          // Also update the legacy 'likes' field for backward compatibility
          const legacyLikes = postData.likes || 0;
        }
      });
    } catch (error) {
      loggingService.error('PostsService: Error unliking post:', error);
      throw error;
    }
  }

  static async isPostLiked(postId: string, userId: string): Promise<boolean> {
    return new Promise((resolve) => {
        resolve(!!likeData);
      });
    });
  }

  static async bookmarkPost(postId: string, userId: string): Promise<void> {
    try {
        postId,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      loggingService.error('PostsService: Error bookmarking post:', error);
      throw error;
    }
  }

  static async unbookmarkPost(postId: string, userId: string): Promise<void> {
    try {
    } catch (error) {
      loggingService.error('PostsService: Error unbookmarking post:', error);
      throw error;
    }
  }

  static async isPostBookmarked(postId: string, userId: string): Promise<boolean> {
    return new Promise((resolve) => {
        resolve(!!bookmarkData);
      });
    });
  }

  static async deletePost(postId: string): Promise<void> {
    loggingService.info('PostsService: Deleting post:', postId);

    return new Promise((resolve, reject) => {
      try {
          .get(TenantService.dbKey('posts'))
          .get(postId)
          .once(async (postData) => {
            if (postData && postData.userId) {
              const userId = postData.userId;

              try {
                // Update user's post count
                await new Promise<void>((res, rej) => {
                    .get('onx_users')
                    .get(userId)
                    .once((userData) => {
                      if (userData) {
                        const currentCount = userData.postsCount || 0;
                          .get('onx_users')
                          .get(userId)
                          .get('postsCount')
                          .put(Math.max(0, currentCount - 1), (ack: any) => {
                            ack.err ? rej(new Error(ack.err)) : res();
                          });
                      } else {
                        res();
                      }
                    });
                });

                // Delete the post itself
                await new Promise<void>((res, rej) => {
                    .get(TenantService.dbKey('posts'))
                    .get(postId)
                    .put(null, (ack: any) => {
                      ack.err ? rej(new Error(ack.err)) : res();
                    });
                });

                // Delete likes node
                await new Promise<void>((res, rej) => {
                    .get(TenantService.dbKey('post_likes'))
                    .get(postId)
                    .put(null, (ack: any) => {
                      ack.err ? rej(new Error(ack.err)) : res();
                    });
                });

                // Delete related comments
                await new Promise<void>((res, rej) => {
                  const deletePromises: Promise<void>[] = [];

                    .get(TenantService.dbKey('comments'))
                    .map()
                    .once((commentData, commentId) => {
                      if (commentData && commentData.postId === postId) {
                        deletePromises.push(
                          new Promise<void>((r, j) => {
                              .get(TenantService.dbKey('comments'))
                              .get(commentId)
                              .put(null, (ack: any) => {
                                ack.err ? j(new Error(ack.err)) : r();
                              });
                          })
                        );
                      }
                    });

                  setTimeout(() => {
                    Promise.all(deletePromises)
                      .then(() => res())
                      .catch(rej);
                  }, 50);
                });

                loggingService.info('PostsService: Post deleted successfully');
                resolve();
              } catch (err) {
                loggingService.error('PostsService: Error deleting post:', err);
                reject(err);
              }
            } else {
              loggingService.info('PostsService: Post not found or missing userId');
              resolve();
            }
          });
      } catch (error) {
        loggingService.error('PostsService: Error deleting post:', error);
        reject(error);
      }
    });
  }
}