import { createClient, MatrixClient, MatrixEvent } from 'matrix-js-sdk';
import { ENV } from '@/config/environment';

export class MatrixMessageService {
  private static client: MatrixClient | null = null;

  static init(accessToken: string, userId: string) {
    if (!this.client) {
      this.client = createClient({
        baseUrl: ENV.MATRIX_HOMESERVER,
        accessToken,
        userId,
      });
      this.client.startClient();
    }
  }

  static getClient(): MatrixClient {
    if (!this.client) {
      throw new Error('Matrix client not initialized');
    }
    return this.client;
  }

  static async joinRoom(roomId: string): Promise<void> {
    const client = this.getClient();
    if (!client.getRoom(roomId)) {
      await client.joinRoom(roomId);
    }
  }

  static async sendMessage(roomId: string, message: string) {
    const client = this.getClient();
    await client.sendEvent(roomId, 'm.room.message', {
      msgtype: 'm.text',
      body: message,
    });
  }

  static listenForMessages(
    roomId: string,
    cb: (msg: { id: string; sender: string; text: string; timestamp: number }) => void,
  ) {
    const client = this.getClient();
    const handler = (event: MatrixEvent, room: any) => {
      if (room.roomId !== roomId) return;
      if (event.getType() !== 'm.room.message') return;
      const content = event.getContent();
      cb({
        id: event.getId()!,
        sender: event.getSender()!,
        text: content.body,
        timestamp: event.getTs(),
      });
    };
    client.on('Room.timeline', handler);
    return () => {
      client.removeListener('Room.timeline', handler);
    };
  }
}
