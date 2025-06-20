import { gun } from '@/services/gun';

export class DashboardService {
  static async countUsers(): Promise<number> {
    return new Promise(resolve => {
      let count = 0;
      gun
        .get('onx_users')
        .map()
        .once(() => {
          count++;
        });

      setTimeout(() => resolve(count), 500);
    });
  }

  static async countActiveUsers(): Promise<number> {
    return new Promise(resolve => {
      let count = 0;
      gun
        .get('onx_users')
        .map()
        .once(userData => {
          if (userData && userData.isOnline) {
            count++;
          }
        });

      setTimeout(() => resolve(count), 500);
    });
  }

  static async countPosts(): Promise<number> {
    return new Promise(resolve => {
      let count = 0;
      gun
        .get('onx_posts')
        .map()
        .once(() => {
          count++;
        });

      setTimeout(() => resolve(count), 500);
    });
  }

  static async countMessages(): Promise<number> {
    return new Promise(resolve => {
      let count = 0;
      gun
        .get('onx_chats')
        .map()
        .once((chatData, chatId) => {
          gun
            .get('onx_chats')
            .get(chatId)
            .map()
            .once(() => {
              count++;
            });
        });

      setTimeout(() => resolve(count), 500);
    });
  }

  static async countBusinesses(): Promise<number> {
    return new Promise(resolve => {
      let count = 0;
      gun
        .get('onx_businesses')
        .map()
        .once(() => {
          count++;
        });

      setTimeout(() => resolve(count), 500);
    });
  }

  static async countFlaggedContent(): Promise<number> {
    return new Promise(resolve => {
      let count = 0;
      gun
        .get('onx_flagged_content')
        .map()
        .once(() => {
          count++;
        });

      setTimeout(() => resolve(count), 500);
    });
  }

  static async loadFlaggedContent(): Promise<any[]> {
    return new Promise(resolve => {
      const items: any[] = [];
      gun
        .get('onx_flagged_content')
        .map()
        .once((flaggedData, flaggedId) => {
          if (flaggedData) {
            items.push({
              id: flaggedId,
              ...flaggedData,
              timestamp: flaggedData.timestamp || new Date().toISOString(),
            });
          }
        });

      setTimeout(() => {
        resolve(
          items
            .sort(
              (a, b) =>
                new Date(b.timestamp).getTime() -
                new Date(a.timestamp).getTime(),
            )
            .slice(0, 5),
        );
      }, 500);
    });
  }

  static async loadRecentUsers(): Promise<any[]> {
    return new Promise(resolve => {
      const users: any[] = [];
      gun
        .get('onx_users')
        .map()
        .once((userData, username) => {
          if (userData) {
            users.push({
              username,
              fullName: userData.fullName || username,
              avatar: userData.avatar,
              createdAt: userData.createdAt || new Date().toISOString(),
              isOnline: userData.isOnline || false,
            });
          }
        });

      setTimeout(() => {
        resolve(
          users
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() -
                new Date(a.createdAt).getTime(),
            )
            .slice(0, 5),
        );
      }, 500);
    });
  }
}

