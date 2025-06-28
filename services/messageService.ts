import { GroupChatService } from './groupChats/GroupChatService';

export class messageService {
  static listenForDirectMessages(
    chatId: string,
    cb: (data: any, id: string) => void,
  ) {
  }

  static listenForGroupMessages(
    groupId: string,
    cb: (data: any, id: string) => void,
  ) {
    return GroupChatService.listenForMessages(groupId, cb);
  }

  static sendDirectMessage(chatId: string, messageId: string, message: any) {
  }

  static sendGroupMessage(groupId: string, messageId: string, message: any) {
    GroupChatService.sendMessage(groupId, messageId, message);
  }
}
