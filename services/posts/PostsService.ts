import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { Post } from '@/types';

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
  }): Promise<Post> {
    try {
      console.log('PostsService: Creating post for user:', data.userId);
      
      const postId = generateId();
      const timestamp = new Date().toISOString();
      
      // Create basic post object with required fields
      const postData = {
        id: postId,
        userId: data.userId,
        username: data.username,
        fullName: data.fullName,
        avatar: data.avatar,
        content: data.content,
        createdAt: timestamp,
        updatedAt: timestamp,
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
      };
      
      // Store the basic post data
      gun.get('onx_posts').get(postId).put(postData);
      
      // Store images individually (Gun.js doesn't handle arrays well)
      if (data.images && data.images.length > 0) {
        data.images.forEach((imageUrl, index) => {
          gun.get('onx_posts').get(postId).get('images').get(index.toString()).put(imageUrl);
        });
      }
      
      // Store tags individually
      if (data.tags && data.tags.length > 0) {
        data.tags.forEach((tag, index) => {
          gun.get('onx_posts').get(postId).get('tags').get(index.toString()).put(tag);
        });
      }
      
      // Store location if provided
      if (data.location) {
        gun.get('onx_posts').get(postId).get('location').put(data.location);
      }
      
      // Update user's post count
      gun.get('onx_users').get(data.userId).once((userData) => {
        if (userData) {
          const currentCount = userData.postsCount || 0;
          gun.get('onx_users').get(data.userId).get('postsCount').put(currentCount + 1);
        }
      });
      
      console.log('PostsService: Post created successfully:', postId);
      
      // Return the post with the arrays included for the client
      return {
        ...postData,
        images: data.images || [],
        tags: data.tags || [],
        location: data.location,
        isLiked: false,
        isBookmarked: false
      };
    } catch (error) {
      console.error('PostsService: Error creating post:', error);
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
      console.log('PostsService: Updating post:', postId);
      
      // Update basic post data
      if (updates.content) {
        gun.get('onx_posts').get(postId).get('content').put(updates.content);
      }
      
      if (updates.location !== undefined) {
        if (updates.location === null) {
          gun.get('onx_posts').get(postId).get('location').put(null);
        } else {
          gun.get('onx_posts').get(postId).get('location').put(updates.location);
        }
      }
      
      // Update timestamp
      gun.get('onx_posts').get(postId).get('updatedAt').put(new Date().toISOString());
      
      // Handle images - first clear existing images if needed
      if (updates.images !== undefined) {
        // Clear existing images
        gun.get('onx_posts').get(postId).get('images').map().once((val, key) => {
          gun.get('onx_posts').get(postId).get('images').get(key).put(null);
        });
        
        // Add new images if provided
        if (updates.images && updates.images.length > 0) {
          updates.images.forEach((imageUrl, index) => {
            gun.get('onx_posts').get(postId).get('images').get(index.toString()).put(imageUrl);
          });
        }
      }
      
      // Handle tags - first clear existing tags if needed
      if (updates.tags !== undefined) {
        // Clear existing tags
        gun.get('onx_posts').get(postId).get('tags').map().once((val, key) => {
          gun.get('onx_posts').get(postId).get('tags').get(key).put(null);
        });
        
        // Add new tags if provided
        if (updates.tags && updates.tags.length > 0) {
          updates.tags.forEach((tag, index) => {
            gun.get('onx_posts').get(postId).get('tags').get(index.toString()).put(tag);
          });
        }
      }
      
      console.log('PostsService: Post updated successfully');
      return true;
    } catch (error) {
      console.error('PostsService: Error updating post:', error);
      return false;
    }
  }

  static async getPosts(): Promise<Post[]> {
    return new Promise((resolve) => {
      const posts: Post[] = [];
      const processedPosts = new Set<string>();
      
      gun.get('onx_posts').map().once((postData, postId) => {
        if (postData && postData.userId && !processedPosts.has(postId)) {
          processedPosts.add(postId);
          
          // Create a post object with default empty arrays
          const post: Post = {
            ...postData,
            id: postId,
            images: [],
            tags: [],
            isLiked: false,
            isBookmarked: false,
            // Ensure timestamp is valid
            timestamp: postData.createdAt || new Date().toISOString()
          };
          
          posts.push(post);
          
          // Get images
          gun.get('onx_posts').get(postId).get('images').map().once((imageUrl, imageIndex) => {
            if (imageUrl && typeof imageUrl === 'string') {
              post.images.push(imageUrl);
            }
          });
          
          // Get tags
          gun.get('onx_posts').get(postId).get('tags').map().once((tag, tagIndex) => {
            if (tag && typeof tag === 'string') {
              post.tags.push(tag);
            }
          });
          
          // Get location
          gun.get('onx_posts').get(postId).get('location').once((location) => {
            if (location && typeof location === 'string') {
              post.location = location;
            }
          });
        }
      });
      
      // Give some time for all the data to be collected
      setTimeout(() => {
        resolve(posts.sort((a, b) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ));
      }, 500);
    });
  }

  static async likePost(postId: string, userId: string): Promise<void> {
    try {
      // Store the like
      gun.get('onx_post_likes').get(postId).get(userId).put({
        userId,
        createdAt: new Date().toISOString()
      });
      
      // Update like count
      gun.get('onx_posts').get(postId).once((postData) => {
        if (postData) {
          const currentLikes = postData.likesCount || 0;
          gun.get('onx_posts').get(postId).get('likesCount').put(currentLikes + 1);
        }
      });
    } catch (error) {
      console.error('PostsService: Error liking post:', error);
      throw error;
    }
  }

  static async unlikePost(postId: string, userId: string): Promise<void> {
    try {
      // Remove the like
      gun.get('onx_post_likes').get(postId).get(userId).put(null);
      
      // Update like count
      gun.get('onx_posts').get(postId).once((postData) => {
        if (postData) {
          const currentLikes = postData.likesCount || 0;
          gun.get('onx_posts').get(postId).get('likesCount').put(Math.max(0, currentLikes - 1));
        }
      });
    } catch (error) {
      console.error('PostsService: Error unliking post:', error);
      throw error;
    }
  }

  static async isPostLiked(postId: string, userId: string): Promise<boolean> {
    return new Promise((resolve) => {
      gun.get('onx_post_likes').get(postId).get(userId).once((likeData) => {
        resolve(!!likeData);
      });
    });
  }

  static async bookmarkPost(postId: string, userId: string): Promise<void> {
    try {
      gun.get('onx_bookmarks').get(userId).get(postId).put({
        postId,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('PostsService: Error bookmarking post:', error);
      throw error;
    }
  }

  static async unbookmarkPost(postId: string, userId: string): Promise<void> {
    try {
      gun.get('onx_bookmarks').get(userId).get(postId).put(null);
    } catch (error) {
      console.error('PostsService: Error unbookmarking post:', error);
      throw error;
    }
  }

  static async isPostBookmarked(postId: string, userId: string): Promise<boolean> {
    return new Promise((resolve) => {
      gun.get('onx_bookmarks').get(userId).get(postId).once((bookmarkData) => {
        resolve(!!bookmarkData);
      });
    });
  }

  static async deletePost(postId: string): Promise<void> {
    try {
      // Get the post data first to update user's post count
      gun.get('onx_posts').get(postId).once((postData) => {
        if (postData && postData.userId) {
          // Update user's post count
          gun.get('onx_users').get(postData.userId).once((userData) => {
            if (userData) {
              const currentCount = userData.postsCount || 0;
              gun.get('onx_users').get(postData.userId).get('postsCount').put(Math.max(0, currentCount - 1));
            }
          });
          
          // Delete the post
          gun.get('onx_posts').get(postId).put(null);
          
          // Delete associated data
          gun.get('onx_post_likes').get(postId).put(null);
          gun.get('onx_comments').get(postId).put(null);
        }
      });
    } catch (error) {
      console.error('PostsService: Error deleting post:', error);
      throw error;
    }
  }
}