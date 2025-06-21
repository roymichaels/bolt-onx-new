import React from 'react';
import { render } from '@testing-library/react-native';
import DashboardOverview from '@/components/organisms/Dashboard/DashboardOverview';
import i18n from '@/i18n';

jest.mock('@/hooks/usePosts', () => ({
  usePosts: () => ({
    posts: [
      {
        id: 'p1',
        content: 'Hello world',
        username: 'alice',
        fullName: 'Alice',
        createdAt: new Date().toISOString(),
      },
    ],
    loading: false,
    error: null,
    likedPostIds: [],
    bookmarkedPostIds: [],
    createPost: jest.fn(),
    updatePost: jest.fn(),
    likePost: jest.fn(),
    bookmarkPost: jest.fn(),
    deletePost: jest.fn(),
    refresh: jest.fn(),
  }),
}));

jest.mock('@/hooks/useNotifications', () => ({
  useNotifications: () => ({
    notifications: [
      {
        id: 'n1',
        title: 'Test notification',
        content: 'Body',
        createdAt: new Date().toISOString(),
        isRead: false,
      },
    ],
    unreadCount: 0,
    loading: false,
    markAsRead: jest.fn(),
    markAllAsRead: jest.fn(),
  }),
}));

jest.mock('@/hooks/useGlobalState', () => ({
  useGlobalState: () => ({
    currentUser: { username: 'alice', fullName: 'Alice', role: 'user' },
    chats: [
      {
        chatId: 'alice_bob',
        lastMessage: { text: 'Hi', sender: 'bob', timestamp: Date.now() },
        unreadCount: 0,
        updatedAt: new Date().toISOString(),
      },
    ],
    allUsers: [
      {
        username: 'bob',
        fullName: 'Bob',
        avatar: null,
        isOnline: true,
        lastSeen: '',
        interests: [],
        joinedAt: '',
      },
      {
        username: 'charlie',
        fullName: 'Charlie',
        avatar: null,
        isOnline: false,
        lastSeen: '',
        interests: [],
        joinedAt: '',
      },
    ],
    searchUsers: () => [
      {
        username: 'charlie',
        fullName: 'Charlie',
        avatar: null,
        isOnline: false,
        lastSeen: '',
        interests: [],
        joinedAt: '',
      },
    ],
  }),
}));

i18n.locale = 'en';

describe('DashboardOverview', () => {
  it('renders previews when data exists', () => {
    const { getByText } = render(<DashboardOverview onNavigate={() => {}} />);

    expect(getByText('Recent Posts')).toBeTruthy();
    expect(getByText('Hello world')).toBeTruthy();
    expect(getByText('Recent Notifications')).toBeTruthy();
    expect(getByText('Test notification')).toBeTruthy();
    expect(getByText('Recent Messages')).toBeTruthy();
    expect(getByText('Bob')).toBeTruthy();
    expect(getByText('Suggested Users')).toBeTruthy();
    expect(getByText('Charlie')).toBeTruthy();
  });
});

export default function DashboardOverviewTest() {
  return null;
}
