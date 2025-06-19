import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { Story } from '@/types';

export class StoriesService {
  static async createStory(data: { userId: string; content: string; mediaUrl?: string }): Promise<Story> {
    const id = generateId();
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const story: Story = {
      id,
      userId: data.userId,
      content: data.content,
      mediaUrl: data.mediaUrl,
      createdAt,
      expiresAt,
      viewsCount: 0,
    };
    gun.get('onx_stories').get(id).put(story);
    return story;
  }

  static async getStories(): Promise<Story[]> {
    return new Promise(resolve => {
      const stories: Story[] = [];
      const now = Date.now();
      gun.get('onx_stories').map().once((storyData, storyId) => {
        if (storyData && storyData.userId) {
          const expires = new Date(storyData.expiresAt || 0).getTime();
          if (expires > now) {
            stories.push({ id: storyId, ...storyData });
          }
        }
      });
      setTimeout(() => {
        resolve(stories.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
      }, 200);
    });
  }

  static async getStoriesByUser(userId: string): Promise<Story[]> {
    const stories = await this.getStories();
    return stories.filter(s => s.userId === userId);
  }

  static async deleteStory(storyId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        gun
          .get('onx_stories')
          .get(storyId)
          .put(null, (ack: any) => {
            ack.err ? reject(new Error(ack.err)) : resolve();
          });
      } catch (error) {
        reject(error);
      }
    });
  }
}
