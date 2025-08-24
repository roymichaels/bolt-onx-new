import { MatrixAuthService } from '../matrixAuth';
import { MatrixMessageService } from '../messages/MatrixMessageService';
import { messageService } from '../messageService';
import { __resetStore } from '../test-utils/mockGun';
import { __resetMatrix } from '../test-utils/mockMatrixSdk';

jest.mock('matrix-js-sdk', () => require('../test-utils/mockMatrixSdk'));
jest.mock('../gun', () => require('../test-utils/mockGun'));
jest.mock('../logging/LoggingService', () => ({
  loggingService: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

beforeEach(() => {
  __resetMatrix();
  __resetStore();
  jest.clearAllMocks();
});

describe('Matrix chat integration', () => {
  it('delivers direct messages via matrix room', async () => {
    const auth = await MatrixAuthService.login('alice', 'pw');
    MatrixMessageService.init(auth.access_token, auth.user_id);

    const received: any[] = [];
    const off = messageService.listenForDirectMessages('room1', (data, id) => {
      received.push({ id, ...data });
    });

    messageService.sendDirectMessage('room1', 'm1', {
      text: 'hello',
      sender: 'alice',
      senderName: 'Alice',
      timestamp: '1',
      chatId: 'room1',
      type: 'text',
    });

    await new Promise((r) => setTimeout(r, 0));

    expect(received.length).toBe(1);
    expect(received[0].text).toBe('hello');
    off();
  });

  it('delivers group messages via matrix room', async () => {
    const auth = await MatrixAuthService.login('bob', 'pw');
    MatrixMessageService.init(auth.access_token, auth.user_id);

    const received: any[] = [];
    const off = messageService.listenForGroupMessages('group1', (data, id) => {
      received.push({ id, ...data });
    });

    messageService.sendGroupMessage('group1', 'g1', {
      text: 'hi group',
      sender: 'bob',
      senderName: 'Bob',
      timestamp: '1',
      groupId: 'group1',
      type: 'text',
    });

    await new Promise((r) => setTimeout(r, 0));

    expect(received.length).toBe(1);
    expect(received[0].text).toBe('hi group');
    off();
  });
});
