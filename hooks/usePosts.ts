import { useState, useEffect, useCallback, useRef } from 'react';
import { PostsService, Post } from '@/services/posts/PostsService';
import { useGlobalState } from './useGlobalState';

export function usePosts() {
  const { currentUser } = useGlobalState();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [bookmarkedPostIds, setBookmarkedPostIds] = useState<string[]>([]);
  const isMounted = useRef(true);

  useEffect(() => {
    return () => {
      isMounted.current = false;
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
    const unsubscribe = PostsService.onPostsUpdate((post) => {
      if (isMounted.current) {
        setPosts(prev => {
          // Check if post already exists
          const exists = prev.some(p => p.id === post.id);
          
          if (exists) {
            // Update existing post
            return prev.map(p => p.id === post.id ? post : p)
              .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          } else {
            // Add new post
            return [post, ...prev]
              .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          }
        });
      }
    });
    
    return unsubscribe;
  };

  const createPost = async (content: string, image?: string): Promise<Post | null> => {
    if (!currentUser || !content.trim()) return null;
    
    try {
      const post = await PostsService.createPost({
        userId: currentUser.username,
        username: currentUser.username,
        fullName: currentUser.fullName,
        avatar: currentUser.avatar,
        content: content.trim(),
        image,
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
    
    const isCurrentlyBookmarked = bookmarkedPostIds.includes(postId);
    
    if (isCurrentlyBookmarked) {
      setBookmarkedPostIds(prev => prev.filter(id => id !== postId));
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, isBookmarked: false }
          : post
      ));
    } else {
      setBookmarkedPostIds(prev => [...prev, postId]);
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, isBookmarked: true }
          : post
      ));
    }
    
    // In a real app, you would save this to Gun.js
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