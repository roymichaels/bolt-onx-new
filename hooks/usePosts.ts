import { useState, useEffect, useCallback, useRef } from 'react';
import { PostsService, Post } from '@/services/posts/PostsService';
import { useGlobalState } from './useGlobalState';
import { gun } from '@/services/gun';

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
      setupRealTimeListener();
    }
  }, [currentUser]);

  const loadPosts = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    try {
      console.log('usePosts: Loading all posts');
      const allPosts = await PostsService.getAllPosts();
      
      // Check which posts are liked by the current user
      const likedIds: string[] = [];
      for (const post of allPosts) {
        const isLiked = await PostsService.isPostLiked(post.id, currentUser.username);
        if (isLiked) {
          likedIds.push(post.id);
          post.isLiked = true;
        }
      }
      
      if (isMounted.current) {
        console.log('usePosts: Setting', allPosts.length, 'posts');
        setPosts(allPosts);
        setLikedPostIds(likedIds);
        setLoading(false);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
      if (isMounted.current) {
        setLoading(false);
      }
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
    likePost,
    bookmarkPost,
    refresh: loadPosts,
  };
}