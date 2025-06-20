import { gun } from '@/services/gun';

export interface ActivityPoint {
  date: string;
  value: number;
}

export class AnalyticsService {
  static async getUserGrowth(days: number): Promise<ActivityPoint[]> {
    const counts = new Map<string, number>();
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    return new Promise(resolve => {
      gun.get('onx_users').map().once(userData => {
        if (userData && userData.createdAt) {
          const dateStr = userData.createdAt.slice(0, 10);
          const date = new Date(dateStr);
          if (date >= cutoff) {
            counts.set(dateStr, (counts.get(dateStr) || 0) + 1);
          }
        }
      });

      setTimeout(() => {
        const points: ActivityPoint[] = [];
        for (let i = 0; i < days; i++) {
          const d = new Date(cutoff.getTime() + i * 86400000);
          const key = d.toISOString().slice(0, 10);
          points.push({ date: key, value: counts.get(key) || 0 });
        }
        resolve(points);
      }, 500);
    });
  }

  static async getPostActivity(days: number): Promise<ActivityPoint[]> {
    const counts = new Map<string, number>();
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    return new Promise(resolve => {
      gun.get('onx_posts').map().once(postData => {
        if (postData && postData.createdAt) {
          const dateStr = postData.createdAt.slice(0, 10);
          const date = new Date(dateStr);
          if (date >= cutoff) {
            counts.set(dateStr, (counts.get(dateStr) || 0) + 1);
          }
        }
      });

      setTimeout(() => {
        const points: ActivityPoint[] = [];
        for (let i = 0; i < days; i++) {
          const d = new Date(cutoff.getTime() + i * 86400000);
          const key = d.toISOString().slice(0, 10);
          points.push({ date: key, value: counts.get(key) || 0 });
        }
        resolve(points);
      }, 500);
    });
  }

  static async getActiveUsers(days: number): Promise<ActivityPoint[]> {
    const counts = new Map<string, Set<string>>();
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    return new Promise(resolve => {
      gun.get('onx_users').map().once((userData, username) => {
        if (!username || !userData) return;
        const activity = userData.lastActivity || userData.lastSeen;
        if (activity) {
          const dateStr = activity.slice(0, 10);
          const date = new Date(dateStr);
          if (date >= cutoff) {
            if (!counts.has(dateStr)) counts.set(dateStr, new Set());
            counts.get(dateStr)!.add(username);
          }
        }
      });

      setTimeout(() => {
        const points: ActivityPoint[] = [];
        for (let i = 0; i < days; i++) {
          const d = new Date(cutoff.getTime() + i * 86400000);
          const key = d.toISOString().slice(0, 10);
          points.push({ date: key, value: counts.get(key)?.size || 0 });
        }
        resolve(points);
      }, 500);
    });
  }

  static async getMessageCounts(days: number): Promise<ActivityPoint[]> {
    const counts = new Map<string, number>();
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    return new Promise(resolve => {
      gun.get('onx_chats').map().once((chatData, chatId) => {
        if (!chatId) return;
        gun
          .get('onx_chats')
          .get(chatId)
          .map()
          .once(messageData => {
            if (messageData && messageData.timestamp) {
              const date = new Date(messageData.timestamp);
              if (date >= cutoff) {
                const dateStr = date.toISOString().slice(0, 10);
                counts.set(dateStr, (counts.get(dateStr) || 0) + 1);
              }
            }
          });
      });

      setTimeout(() => {
        const points: ActivityPoint[] = [];
        for (let i = 0; i < days; i++) {
          const d = new Date(cutoff.getTime() + i * 86400000);
          const key = d.toISOString().slice(0, 10);
          points.push({ date: key, value: counts.get(key) || 0 });
        }
        resolve(points);
      }, 500);
    });
  }
}
