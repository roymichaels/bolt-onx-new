import { useState, useEffect, useCallback, useRef } from 'react';
import { PostsService, Post } from '@/services/posts/PostsService';
import { useGlobalState } from './useGlobalState';
import { gun } from '@/services/gun';
import { Alert } from 'react-native';

export function usePosts() {
  const { currentUser } = useGlobalState();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [bookmarkedPostIds, setBookmarkedPostIds] = useState<string[]>([]);
  const isMounted = useRef(true);
  const listenerRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (listenerRef.current) {
        listenerRef.current();
        listenerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadPosts();
      loadLikedPosts();
      loadBookmarkedPosts();
      setupRealTimeListener();
    }
  }, [currentUser]);

  const loadPosts = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    try {
      console.log('usePosts: Loading all posts');
      const allPosts = await PostsService.getAllPosts();
      
      if (isMounted.current) {
        console.log('usePosts: Setting', allPosts.length, 'posts');
        setPosts(allPosts);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const loadLikedPosts = async () => {
    if (!currentUser) return;
    
    try {
      console.log('usePosts: Loading liked posts');
      
      // Get all post IDs that the user has liked
      const likedIds: string[] = [];
      
      gun.get('onx_post_likes').map().once((likesData, postId) => {
        if (likesData) {
          gun.get('onx_post_likes').get(postId).get(currentUser.username).once((likeData) => {
            if (likeData) {
              likedIds.push(postId);
              
              // Update post in state if it exists
              setPosts(prev => prev.map(post => 
                post.id === postId ? { ...post, isLiked: true } : post
              ));
            }
          });
        }
      });
      
      setTimeout(() => {
        if (isMounted.current) {
          console.log('usePosts: Found', likedIds.length, 'liked posts');
          setLikedPostIds(likedIds);
        }
      }, 500);
    } catch (error) {
      console.error('Error loading liked posts:', error);
    }
  };

  const loadBookmarkedPosts = async () => {
    if (!currentUser) return;
    
    try {
      console.log('usePosts: Loading bookmarked posts');
      
      // Get all post IDs that the user has bookmarked
      const bookmarkedIds: string[] = [];
      
      gun.get('onx_bookmarks').get(currentUser.username).map().once((bookmarkData, postId) => {
        if (bookmarkData) {
          bookmarkedIds.push(postId);
          
          // Update post in state if it exists
          setPosts(prev => prev.map(post => 
            post.id === postId ? { ...post, isBookmarked: true } : post
          ));
        }
      });
      
      setTimeout(() => {
        if (isMounted.current) {
          console.log('usePosts: Found', bookmarkedIds.length, 'bookmarked posts');
          setBookmarkedPostIds(bookmarkedIds);
        }
      }, 500);
    } catch (error) {
      console.error('Error loading bookmarked posts:', error);
    }
  };

  const setupRealTimeListener = () => {
    // Clean up previous listener if exists
    if (listenerRef.current) {
      listenerRef.current();
    }
    
    console.log('usePosts: Setting up real-time listener');
    
    // Direct Gun.js subscription for more reliable updates
    const postsListener = gun.get('onx_posts').map().on((postData, postId) => {
      if (postData && postData.content && isMounted.current) {
        console.log('usePosts: Real-time update for post:', postId);
        
        const post = { 
          ...postData, 
          id: postId,
          avatar: postData.avatar || null, // Ensure null instead of undefined
          image: postData.image || null, // Ensure null instead of undefined
          isLiked: likedPostIds.includes(postId),
          isBookmarked: bookmarkedPostIds.includes(postId)
        };
        
        setPosts(prev => {
          // Check if post already exists
          const exists = prev.some(p => p.id === postId);
          
          if (exists) {
            // Update existing post
            return prev.map(p => p.id === postId ? post : p)
              .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          } else {
            // Add new post
            return [post, ...prev]
              .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          }
        });
      }
    });
    
    listenerRef.current = () => postsListener.off();
    
    return () => {
      if (listenerRef.current) {
        listenerRef.current();
        listenerRef.current = null;
      }
    };
  };

  const createPost = async (content: string, image?: string): Promise<Post | null> => {
    if (!currentUser || !content.trim()) return null;
    
    try {
      const post = await PostsService.createPost({
        userId: currentUser.username,
        username: currentUser.username,
        fullName: currentUser.fullName,
        avatar: currentUser.avatar || null, // Ensure null instead of undefined
        content: content.trim(),
        image: image || null, // Ensure null instead of undefined
      });
      
      return post;
    } catch (error) {
      console.error('Error creating post:', error);
      return null;
    }
  };

  const updatePost = async (postId: string, content: string, image?: string): Promise<boolean> => {
    if (!currentUser || !content.trim()) return false;
    
    try {
      const timestamp = new Date().toISOString();
      
      const updatedPost = {
        content: content.trim(),
        image: image || null, // Ensure null instead of undefined
        updatedAt: timestamp
      };
      
      return new Promise((resolve) => {
        gun.get('onx_posts').get(postId).put(updatedPost, (ack) => {
          if (ack.err) {
            console.error('Error updating post:', ack.err);
            resolve(false);
            return;
          }
          
          console.log('Post updated successfully');
          resolve(true);
        });
      });
    } catch (error) {
      console.error('Error updating post:', error);
      return false;
    }
  };

  const deletePost = async (postId: string): Promise<boolean> => {
    if (!currentUser) return false;
    
    try {
      // Check if post exists and belongs to current user
      const post = posts.find(p => p.id === postId);
      
      if (!post) {
        console.error('Post not found:', postId);
        return false;
      }
      
      if (post.username !== currentUser.username) {
        console.error('Cannot delete post: not the owner');
        Alert.alert('Error', 'You can only delete your own posts');
        return false;
      }
      
      // Delete post from Gun.js
      gun.get('onx_posts').get(postId).put(null, (ack) => {
        if (ack.err) {
          console.error('Error deleting post:', ack.err);
          Alert.alert('Error', 'Failed to delete post. Please try again.');
          return;
        }
        
        console.log('Post deleted successfully');
        
        // Update user's post count
        gun.get('onx_users').get(currentUser.username).once((userData) => {
          if (userData && userData.postsCount) {
            const currentCount = userData.postsCount;
            gun.get('onx_users').get(currentUser.username).get('postsCount').put(Math.max(0, currentCount - 1));
          }
        });
        
        // Remove post from state
        if (isMounted.current) {
          setPosts(prev => prev.filter(p => p.id !== postId));
        }
      });
      
      return true;
    } catch (error) {
      console.error('Error deleting post:', error);
      return false;
    }
  };

  const likePost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      console.log('usePosts: Liking post:', postId);
      
      // Optimistic update
      const isCurrentlyLiked = likedPostIds.includes(postId);
      
      if (isCurrentlyLiked) {
        setLikedPostIds(prev => prev.filter(id => id !== postId));
        setPosts(prev => prev.map(post => 
          post.id === postId 
            ? { ...post, likes: Math.max(0, post.likes - 1), isLiked: false }
            : post
        ));
      } else {
        setLikedPostIds(prev => [...prev, postId]);
        setPosts(prev => prev.map(post => 
          post.id === postId 
            ? { ...post, likes: post.likes + 1, isLiked: true }
            : post
        ));
      }
      
      // Perform actual update
      await PostsService.likePost(postId, currentUser.username);
    } catch (error) {
      console.error('Error liking post:', error);
      // Revert optimistic update on error
      loadPosts();
    }
  };

  const bookmarkPost = (postId: string) => {
    if (!currentUser) return;
    
    console.log('usePosts: Bookmarking post:', postId);
    
    const isCurrentlyBookmarked = bookmarkedPostIds.includes(postId);
    
    if (isCurrentlyBookmarked) {
      setBookmarkedPostIds(prev => prev.filter(id => id !== postId));
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, isBookmarked: false }
          : post
      ));
      
      // Remove from bookmarks in Gun.js
      gun.get('onx_bookmarks').get(currentUser.username).get(postId).put(null);
    } else {
      setBookmarkedPostIds(prev => [...prev, postId]);
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, isBookmarked: true }
          : post
      ));
      
      // Add to bookmarks in Gun.js
      gun.get('onx_bookmarks').get(currentUser.username).get(postId).put({
        postId,
        timestamp: new Date().toISOString(),
      });
    }
  };

  return {
    posts,
    loading,
    likedPostIds,
    bookmarkedPostIds,
    createPost,
    updatePost,
    deletePost,
    likePost,
    bookmarkPost,
    refresh: loadPosts,
  };
}