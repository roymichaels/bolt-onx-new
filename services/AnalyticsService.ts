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
}
