import { useState, useEffect, useRef } from 'react';
import { messageService } from '@/services/messageService';
import { ChannelService } from '@/services/channels/ChannelService';
import { GroupChatService } from '@/services/groupChats/GroupChatService';
import { seaService } from '@/services/sea';
import { MessageService } from '@/services/messages/MessageService';
import { useGlobalState } from './useGlobalState';
import { getChatId } from '@/utils/messageUtils';
import { generateId } from '@/utils/helpers';
import type { Message } from '@/types';

export function useChatMessages(
  selectedChat: string | null,
  selectedChatType: 'direct' | 'group' | 'channel',
) {
  const { currentUser, updateChat } = useGlobalState();
  const [messages, setMessages] = useState<Message[]>([]);
  const listenerRef = useRef<any>(null);

  useEffect(() => {
    if (!selectedChat || !currentUser) {
      setMessages([]);
      return;
    }
    if (listenerRef.current) {
      listenerRef.current.off?.();
      listenerRef.current = null;
    }

    if (selectedChatType === 'direct') {
      const chatId = getChatId(currentUser.username, selectedChat);
      listenerRef.current = messageService.listenForDirectMessages(
        chatId,
        (data: any, id: string) => {
          setMessages((prev) => {
            const filtered = prev.filter((m) => m.id !== id);
            return [...filtered, { id, ...data }].sort(
              (a, b) =>
                new Date(a.timestamp).getTime() -
                new Date(b.timestamp).getTime(),
            );
          });
        },
      );
    } else {
      listenerRef.current = messageService.listenForGroupMessages(
        selectedChat,
        (data: any, id: string) => {
          setMessages((prev) => {
            const filtered = prev.filter((m) => m.id !== id);
            return [...filtered, { id, ...data }].sort(
              (a, b) =>
                new Date(a.timestamp).getTime() -
                new Date(b.timestamp).getTime(),
            );
          });
        },
      );
    }

    return () => {
      listenerRef.current?.off?.();
    };
  }, [selectedChat, selectedChatType, currentUser]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || !selectedChat || !currentUser) return;
    const messageId = generateId();
    const timestamp = Date.now();

    if (selectedChatType === 'direct') {
      const chatId = getChatId(currentUser.username, selectedChat);
      let msgText = text;
      const recipientKey = await seaService.getPublicKey(selectedChat);
      if (recipientKey) {
        const encrypted = await seaService.encryptData(text, recipientKey);
        if (encrypted) msgText = encrypted as string;
      }
      const message = {
        text: msgText,
        sender: currentUser.username,
        senderName: currentUser.fullName,
        timestamp,
        chatId,
        type: 'text',
      };
      messageService.sendDirectMessage(chatId, messageId, message);
      updateChat(chatId, {
        lastMessage: {
          text: message.text,
          sender: message.sender,
          timestamp: message.timestamp,
        },
        updatedAt: new Date(timestamp).toISOString(),
      });
    } else if (selectedChatType === 'group') {
      const message = {
        text,
        sender: currentUser.username,
        senderName: currentUser.fullName,
        timestamp,
        groupId: selectedChat,
        type: 'text',
      };
      messageService.sendGroupMessage(selectedChat, messageId, message);
    } else {
      await ChannelService.postMessage(selectedChat, {
        userId: currentUser.username,
        userName: currentUser.fullName,
        role: currentUser.role,
        text,
      });

      const channelMessage = {
        text,
        sender: currentUser.username,
        senderName: currentUser.fullName,
        timestamp,
        groupId: selectedChat,
        type: 'text',
      };
      GroupChatService.sendMessage(selectedChat, messageId, channelMessage);
      messageService.sendGroupMessage(selectedChat, messageId, channelMessage);
    }
  };

  const addReaction = async (msgId: string, emoji: string) => {
    if (!currentUser) return;
    await MessageService.addReaction(msgId, currentUser.username, emoji);
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id === msgId) {
          const map = { ...(m.reactions || {}) } as Record<string, string[]>;
          const arr = map[emoji] || [];
          if (!arr.includes(currentUser.username)) arr.push(currentUser.username);
          map[emoji] = arr;
          return { ...m, reactions: map } as Message;
        }
        return m;
      }),
    );
  };

  return {
    messages,
    sendMessage,
    addReaction,
  };
}
