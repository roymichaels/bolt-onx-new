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
      timestamp: timestamp,
      updatedAt: timestamp,
      likes: 0,
      comments: 0,
      shares: 0,
      isLiked: false,
      isBookmarked: false,
      hashtags: postData.hashtags || [],
      mentions: postData.mentions || [],
      visibility: postData.visibility || 'public',
    };
    
    console.log('PostsService: Creating post with ID:', postId);
    
    return new Promise((resolve, reject) => {
      gun.get('onx_posts').get(postId).put(post, (ack) => {
        if (ack.err) {
          console.error('PostsService: Error creating post:', ack.err);
          reject(new Error(ack.err));
          return;
        }
        
        console.log('PostsService: Post created successfully');
        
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
      const updatedData = {
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      
      gun.get('onx_posts').get(postId).put(updatedData, (ack) => {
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
        });
      }
    });
    
    return () => {
      console.log('PostsService: Removing real-time post listener');
      listener.off();
    };
  }
}