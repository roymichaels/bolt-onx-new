import { GroupChatService } from '../groupChats/GroupChatService';
import { __resetStore, __getStore } from '../test-utils/mockGun';

jest.mock('../gun', () => require('../test-utils/mockGun'));

beforeEach(() => {
  __resetStore();
});

describe('GroupChatService', () => {
  it('accepts invite and adds member', async () => {
    const group = await GroupChatService.createGroupChat({
      name: 'Test',
      members: ['bob'],
      createdBy: 'alice',
      isBroadcast: true,
    });

    const store = __getStore();
    expect(store['onx_group_invites'][group.id]['bob'].status).toBe('pending');

    await GroupChatService.acceptInvite(group.id, 'bob');

    expect(store['onx_group_chats'][group.id].members).toContain('bob');
    expect(store['onx_group_invites'][group.id]['bob'].status).toBe('accepted');
  });

  it('persists broadcast flag when creating group', async () => {
    const group = await GroupChatService.createGroupChat({
      name: 'Broadcast',
      members: [],
      createdBy: 'alice',
      isBroadcast: true,
    });

    const store = __getStore();
    expect(store['onx_group_chats'][group.id].isBroadcast).toBe(true);
  });

  it('prevents non-admin from removing member', async () => {
    const group = await GroupChatService.createGroupChat({
      name: 'Test',
      members: ['bob'],
      createdBy: 'alice',
    });
    await GroupChatService.acceptInvite(group.id, 'bob');

    await expect(
      GroupChatService.removeMember(group.id, 'bob', { username: 'charlie', role: 'user' })
    ).rejects.toThrow('Unauthorized');
  });
});
