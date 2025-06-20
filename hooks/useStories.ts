import { useState, useEffect, useRef } from 'react';
import { StoriesService } from '@/services/stories/StoriesService';
import { Story, UserRole } from '@/types';
import { useGlobalState } from './useGlobalState';
import { isAdminOrAbove } from '@/utils/helpers';

export function useStories(userId?: string) {
  const { currentUser } = useGlobalState();
  const [stories, setStories] = useState<Story[]>([]);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    if (currentUser || userId) loadStories();
    return () => {
      isMounted.current = false;
    };
  }, [currentUser, userId]);

  const loadStories = async () => {
    if (userId) {
      const data = await StoriesService.getStoriesByUser(userId);
      if (isMounted.current) setStories(data);
      return;
    }
    if (!currentUser) return;
    const data = await StoriesService.getStories();
    if (isMounted.current) setStories(data);
  };

  const createStory = async (content: string, mediaUrl?: string) => {
    if (!currentUser) return null;
    if (userId && currentUser.username !== userId && !isAdminOrAbove(currentUser.role as UserRole)) {
      return null;
    }
    const story = await StoriesService.createStory({
      userId: currentUser.username,
      content,
      mediaUrl,
    });
    if (isMounted.current) setStories(prev => [story, ...prev]);
    return story;
  };

  const deleteStory = async (storyId: string) => {
    if (!currentUser) return;
    const story = stories.find(s => s.id === storyId);
    if (!story) return;
    if (story.userId !== currentUser.username && !isAdminOrAbove(currentUser.role as UserRole)) return;
    await StoriesService.deleteStory(storyId);
    if (isMounted.current) setStories(prev => prev.filter(s => s.id !== storyId));
  };

  return { stories, createStory, deleteStory, refresh: loadStories };
}
