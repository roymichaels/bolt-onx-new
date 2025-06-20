import { gun } from './gun';
import { GroupChatService } from './groupChats/GroupChatService';

export class messageService {
  static listenForDirectMessages(
    chatId: string,
    cb: (data: any, id: string) => void,
  ) {
    return gun.get('onx_chats').get(chatId).map().on(cb);
  }

  static listenForGroupMessages(
    groupId: string,
    cb: (data: any, id: string) => void,
  ) {
    return GroupChatService.listenForMessages(groupId, cb);
  }

  static sendDirectMessage(chatId: string, messageId: string, message: any) {
    gun.get('onx_chats').get(chatId).get(messageId).put(message);
  }

  static sendGroupMessage(groupId: string, messageId: string, message: any) {
    GroupChatService.sendMessage(groupId, messageId, message);
  }
}
