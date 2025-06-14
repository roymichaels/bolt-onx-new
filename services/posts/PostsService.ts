import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { Post, User } from '@/types';

export class PostsService {
  static async createPost(data: {
    userId: string;
    content: string;
    images?: string[];
    tags?: string[];
    location?: string;
  }): Promise<Post> {
    try {
      console.log('PostsService: Creating post for user:', data.userId);
      
      const postId = generateId();
      
      // Create post object with all required fields
      const post = {
        id: postId,
        userId: data.userId,
        content: data.content,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        isLiked: false,
        isBookmarked: false
      };
      
      // Gun.js doesn't handle arrays well, so we need to store them differently
      // For images, we'll store them as individual key-value pairs
      const postNode = gun.get('onx_posts').get(postId);
      
      // First put the basic post data
      postNode.put(post);
      
      // Then add images if they exist
      if (data.images && data.images.length > 0) {
        data.images.forEach((image, index) => {
          postNode.get('images').get(`${index}`).put(image);
        });
      }
      
      // Add tags if they exist
      if (data.tags && data.tags.length > 0) {
        data.tags.forEach((tag, index) => {
          postNode.get('tags').get(`${index}`).put(tag);
        });
      }
      
      // Add location if it exists
      if (data.location) {
        postNode.get('location').put(data.location);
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
        ...post,
        images: data.images || [],
        tags: data.tags || [],
        location: data.location,
        user: { id: data.userId, username: data.userId } as User // Minimal user info
      };
    } catch (error) {
      console.error('PostsService: Error creating post:', error);
      throw error;
    }
  }

  static async getPosts(): Promise<Post[]> {
    return new Promise((resolve) => {
      const posts: Post[] = [];
      
      gun.get('onx_posts').map().once((postData, postId) => {
        if (postData && postData.userId) {
          // Get basic post data
          const post: any = {
            ...postData,
            id: postId,
            images: [],
            tags: []
          };
          
          // We'll collect all posts first, then resolve after a timeout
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
          
          // Get user info
          gun.get('onx_users').get(post.userId).once((userData) => {
            if (userData) {
              post.user = {
                id: post.userId,
                username: post.userId,
                fullName: userData.fullName || post.userId,
                avatar: userData.avatar
              };
            } else {
              post.user = {
                id: post.userId,
                username: post.userId,
                fullName: post.userId
              };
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

  static async getUserPosts(userId: string): Promise<Post[]> {
    return new Promise((resolve) => {
      const posts: Post[] = [];
      
      gun.get('onx_posts').map().once((postData, postId) => {
        if (postData && postData.userId === userId) {
          // Get basic post data
          const post: any = {
            ...postData,
            id: postId,
            images: [],
            tags: []
          };
          
          // We'll collect all posts first, then resolve after a timeout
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
          
          // Get user info
          gun.get('onx_users').get(userId).once((userData) => {
            if (userData) {
              post.user = {
                id: userId,
                username: userId,
                fullName: userData.fullName || userId,
                avatar: userData.avatar
              };
            } else {
              post.user = {
                id: userId,
                username: userId,
                fullName: userId
              };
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

  static async getBookmarkedPosts(userId: string): Promise<Post[]> {
    return new Promise((resolve) => {
      const bookmarkedPostIds: string[] = [];
      
      // First get all bookmarked post IDs
      gun.get('onx_bookmarks').get(userId).map().once((bookmarkData, postId) => {
        if (bookmarkData) {
          bookmarkedPostIds.push(postId);
        }
      });
      
      // Wait a bit for all bookmarked post IDs to be collected
      setTimeout(() => {
        if (bookmarkedPostIds.length === 0) {
          resolve([]);
          return;
        }
        
        const posts: Post[] = [];
        let loadedCount = 0;
        
        // For each bookmarked post ID, get the post data
        bookmarkedPostIds.forEach(postId => {
          gun.get('onx_posts').get(postId).once((postData) => {
            loadedCount++;
            
            if (postData && postData.userId) {
              // Get basic post data
              const post: any = {
                ...postData,
                id: postId,
                images: [],
                tags: [],
                isBookmarked: true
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
              
              // Get user info
              gun.get('onx_users').get(post.userId).once((userData) => {
                if (userData) {
                  post.user = {
                    id: post.userId,
                    username: post.userId,
                    fullName: userData.fullName || post.userId,
                    avatar: userData.avatar
                  };
                } else {
                  post.user = {
                    id: post.userId,
                    username: post.userId,
                    fullName: post.userId
                  };
                }
              });
            }
            
            // When all posts are loaded, resolve
            if (loadedCount === bookmarkedPostIds.length) {
              resolve(posts.sort((a, b) => 
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              ));
            }
          });
        });
        
        // Failsafe: if some posts don't load, resolve after a timeout
        setTimeout(() => {
          if (posts.length < bookmarkedPostIds.length) {
            resolve(posts.sort((a, b) => 
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            ));
          }
        }, 1000);
      }, 300);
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
          
          // Note: We can't easily delete all bookmarks pointing to this post
          // as Gun.js doesn't support querying across users
        }
      });
    } catch (error) {
      console.error('PostsService: Error deleting post:', error);
      throw error;
    }
  }
}