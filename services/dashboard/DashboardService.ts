import { orbitdbService } from '@/services/orbitdb';

export class DashboardService {
  static async countUsers(): Promise<number> {
    const db = await orbitdbService.openDoc('users');
    return db.all().length;
  }

  static async countActiveUsers(): Promise<number> {
    const db = await orbitdbService.openDoc('users');
    return db
      .all()
      .filter((u: any) => u && u.isOnline)
      .length;
  }

  static async countPosts(): Promise<number> {
    const db = await orbitdbService.openDoc('posts');
    return db.all().length;
  }

  static async countMessages(): Promise<number> {
    const feed = await orbitdbService.openFeed('messages_global');
    const entries = feed.iterator({ limit: -1 }).collect();
    return entries.length;
  }

  static async countBusinesses(): Promise<number> {
    const db = await orbitdbService.openDoc('businesses');
    return db.all().length;
  }

  static async countFlaggedContent(): Promise<number> {
    const db = await orbitdbService.openDoc('flagged_content');
    return db.all().length;
  }

  static async loadFlaggedContent(): Promise<any[]> {
    const db = await orbitdbService.openDoc('flagged_content');
    const items = db.all().map((d: any) => ({
      id: d._id,
      ...d,
      timestamp: d.timestamp || new Date().toISOString(),
    }));
    return items
      .sort(
        (a: any, b: any) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      )
      .slice(0, 5);
  }

  static async loadRecentUsers(): Promise<any[]> {
    const db = await orbitdbService.openDoc('users');
    const users = db.all().map((u: any) => ({
      username: u._id,
      fullName: u.fullName || u._id,
      avatar: u.avatar,
      createdAt: u.createdAt || new Date().toISOString(),
      isOnline: u.isOnline || false,
    }));
    return users
      .sort(
        (a: any, b: any) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 5);
  }
}
