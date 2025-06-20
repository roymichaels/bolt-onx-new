import React from 'react';
import { render } from '@testing-library/react-native';
import MessageBubble from '../MessageBubble';
import type { Message } from '@/types';

describe('MessageBubble sticker rendering', () => {
  it('renders image for sticker messages', () => {
    const msg = {
      id: '1',
      content: 'file:///sticker.png',
      senderId: 'alice',
      receiverId: 'bob',
      senderName: 'Alice',
      timestamp: new Date().toISOString(),
      isDelivered: true,
      isRead: true,
      type: 'image' as const,
    } as Message;

    const { getByRole } = render(
      <MessageBubble message={msg} isOwnMessage={false} />,
    );

    expect(getByRole('image')).toBeTruthy();
  });
});
