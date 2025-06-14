import { useState, useEffect, useCallback, useRef } from 'react';
import { PostsService } from '@/services/posts/PostsService';
import { Post } from '@/types';
import { useGlobalState } from './useGlobalState';

export function usePosts() {
  const { currentUser } = useGlobalState();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [bookmarkedPostIds, setBookmarkedPostIds] = useState<string[]>([]);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    if (currentUser) {
      loadPosts();
    }
    return () => {
      isMounted.current = false;
    };
  }, [currentUser]);

  const loadPosts = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    setError(null);
    try {
      const allPosts = await PostsService.getPosts();
      
      // Initialize arrays to store liked and bookmarked post IDs
      const likedIds: string[] = [];
      const bookmarkedIds: string[] = [];
      
      // Mark posts as liked/bookmarked
      const updatedPosts = await Promise.all(allPosts.map(async (post) => {
        const isLiked = await PostsService.isPostLiked(post.id, currentUser.username);
        const isBookmarked = await PostsService.isPostBookmarked(post.id, currentUser.username);
        
        if (isLiked) {
          likedIds.push(post.id);
        }
        
        if (isBookmarked) {
          bookmarkedIds.push(post.id);
        }
        
        return {
          ...post,
          isLiked,
          isBookmarked
        };
      }));
      
      if (isMounted.current) {
        setPosts(updatedPosts);
        setLikedPostIds(likedIds);
        setBookmarkedPostIds(bookmarkedIds);
      }
    } catch (err: any) {
      console.error('Error loading posts:', err);
      if (isMounted.current) {
        setError(err.message || 'Failed to load posts');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const createPost = async (content: string, images?: string[], tags?: string[], location?: string) => {
    if (!currentUser) return null;
    
    setError(null);
    try {
      const post = await PostsService.createPost({
        userId: currentUser.username,
        username: currentUser.username,
        fullName: currentUser.fullName,
        avatar: currentUser.avatar,
        content,
        images,
        tags,
        location
      });
      
      if (isMounted.current) {
        setPosts(prev => [post, ...prev]);
      }
      return post;
    } catch (err: any) {
      console.error('Error creating post:', err);
      if (isMounted.current) {
        setError(err.message || 'Failed to create post');
      }
      return null;
    }
  };

  const updatePost = async (postId: string, updates: {
    content?: string;
    images?: string[] | null;
    tags?: string[] | null;
    location?: string | null;
    visibility?: string;
  }) => {
    if (!currentUser) return false;
    
    setError(null);
    try {
      const success = await PostsService.updatePost(postId, updates);
      
      if (success && isMounted.current) {
        // Refresh posts to get the updated data
        loadPosts();
      }
      
      return success;
    } catch (err: any) {
      console.error('Error updating post:', err);
      if (isMounted.current) {
        setError(err.message || 'Failed to update post');
      }
      return false;
    }
  };

  const likePost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      const isLiked = likedPostIds && Array.isArray(likedPostIds) && likedPostIds.includes(postId);
      
      if (isLiked) {
        await PostsService.unlikePost(postId, currentUser.username);
        if (isMounted.current) {
          setLikedPostIds(prev => prev.filter(id => id !== postId));
        }
      } else {
        await PostsService.likePost(postId, currentUser.username);
        if (isMounted.current) {
          setLikedPostIds(prev => [...prev, postId]);
        }
      }
      
      if (isMounted.current) {
        setPosts(prev => prev.map(post => 
          post.id === postId 
            ? { 
                ...post, 
                isLiked: !isLiked,
                likesCount: isLiked ? Math.max(0, post.likesCount - 1) : post.likesCount + 1 
              }
            : post
        ));
      }
    } catch (err: any) {
      console.error('Error toggling like:', err);
      if (isMounted.current) {
        setError(err.message || 'Failed to like/unlike post');
      }
    }
  };

  const bookmarkPost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      const isBookmarked = bookmarkedPostIds && Array.isArray(bookmarkedPostIds) && bookmarkedPostIds.includes(postId);
      
      if (isBookmarked) {
        await PostsService.unbookmarkPost(postId, currentUser.username);
        if (isMounted.current) {
          setBookmarkedPostIds(prev => prev.filter(id => id !== postId));
        }
      } else {
        await PostsService.bookmarkPost(postId, currentUser.username);
        if (isMounted.current) {
          setBookmarkedPostIds(prev => [...prev, postId]);
        }
      }
      
      if (isMounted.current) {
        setPosts(prev => prev.map(post => 
          post.id === postId 
            ? { ...post, isBookmarked: !isBookmarked }
            : post
        ));
      }
    } catch (err: any) {
      console.error('Error toggling bookmark:', err);
      if (isMounted.current) {
        setError(err.message || 'Failed to bookmark/unbookmark post');
      }
    }
  };

  const deletePost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      await PostsService.deletePost(postId);
      if (isMounted.current) {
        setPosts(prev => prev.filter(post => post.id !== postId));
      }
    } catch (err: any) {
      console.error('Error deleting post:', err);
      if (isMounted.current) {
        setError(err.message || 'Failed to delete post');
      }
    }
  };

  return {
    posts,
    loading,
    error,
    likedPostIds,
    bookmarkedPostIds,
    createPost,
    updatePost,
    likePost,
    bookmarkPost,
    deletePost,
    refresh: loadPosts,
  };
}