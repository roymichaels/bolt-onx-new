import React from 'react';
import { render } from '@testing-library/react-native';
import MessageBubble from '../MessageBubble';

describe('MessageBubble sticker rendering', () => {
  it('renders image for sticker messages', () => {
    const msg = {
      id: '1',
      text: 'file:///sticker.png',
      sender: 'alice',
      senderName: 'Alice',
      timestamp: Date.now(),
      type: 'image' as const,
    };

    const { getByRole } = render(
      <MessageBubble message={msg} isOwnMessage={false} />,
    );

    expect(getByRole('image')).toBeTruthy();
  });
});
