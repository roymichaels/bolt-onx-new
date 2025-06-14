import { useState, useEffect, useCallback } from 'react';
import { PostsService } from '@/services/posts/PostsService';
import { Post } from '@/types';
import { useGlobalState } from './useGlobalState';

export function usePosts() {
  const { currentUser } = useGlobalState();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [bookmarkedPosts, setBookmarkedPosts] = useState<string[]>([]);

  useEffect(() => {
    if (currentUser) {
      loadPosts();
    }
  }, [currentUser]);

  const loadPosts = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    setError(null);
    try {
      const allPosts = await PostsService.getPosts();
      
      // Mark posts as liked/bookmarked
      const updatedPosts = await Promise.all(allPosts.map(async (post) => {
        const isLiked = await PostsService.isPostLiked(post.id, currentUser.username);
        const isBookmarked = await PostsService.isPostBookmarked(post.id, currentUser.username);
        
        if (isLiked) {
          setLikedPosts(prev => [...prev, post.id]);
        }
        
        if (isBookmarked) {
          setBookmarkedPosts(prev => [...prev, post.id]);
        }
        
        return {
          ...post,
          isLiked,
          isBookmarked
        };
      }));
      
      setPosts(updatedPosts);
    } catch (err: any) {
      console.error('Error loading posts:', err);
      setError(err.message || 'Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const createPost = async (content: string, images?: string[], tags?: string[], location?: string) => {
    if (!currentUser) return null;
    
    setError(null);
    try {
      const post = await PostsService.createPost({
        userId: currentUser.username,
        content,
        images,
        tags,
        location
      });
      
      // Add user data to the post
      const postWithUser = {
        ...post,
        user: {
          id: currentUser.id,
          username: currentUser.username,
          fullName: currentUser.fullName,
          avatar: currentUser.avatar
        }
      };
      
      setPosts(prev => [postWithUser, ...prev]);
      return postWithUser;
    } catch (err: any) {
      console.error('Error creating post:', err);
      setError(err.message || 'Failed to create post');
      return null;
    }
  };

  const likePost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      const isLiked = likedPosts.includes(postId);
      
      if (isLiked) {
        await PostsService.unlikePost(postId, currentUser.username);
        setLikedPosts(prev => prev.filter(id => id !== postId));
      } else {
        await PostsService.likePost(postId, currentUser.username);
        setLikedPosts(prev => [...prev, postId]);
      }
      
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { 
              ...post, 
              isLiked: !isLiked,
              likesCount: isLiked ? Math.max(0, post.likesCount - 1) : post.likesCount + 1 
            }
          : post
      ));
    } catch (err: any) {
      console.error('Error toggling like:', err);
      setError(err.message || 'Failed to like/unlike post');
    }
  };

  const bookmarkPost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      const isBookmarked = bookmarkedPosts.includes(postId);
      
      if (isBookmarked) {
        await PostsService.unbookmarkPost(postId, currentUser.username);
        setBookmarkedPosts(prev => prev.filter(id => id !== postId));
      } else {
        await PostsService.bookmarkPost(postId, currentUser.username);
        setBookmarkedPosts(prev => [...prev, postId]);
      }
      
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, isBookmarked: !isBookmarked }
          : post
      ));
    } catch (err: any) {
      console.error('Error toggling bookmark:', err);
      setError(err.message || 'Failed to bookmark/unbookmark post');
    }
  };

  const deletePost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      await PostsService.deletePost(postId);
      setPosts(prev => prev.filter(post => post.id !== postId));
    } catch (err: any) {
      console.error('Error deleting post:', err);
      setError(err.message || 'Failed to delete post');
    }
  };

  return {
    posts,
    loading,
    error,
    createPost,
    likePost,
    bookmarkPost,
    deletePost,
    refresh: loadPosts,
  };
}

export function useUserPosts(username?: string) {
  const { currentUser } = useGlobalState();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [likedPosts, setLikedPosts] = useState<string[]>([]);
  const [bookmarkedPosts, setBookmarkedPosts] = useState<string[]>([]);

  useEffect(() => {
    if (currentUser && username) {
      loadUserPosts();
    }
  }, [currentUser, username]);

  const loadUserPosts = async () => {
    if (!currentUser) return;
    
    const targetUsername = username || currentUser.username;
    
    setLoading(true);
    setError(null);
    try {
      const userPosts = await PostsService.getUserPosts(targetUsername);
      
      // Mark posts as liked/bookmarked
      const updatedPosts = await Promise.all(userPosts.map(async (post) => {
        const isLiked = await PostsService.isPostLiked(post.id, currentUser.username);
        const isBookmarked = await PostsService.isPostBookmarked(post.id, currentUser.username);
        
        if (isLiked) {
          setLikedPosts(prev => [...prev, post.id]);
        }
        
        if (isBookmarked) {
          setBookmarkedPosts(prev => [...prev, post.id]);
        }
        
        return {
          ...post,
          isLiked,
          isBookmarked
        };
      }));
      
      setPosts(updatedPosts);
    } catch (err: any) {
      console.error('Error loading user posts:', err);
      setError(err.message || 'Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  const likePost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      const isLiked = likedPosts.includes(postId);
      
      if (isLiked) {
        await PostsService.unlikePost(postId, currentUser.username);
        setLikedPosts(prev => prev.filter(id => id !== postId));
      } else {
        await PostsService.likePost(postId, currentUser.username);
        setLikedPosts(prev => [...prev, postId]);
      }
      
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { 
              ...post, 
              isLiked: !isLiked,
              likesCount: isLiked ? Math.max(0, post.likesCount - 1) : post.likesCount + 1 
            }
          : post
      ));
    } catch (err: any) {
      console.error('Error toggling like:', err);
      setError(err.message || 'Failed to like/unlike post');
    }
  };

  const bookmarkPost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      const isBookmarked = bookmarkedPosts.includes(postId);
      
      if (isBookmarked) {
        await PostsService.unbookmarkPost(postId, currentUser.username);
        setBookmarkedPosts(prev => prev.filter(id => id !== postId));
      } else {
        await PostsService.bookmarkPost(postId, currentUser.username);
        setBookmarkedPosts(prev => [...prev, postId]);
      }
      
      setPosts(prev => prev.map(post => 
        post.id === postId 
          ? { ...post, isBookmarked: !isBookmarked }
          : post
      ));
    } catch (err: any) {
      console.error('Error toggling bookmark:', err);
      setError(err.message || 'Failed to bookmark/unbookmark post');
    }
  };

  const deletePost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      await PostsService.deletePost(postId);
      setPosts(prev => prev.filter(post => post.id !== postId));
    } catch (err: any) {
      console.error('Error deleting post:', err);
      setError(err.message || 'Failed to delete post');
    }
  };

  return {
    posts,
    loading,
    error,
    likePost,
    bookmarkPost,
    deletePost,
    refresh: loadUserPosts,
  };
}

export function useBookmarkedPosts() {
  const { currentUser } = useGlobalState();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      loadBookmarkedPosts();
    }
  }, [currentUser]);

  const loadBookmarkedPosts = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    setError(null);
    try {
      const bookmarkedPosts = await PostsService.getBookmarkedPosts(currentUser.username);
      setPosts(bookmarkedPosts);
    } catch (err: any) {
      console.error('Error loading bookmarked posts:', err);
      setError(err.message || 'Failed to load bookmarked posts');
    } finally {
      setLoading(false);
    }
  };

  const unbookmarkPost = async (postId: string) => {
    if (!currentUser) return;
    
    try {
      await PostsService.unbookmarkPost(postId, currentUser.username);
      setPosts(prev => prev.filter(post => post.id !== postId));
    } catch (err: any) {
      console.error('Error unbookmarking post:', err);
      setError(err.message || 'Failed to unbookmark post');
    }
  };

  return {
    posts,
    loading,
    error,
    unbookmarkPost,
    refresh: loadBookmarkedPosts,
  };
}