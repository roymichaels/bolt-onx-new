import React, { useState, useMemo } from 'react';
import { StyleSheet, SafeAreaView } from 'react-native';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useChatMessages } from '@/hooks/useChatMessages';
import ChatList, { ChatListItem } from '@/components/messages/ChatList';
import ChatView from '@/components/messages/ChatView';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import i18n from '@/i18n';

export default function MessagesScreen() {
  const { currentUser, chats, allUsers } = useGlobalState();
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [chatType, setChatType] = useState<'direct' | 'group' | 'channel'>('direct');

  const chatItems = useMemo(() => {
    if (!currentUser) return [] as ChatListItem[];
    return chats.map((chat) => {
      const parts = typeof chat.chatId === 'string' ? chat.chatId.split('_') : [];
      const other = parts.find((u) => u !== currentUser.username) || '';
      const user = allUsers.find((u) => u.username === other);
      return {
        id: chat.chatId,
        type: 'direct' as const,
        name: user?.fullName || other,
        avatar: user?.avatar,
        isOnline: user?.isOnline,
        lastMessage: chat.lastMessage,
        unreadCount: chat.unreadCount,
        updatedAt: chat.updatedAt,
        archived: chat.archived,
      } as ChatListItem;
    });
  }, [chats, allUsers, currentUser]);

  const { messages, sendMessage, addReaction } = useChatMessages(selectedChat, chatType);

  const handleSelect = (id: string, type: 'direct' | 'group' | 'channel') => {
    setSelectedChat(id);
    setChatType(type);
  };

  const handleChatAction = (
    id: string,
    action: 'star' | 'pin' | 'unread' | 'archive' | 'delete',
  ) => {
    console.log('chat action', action, id);
  };

  const title = useMemo(() => {
    if (!selectedChat || !currentUser) return '';
    if (chatType === 'direct') {
      const parts = selectedChat.split('_');
      const other = parts.find((p) => p !== currentUser.username) || '';
      const user = allUsers.find((u) => u.username === other);
      return user?.fullName || other;
    }
    return selectedChat;
  }, [selectedChat, chatType, currentUser, allUsers]);

  return (
    <SafeAreaView style={styles.container}>
      {!selectedChat ? (
        <>
          <GlobalHeader
            title={i18n.t('messagesScreen.title')}
            subtitle={i18n.t('messagesScreen.subtitle')}
          />
          <ChatList
            chats={chatItems}
            onSelect={handleSelect}
            selectedId={selectedChat}
            currentUsername={currentUser?.username}
            onAction={handleChatAction}
          />
        </>
      ) : (
        <ChatView
          messages={messages}
          selectedChatType={chatType}
          currentUser={currentUser?.username}
          onSendMessage={sendMessage}
          onAddReaction={addReaction}
          onBack={() => setSelectedChat(null)}
          title={title}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
