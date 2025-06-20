import { databaseService } from '@/services/database/DatabaseService';
import { LocationCoordinates } from '@/types/delivery';
import { ContactCard } from '@/types/message';

export class MessageService {
  static async sendLocationMessage(
    chatId: string,
    sender: string,
    senderName: string,
    location: LocationCoordinates,
  ) {
    const text = JSON.stringify(location);
    return databaseService.sendMessage({
      text,
      sender,
      senderName,
      chatId,
      type: 'location',
    });
  }

  static async sendContactMessage(
    chatId: string,
    sender: string,
    senderName: string,
    contact: ContactCard,
  ) {
    const text = JSON.stringify(contact);
    return databaseService.sendMessage({
      text,
      sender,
      senderName,
      chatId,
      type: 'contact',
    });
  }
}
