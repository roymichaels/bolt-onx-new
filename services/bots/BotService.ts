import { gun } from '@/services/gun';
import { generateId } from '@/utils/helpers';
import { PostsService } from '@/services/posts/PostsService';
import { loggingService } from '@/services/logging';

export interface BotToken {
  token: string;
  name: string;
  permissions: string[];
}

export class BotService {
  static async register(
    name: string,
    permissions: string[]
  ): Promise<BotToken> {
    const token = generateId();
    const record: BotToken = { token, name, permissions };
    gun.get('onx_bot_tokens').get(token).put(record);
    return record;
  }

  static async authenticate(token: string): Promise<BotToken | null> {
    return new Promise((resolve) => {
      gun
        .get('onx_bot_tokens')
        .get(token)
        .once((data) => {
          if (data && data.token === token) {
            resolve({
              token,
              name: data.name,
              permissions: data.permissions || [],
            });
          } else {
            resolve(null);
          }
        });
    });
  }

  static async post(token: string, content: string): Promise<boolean> {
    const bot = await this.authenticate(token);
    if (!bot || !bot.permissions.includes('post:create')) {
      loggingService.warn('BotService: unauthorized post attempt');
      return false;
    }
    await PostsService.createPost({
      userId: `bot-${bot.name}`,
      username: bot.name,
      fullName: bot.name,
      content,
      role: 'admin' as any,
    });
    return true;
  }
}
