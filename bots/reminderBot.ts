import { BotService } from '@/services/bots/BotService';

export async function sendReminder(token: string, text: string) {
  return BotService.post(token, `Reminder: ${text}`);
}
