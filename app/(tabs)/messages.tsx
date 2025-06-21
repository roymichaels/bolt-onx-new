import React, { useState, useMemo, useEffect } from 'react';
import { StyleSheet, SafeAreaView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useGlobalState } from '@/hooks/useGlobalState';
import { useChatMessages } from '@/hooks/useChatMessages';
import ChatList, { ChatListItem } from '@/components/messages/ChatList';
import ChatView from '@/components/messages/ChatView';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import { getChatId } from '@/utils/messageUtils';
import { COLORS } from '@/utils/constants';
import i18n from '@/i18n';

export default function MessagesScreen() {
  const { currentUser, chats, allUsers } = useGlobalState();
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [chatType, setChatType] = useState<'direct' | 'group' | 'channel'>(
    'direct',
  );
  const [searchQuery, setSearchQuery] = useState('');

  const { chatWith, openChat } = useLocalSearchParams<{
    chatWith?: string;
    openChat?: string;
  }>();

  useEffect(() => {
    if (openChat === 'true' && chatWith && currentUser && !selectedChat) {
      setSelectedChat(getChatId(currentUser.username, chatWith));
    }
  }, [openChat, chatWith, currentUser, selectedChat]);

  const chatItems = useMemo(() => {
    if (!currentUser) return [] as ChatListItem[];
    return chats.map((chat) => {
      const parts =
        typeof chat.chatId === 'string' ? chat.chatId.split('_') : [];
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

  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chatItems;
    const q = searchQuery.toLowerCase();
    return chatItems.filter((c) => c.name.toLowerCase().includes(q));
  }, [chatItems, searchQuery]);

  const { messages, sendMessage, addReaction } = useChatMessages(
    selectedChat,
    chatType,
  );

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
            onSearch={setSearchQuery}
            searchPlaceholder={i18n.t('messagesScreen.searchPlaceholder')}
          />
          <ChatList
            chats={filteredChats}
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
    backgroundColor: COLORS.neutral[50],
  },
});
