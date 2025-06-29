import { gun } from './gun';
import { GroupChatService } from './groupChats/GroupChatService';
import { MatrixMessageService } from './messages/MatrixMessageService';

export class messageService {
  static listenForDirectMessages(
    chatId: string,
    cb: (data: any, id: string) => void,
  ) {
    MatrixMessageService.joinRoom(chatId);
    return MatrixMessageService.listenForMessages(chatId, msg => {
      gun.get('onx_chats').get(chatId).get(msg.id).put({
        text: msg.text,
        sender: msg.sender,
        timestamp: msg.timestamp,
        chatId,
        type: 'text',
      });
      cb({
        text: msg.text,
        sender: msg.sender,
        timestamp: msg.timestamp,
        chatId,
        type: 'text',
      }, msg.id);
    });
  }

  static listenForGroupMessages(
    groupId: string,
    cb: (data: any, id: string) => void,
  ) {
    MatrixMessageService.joinRoom(groupId);
    return MatrixMessageService.listenForMessages(groupId, msg => {
      gun.get('onx_group_messages').get(groupId).get(msg.id).put({
        text: msg.text,
        sender: msg.sender,
        timestamp: msg.timestamp,
        groupId,
        type: 'text',
      });
      cb({
        text: msg.text,
        sender: msg.sender,
        timestamp: msg.timestamp,
        groupId,
        type: 'text',
      }, msg.id);
    });
  }

  static sendDirectMessage(chatId: string, messageId: string, message: any) {
    gun.get('onx_chats').get(chatId).get(messageId).put(message);
    MatrixMessageService.sendMessage(chatId, message.text);
  }

  static sendGroupMessage(groupId: string, messageId: string, message: any) {
    GroupChatService.sendMessage(groupId, messageId, message);
    MatrixMessageService.sendMessage(groupId, message.text);
  }
}
