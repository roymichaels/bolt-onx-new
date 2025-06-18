import { useState, useEffect, useRef } from 'react';
import { StoriesService } from '@/services/stories/StoriesService';
import { Story } from '@/types';
import { useGlobalState } from './useGlobalState';
import { isAdminOrAbove } from '@/utils/helpers';

export function useStories() {
  const { currentUser } = useGlobalState();
  const [stories, setStories] = useState<Story[]>([]);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    if (currentUser) loadStories();
    return () => {
      isMounted.current = false;
    };
  }, [currentUser]);

  const loadStories = async () => {
    if (!currentUser) return;
    const data = await StoriesService.getStories();
    if (isMounted.current) setStories(data);
  };

  const createStory = async (content: string, mediaUrl?: string) => {
    if (!currentUser) return null;
    if (!isAdminOrAbove(currentUser.role)) return null;
    const story = await StoriesService.createStory({
      userId: currentUser.username,
      content,
      mediaUrl,
      role: currentUser.role,
    });
    if (isMounted.current) setStories(prev => [story, ...prev]);
    return story;
  };

  return { stories, createStory, refresh: loadStories };
}
