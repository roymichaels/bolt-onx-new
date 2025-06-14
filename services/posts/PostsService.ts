import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';

export interface Post {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  avatar?: string | null;
  content: string;
  image?: string | null;
  location?: string | null;
  tags?: string[] | null;
  timestamp: string;
  updatedAt?: string;
  likes: number;
  comments: number;
  shares?: number;
  isLiked?: boolean;
  isBookmarked?: boolean;
  hashtags?: string[];
  mentions?: string[];
  visibility?: 'public' | 'friends' | 'private';
}

export class PostsService {
  static async createPost(postData: Partial<Post>): Promise<Post> {
    const postId = generateId();
    const timestamp = new Date().toISOString();
    
    const post: Post = {
      id: postId,
      userId: postData.userId!,
      username: postData.username!,
      fullName: postData.fullName!,
      avatar: postData.avatar || null, // Ensure null instead of undefined
      content: postData.content!,
      image: postData.image || null, // Ensure null instead of undefined
      location: postData.location || null,
      tags: postData.tags || null,
      timestamp: timestamp,
      updatedAt: timestamp,
      likes: 0,
      comments: 0,
      shares: 0,
      isLiked: false,
      isBookmarked: false,
      visibility: postData.visibility || 'public',
    };
    
    // Extract hashtags and mentions but don't store them directly in the post object
    // This avoids the Gun.js error with arrays
    const hashtagRegex = /#(\w+)/g;
    const mentionRegex = /@(\w+)/g;
    
    const hashtags = Array.from(postData.content!.matchAll(hashtagRegex), m => m[1]);
    const mentions = Array.from(postData.content!.matchAll(mentionRegex), m => m[1]);
    
    console.log('PostsService: Creating post with ID:', postId);
    
    return new Promise((resolve, reject) => {
      gun.get('onx_posts').get(postId).put(post, (ack) => {
        if (ack.err) {
          console.error('PostsService: Error creating post:', ack.err);
          reject(new Error(ack.err));
          return;
        }
        
        console.log('PostsService: Post created successfully');
        
        // Process hashtags separately
        if (hashtags.length > 0) {
          hashtags.forEach(tag => {
            gun.get('onx_hashtags').get(tag).once((tagData) => {
              gun.get('onx_hashtags').get(tag).put({
                tag,
                count: (tagData?.count || 0) + 1,
                lastUsed: timestamp,
              });
            });
          });
        }
        
        // Process mentions separately
        if (mentions.length > 0) {
          mentions.forEach(username => {
            const notificationId = generateId();
            const notification = {
              id: notificationId,
              type: 'mention',
              title: `${post.fullName} mentioned you in a post`,
              content: post.content.length > 100 ? post.content.substring(0, 97) + '...' : post.content,
              fromUser: {
                username: post.username,
                fullName: post.fullName,
                avatar: post.avatar,
              },
              isRead: false,
              createdAt: timestamp,
              postId,
            };
            
            gun.get('onx_notifications').get(username).get(notificationId).put(notification);
          });
        }
        
        // Update user's post count
        gun.get('onx_users').get(post.userId).once((userData) => {
          if (userData) {
            const currentCount = userData.postsCount || 0;
            gun.get('onx_users').get(post.userId).get('postsCount').put(currentCount + 1);
          }
        });
        
        resolve(post);
      });
    });
  }
  
  static async getAllPosts(): Promise<Post[]> {
    console.log('PostsService: Getting all posts');
    
    return new Promise((resolve) => {
      const posts: Post[] = [];
      
      gun.get('onx_posts').map().once((postData, postId) => {
        if (postData && postData.content) {
          console.log('PostsService: Found post:', postId);
          posts.push({
            ...postData,
            id: postId,
            avatar: postData.avatar || null, // Ensure null instead of undefined
            image: postData.image || null, // Ensure null instead of undefined
            location: postData.location || null,
            tags: postData.tags || null,
          });
        }
      });
      
      // Give some time for Gun.js to fetch all posts
      setTimeout(() => {
        console.log('PostsService: Returning', posts.length, 'posts');
        resolve(posts.sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        ));
      }, 500);
    });
  }
  
  static async getUserPosts(userId: string): Promise<Post[]> {
    return new Promise((resolve) => {
      const posts: Post[] = [];
      
      gun.get('onx_posts').map().once((postData, postId) => {
        if (postData && postData.userId === userId) {
          posts.push({
            ...postData,
            id: postId,
            avatar: postData.avatar || null, // Ensure null instead of undefined
            image: postData.image || null, // Ensure null instead of undefined
            location: postData.location || null,
            tags: postData.tags || null,
          });
        }
      });
      
      setTimeout(() => {
        resolve(posts.sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        ));
      }, 500);
    });
  }
  
  static async updatePost(postId: string, updates: Partial<Post>): Promise<boolean> {
    console.log('PostsService: Updating post:', postId);
    
    return new Promise((resolve, reject) => {
      // Create a clean update object without arrays (which cause issues in Gun.js)
      const cleanUpdates = {
        content: updates.content,
        image: updates.image,
        location: updates.location,
        tags: updates.tags,
        updatedAt: new Date().toISOString(),
        visibility: updates.visibility,
      };
      
      gun.get('onx_posts').get(postId).put(cleanUpdates, (ack) => {
        if (ack.err) {
          console.error('PostsService: Error updating post:', ack.err);
          reject(new Error(ack.err));
          return;
        }
        
        console.log('PostsService: Post updated successfully');
        resolve(true);
      });
    });
  }
  
  static async deletePost(postId: string): Promise<boolean> {
    console.log('PostsService: Deleting post:', postId);
    
    return new Promise((resolve, reject) => {
      gun.get('onx_posts').get(postId).put(null, (ack) => {
        if (ack.err) {
          console.error('PostsService: Error deleting post:', ack.err);
          reject(new Error(ack.err));
          return;
        }
        
        console.log('PostsService: Post deleted successfully');
        resolve(true);
      });
    });
  }
  
  static async likePost(postId: string, userId: string): Promise<void> {
    console.log('PostsService: Toggling like for post:', postId, 'by user:', userId);
    
    return new Promise((resolve, reject) => {
      // Check if user already liked the post
      gun.get('onx_post_likes').get(postId).get(userId).once((likeData) => {
        if (likeData) {
          console.log('PostsService: User already liked post, removing like');
          // Unlike the post
          gun.get('onx_post_likes').get(postId).get(userId).put(null, (ack) => {
            if (ack.err) {
              console.error('PostsService: Error removing like:', ack.err);
              reject(new Error(ack.err));
              return;
            }
            
            // Decrement like count
            gun.get('onx_posts').get(postId).get('likes').once((likes) => {
              const newCount = Math.max(0, (likes || 0) - 1);
              gun.get('onx_posts').get(postId).get('likes').put(newCount);
              resolve();
            });
          });
        } else {
          console.log('PostsService: User has not liked post, adding like');
          // Like the post
          gun.get('onx_post_likes').get(postId).get(userId).put({
            userId,
            timestamp: new Date().toISOString(),
          }, (ack) => {
            if (ack.err) {
              console.error('PostsService: Error adding like:', ack.err);
              reject(new Error(ack.err));
              return;
            }
            
            // Increment like count
            gun.get('onx_posts').get(postId).get('likes').once((likes) => {
              gun.get('onx_posts').get(postId).get('likes').put((likes || 0) + 1);
              resolve();
            });
          });
        }
      });
    });
  }
  
  static async isPostLiked(postId: string, userId: string): Promise<boolean> {
    return new Promise((resolve) => {
      gun.get('onx_post_likes').get(postId).get(userId).once((likeData) => {
        resolve(!!likeData);
      });
    });
  }
  
  static onPostsUpdate(callback: (post: Post) => void): () => void {
    console.log('PostsService: Setting up real-time post listener');
    
    const listener = gun.get('onx_posts').map().on((postData, postId) => {
      if (postData && postData.content) {
        console.log('PostsService: Real-time update for post:', postId);
        callback({
          ...postData,
          id: postId,
          avatar: postData.avatar || null, // Ensure null instead of undefined
          image: postData.image || null, // Ensure null instead of undefined
          location: postData.location || null,
          tags: postData.tags || null,
        });
      }
    });
    
    return () => {
      console.log('PostsService: Removing real-time post listener');
      listener.off();
    };
  }
}