import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';

export interface Post {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  avatar?: string;
  content: string;
  image?: string;
  timestamp: string;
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
      avatar: postData.avatar,
      content: postData.content!,
      image: postData.image,
      timestamp: timestamp,
      likes: 0,
      comments: 0,
      shares: 0,
      isLiked: false,
      hashtags: postData.hashtags || [],
      mentions: postData.mentions || [],
      visibility: postData.visibility || 'public',
    };
    
    gun.get('onx_posts').get(postId).put(post);
    
    // Update user's post count
    gun.get('onx_users').get(post.userId).once((userData) => {
      if (userData) {
        const currentCount = userData.postsCount || 0;
        gun.get('onx_users').get(post.userId).get('postsCount').put(currentCount + 1);
      }
    });
    
    return post;
  }
  
  static async getAllPosts(): Promise<Post[]> {
    return new Promise((resolve) => {
      const posts: Post[] = [];
      
      gun.get('onx_posts').map().once((postData, postId) => {
        if (postData && postData.content) {
          posts.push({
            ...postData,
            id: postId,
          });
        }
      });
      
      // Give some time for Gun.js to fetch all posts
      setTimeout(() => {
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
  
  static async likePost(postId: string, userId: string): Promise<void> {
    // Check if user already liked the post
    gun.get('onx_post_likes').get(postId).get(userId).once((likeData) => {
      if (likeData) {
        // Unlike the post
        gun.get('onx_post_likes').get(postId).get(userId).put(null);
        
        // Decrement like count
        gun.get('onx_posts').get(postId).get('likes').once((likes) => {
          const newCount = Math.max(0, (likes || 0) - 1);
          gun.get('onx_posts').get(postId).get('likes').put(newCount);
        });
      } else {
        // Like the post
        gun.get('onx_post_likes').get(postId).get(userId).put({
          userId,
          timestamp: new Date().toISOString(),
        });
        
        // Increment like count
        gun.get('onx_posts').get(postId).get('likes').once((likes) => {
          gun.get('onx_posts').get(postId).get('likes').put((likes || 0) + 1);
        });
      }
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
    const listener = gun.get('onx_posts').map().on((postData, postId) => {
      if (postData && postData.content) {
        callback({
          ...postData,
          id: postId,
        });
      }
    });
    
    return () => listener.off();
  }
}