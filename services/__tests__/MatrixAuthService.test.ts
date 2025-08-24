import { MatrixAuthService } from '../matrixAuth';
import { __getLastClient, __resetMatrix } from '../test-utils/mockMatrixSdk';

jest.mock('matrix-js-sdk', () => require('../test-utils/mockMatrixSdk'));

beforeEach(() => {
  __resetMatrix();
  jest.clearAllMocks();
});

describe('MatrixAuthService', () => {
  it('logs in and starts client', async () => {
    const res = await MatrixAuthService.login('alice', 'pw');
    const client = __getLastClient();
    expect(res).toEqual({ user_id: 'alice', access_token: 'tok_pw' });
    expect(client.startClient).toHaveBeenCalled();
  });

  it('registers a user', async () => {
    const res = await MatrixAuthService.register('bob', 'secret');
    const client = __getLastClient();
    expect(res).toEqual({ user_id: 'bob', access_token: 'tok_secret' });
    expect(client.startClient).toHaveBeenCalled();
  });

  it('logs out and creates new client on next login', async () => {
    await MatrixAuthService.login('carol', 'pass');
    const first = __getLastClient();
    await MatrixAuthService.logout();
    expect(first.logout).toHaveBeenCalledWith(true);
    await MatrixAuthService.login('carol', 'pass');
    const second = __getLastClient();
    expect(second).not.toBe(first);
  });
});
