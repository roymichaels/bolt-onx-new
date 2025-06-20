import { gun } from './gun';
import { GroupChatService } from './groupChats/GroupChatService';

export class messageService {
  static listenForDirectMessages(chatId: string, cb: (data: any, id: string) => void) {
    const listener = gun.get('onx_chats').get(chatId).map();
    listener.on(cb);
    return () => listener.off();
  }

  static listenForGroupMessages(groupId: string, cb: (data: any, id: string) => void) {
    return GroupChatService.listenForMessages(groupId, cb);
  }

  static sendDirectMessage(chatId: string, messageId: string, message: any) {
    gun.get('onx_chats').get(chatId).get(messageId).put(message);
  }

  static sendGroupMessage(groupId: string, messageId: string, message: any) {
    GroupChatService.sendMessage(groupId, messageId, message);
  }
}

