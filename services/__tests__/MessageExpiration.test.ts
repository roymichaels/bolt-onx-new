import { databaseService } from '../database/DatabaseService';
import { __resetStore } from '../test-utils/mockGun';

jest.mock('../logging/LoggingService', () => ({ loggingService: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() } }));
jest.mock('../gun', () => require('../test-utils/mockGun'));

beforeEach(() => {
  __resetStore();
});

describe('message expiration', () => {
  it('excludes expired messages', async () => {
    const chatId = 'a_b';
    await databaseService.sendMessage({
      text: 'hi',
      sender: 'a',
      senderName: 'A',
      chatId,
      selfDestructAt: Date.now() + 10,
    });
    let msgs = await databaseService.getChatMessages(chatId);
    expect(msgs.length).toBe(1);
    await new Promise(res => setTimeout(res, 20));
    msgs = await databaseService.getChatMessages(chatId);
    expect(msgs.length).toBe(0);
  });
});
