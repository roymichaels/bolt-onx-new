import { useState, useEffect, useRef } from 'react';
import { PostsService } from '@/services/posts/PostsService';
import { Post } from '@/types';

export function useUserPosts(userId?: string) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const isMounted = useRef(true);

  useEffect(() => {
    if (!userId) return;
    loadPosts();
    return () => {
      isMounted.current = false;
    };
  }, [userId]);

  const loadPosts = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await PostsService.getUserPosts(userId);
      if (isMounted.current) {
        setPosts(data);
      }
    } catch (err) {
      console.error('Error loading user posts:', err);
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  return { posts, loading, refresh: loadPosts };
}
