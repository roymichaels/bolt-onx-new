import { globalState } from '../globalState';

const user = {
  username: 'test',
  fullName: 'Test User',
  lastSeen: '',
  isOnline: true,
  interests: [],
  joinedAt: ''
};

describe('globalState', () => {
  afterEach(() => {
    globalState.clear();
  });

  it('sets and retrieves current user', () => {
    globalState.setCurrentUser(user as any);
    expect(globalState.getCurrentUser()).toEqual(user);
  });
});
