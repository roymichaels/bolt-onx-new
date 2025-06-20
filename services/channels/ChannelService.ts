import { gun } from '@/services/gun';
import { generateId, isAdminOrAbove } from '@/utils/helpers';
import { Channel, ChannelPost, UserRole } from '@/types';
import { eventEmitter } from '@/utils';

export class ChannelService {
  static async createChannel(data: {
    name: string;
    description?: string;
    avatar?: string;
    members: string[];
    admins: string[];
    createdBy: string;
    isBroadcast?: boolean;
  }): Promise<Channel> {
    const id = generateId();
    const channel: Channel = {
      id,
      name: data.name,
      description: data.description,
      avatar: data.avatar,
      members: data.members,
      admins: data.admins,
      createdBy: data.createdBy,
      createdAt: new Date().toISOString(),
      isBroadcast: data.isBroadcast ?? false,
      unreadCount: 0,
    };
    gun.get('onx_channels').get(id).put(channel);
    return channel;
  }

  static async getChannel(channelId: string): Promise<Channel | null> {
    return new Promise((resolve) => {
      gun
        .get('onx_channels')
        .get(channelId)
        .once((data) => {
          resolve(data ? { ...data, id: channelId } : null);
        });
    });
  }

  static async postMessage(
    channelId: string,
    data: { userId: string; userName: string; role?: UserRole; text: string },
  ): Promise<ChannelPost> {
    const channel = await this.getChannel(channelId);
    if (!channel) throw new Error('Channel not found');
    if (
      channel.isBroadcast &&
      !channel.admins.includes(data.userId) &&
      !isAdminOrAbove(data.role)
    ) {
      throw new Error('Unauthorized');
    }

    const id = generateId();
    const post: ChannelPost = {
      id,
      channelId,
      text: data.text,
      sender: data.userId,
      senderName: data.userName,
      timestamp: Date.now(),
    };
    gun.get('onx_channel_posts').get(channelId).get(id).put(post);
    gun
      .get('onx_channels')
      .get(channelId)
      .get('lastMessage')
      .put({ text: post.text, sender: post.sender, timestamp: post.timestamp });
    eventEmitter.emit('channelPostCreated', post);
    return post;
  }

  static async getChannelPosts(channelId: string): Promise<ChannelPost[]> {
    return new Promise((resolve) => {
      const posts: ChannelPost[] = [];
      gun
        .get('onx_channel_posts')
        .get(channelId)
        .map()
        .once((data, id) => {
          if (data) posts.push({ ...data, id, channelId });
        });
      setTimeout(
        () => resolve(posts.sort((a, b) => a.timestamp - b.timestamp)),
        50,
      );
    });
  }

  static onChannelPost(
    channelId: string,
    cb: (post: ChannelPost) => void,
  ): () => void {
    const listener = gun.get('onx_channel_posts').get(channelId).map();
    listener.on((data, id) => {
      if (data) cb({ ...data, id, channelId });
    });
    return () => listener.off();
  }
}
