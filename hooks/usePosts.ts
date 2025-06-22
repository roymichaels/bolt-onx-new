// usePosts.ts

import { useState, useEffect, useRef } from 'react';
import { Alert, Platform } from 'react-native';
import { PostsService } from '@/services/posts/PostsService';
import { BusinessService } from '@/services/business/BusinessService';
import { Post, UserRole } from '@/types';
import { useGlobalState } from './useGlobalState';
import { isAdminOrAbove } from '@/utils/helpers';
import i18n from '@/i18n';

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
    if (currentUser) loadPosts();
    return () => {
      isMounted.current = false;
    };
  }, [currentUser]);

  const loadPosts = async () => {
    if (!currentUser) return;

    setLoading(true);
    setError(null);
    try {
      const allPosts = await PostsService.getFeedPosts(currentUser.username);
      const likedIds: string[] = [];
      const bookmarkedIds: string[] = [];

      const updatedPosts = await Promise.all(
        allPosts.map(async (post) => {
          const isLiked = await PostsService.isPostLiked(
            post.id,
            currentUser.username,
          );
          const isBookmarked = await PostsService.isPostBookmarked(
            post.id,
            currentUser.username,
          );
          if (isLiked) likedIds.push(post.id);
          if (isBookmarked) bookmarkedIds.push(post.id);
          return { ...post, isLiked, isBookmarked };
        }),
      );

      if (isMounted.current) {
        setPosts(updatedPosts);
        setLikedPostIds(likedIds);
        setBookmarkedPostIds(bookmarkedIds);
      }
    } catch (err: any) {
      if (isMounted.current) setError(err.message || 'Failed to load posts');
    } finally {
      if (isMounted.current) setLoading(false);
    }
  };

  const createPost = async (
    content: string,
    images?: string[],
    tags?: string[],
    location?: string,
  ) => {
    if (!currentUser || !isAdminOrAbove(currentUser.role as UserRole))
      return null;

    try {
      const post = await PostsService.createPost({
        userId: currentUser.username,
        username: currentUser.username,
        fullName: currentUser.fullName,
        avatar: currentUser.avatar,
        content,
        images,
        tags,
        location,
        role: currentUser.role,
      });

      if (isMounted.current) setPosts((prev) => [post, ...prev]);
      return post;
    } catch (err: any) {
      if (isMounted.current) setError(err.message || 'Failed to create post');
      return null;
    }
  };

  const updatePost = async (
    postId: string,
    updates: {
      content?: string;
      images?: string[] | null;
      tags?: string[] | null;
      location?: string | null;
      visibility?: string;
    },
  ) => {
    if (!currentUser) return false;

    try {
      const success = await PostsService.updatePost(postId, updates);
      if (success && isMounted.current) loadPosts();
      return success;
    } catch (err: any) {
      if (isMounted.current) setError(err.message || 'Failed to update post');
      return false;
    }
  };

  const likePost = async (postId: string) => {
    if (!currentUser) return;

    try {
      const isLiked = likedPostIds.includes(postId);
      if (isLiked) {
        await PostsService.unlikePost(postId, currentUser.username);
        if (isMounted.current)
          setLikedPostIds((prev) => prev.filter((id) => id !== postId));
      } else {
        await PostsService.likePost(postId, currentUser.username);
        if (isMounted.current) setLikedPostIds((prev) => [...prev, postId]);
      }

      if (isMounted.current) {
        setPosts((prev) =>
          prev.map((post) =>
            post.id === postId
              ? {
                  ...post,
                  isLiked: !isLiked,
                  likesCount: isLiked
                    ? Math.max(0, (post.likesCount ?? 0) - 1)
                    : (post.likesCount ?? 0) + 1,
                  likes: isLiked
                    ? Math.max(0, (post.likes ?? 0) - 1)
                    : (post.likes ?? 0) + 1,
                }
              : post,
          ),
        );
      }
    } catch (err: any) {
      if (isMounted.current)
        setError(err.message || 'Failed to like/unlike post');
    }
  };

  const bookmarkPost = async (postId: string) => {
    if (!currentUser) return;

    try {
      const isBookmarked = bookmarkedPostIds.includes(postId);
      if (isBookmarked) {
        await PostsService.unbookmarkPost(postId, currentUser.username);
        if (isMounted.current)
          setBookmarkedPostIds((prev) => prev.filter((id) => id !== postId));
      } else {
        await PostsService.bookmarkPost(postId, currentUser.username);
        if (isMounted.current)
          setBookmarkedPostIds((prev) => [...prev, postId]);
      }

      if (isMounted.current) {
        setPosts((prev) =>
          prev.map((post) =>
            post.id === postId
              ? { ...post, isBookmarked: !isBookmarked }
              : post,
          ),
        );
      }
    } catch (err: any) {
      if (isMounted.current)
        setError(err.message || 'Failed to bookmark/unbookmark post');
    }
  };

  const deletePost = async (postId: string) => {
    if (!currentUser) return;
    const post = posts.find((p) => p.id === postId);
    const isBusinessPost = post?.id.startsWith('bizpost-') || false;
    const bizPostId = isBusinessPost ? post!.id.replace('bizpost-', '') : null;
    const bizId = isBusinessPost ? post!.userId : null;

    const confirmDelete = async () => {
      setLoading(true);
      try {
        if (isBusinessPost && bizId && bizPostId) {
          await BusinessService.deleteBusinessPost(bizId, bizPostId);
        } else {
          await PostsService.deletePost(postId);
        }
        if (isMounted.current) {
          setPosts((prev) => prev.filter((p) => p.id !== postId));
          setLikedPostIds((prev) => prev.filter((id) => id !== postId));
          setBookmarkedPostIds((prev) => prev.filter((id) => id !== postId));
        }
      } catch (err: any) {
        if (isMounted.current) {
          setError(err.message || 'Failed to delete post');
          Alert.alert(i18n.t('general.error'), i18n.t('usePosts.deleteFailed'));
        }
      } finally {
        if (isMounted.current) setLoading(false);
      }
    };

    if (Platform.OS === 'web') {
      const confirmed = window.confirm(i18n.t('general.deleteConfirm'));
      if (confirmed) await confirmDelete();
    } else {
      Alert.alert(i18n.t('general.delete'), i18n.t('usePosts.deleteConfirm'), [
        { text: i18n.t('general.cancel'), style: 'cancel' },
        {
          text: i18n.t('general.delete'),
          style: 'destructive',
          onPress: confirmDelete,
        },
      ]);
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
