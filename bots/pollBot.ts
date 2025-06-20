import { BotService } from '@/services/bots/BotService';

export async function createPoll(
  token: string,
  question: string,
  options: string[]
) {
  const content = `${question}\n${options
    .map((o, i) => `${i + 1}. ${o}`)
    .join('\n')}`;
  return BotService.post(token, content);
}
