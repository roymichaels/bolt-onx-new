import { useState, useEffect, useCallback, useRef } from 'react';
import { databaseService } from '@/services/database/DatabaseService';
import { MessageService } from '@/services/messages/MessageService';
import { useAuth } from './useAuth';
import { NotificationService } from '@/services/notifications/NotificationService';
import { isFeatureEnabled } from '@/config/features';
import { filterExpired } from '@/utils/messageUtils';
import type { Message } from '@/types';

export function useMessages(chatUsername?: string) {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser && chatUsername) {
      const newChatId = databaseService.getChatId(
        currentUser.username,
        chatUsername
      );
      setChatId(newChatId);
      loadMessages(newChatId);
    }
  }, [currentUser, chatUsername]);

  useEffect(() => {
    if (!chatId) return;
    const interval = setInterval(() => {
      setMessages(prev => {
        const filtered = prev.filter(filterExpired);
        if (filtered.length !== prev.length) {
          MessageService.cacheMessages(chatId, filtered);
        }
        return filtered;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [chatId]);

  const loadMessages = async (chatId: string) => {
    setLoading(true);
    try {
      const chatMessages = await databaseService.getChatMessages(chatId);
      const formatted = chatMessages.map((m) => ({
        id: m.id,
        content: m.text,
        senderId: m.sender,
        receiverId:
          m.sender === currentUser?.username
            ? chatUsername!
            : currentUser!.username,
        senderName: m.senderName,
        timestamp: new Date(m.timestamp).toISOString(),
        isEdited: !!m.isEdited,
        editedAt: m.editedAt ? new Date(m.editedAt).toISOString() : null,
        chatId: m.chatId,
        type: m.type,
        isRead: !!m.isRead,
        isDelivered: !!m.isDelivered,
        selfDestructAt: m.selfDestructAt,
        pinned: m.pinned,
        starred: m.starred,
        replyTo: m.replyTo,
        reactions: m.reactions,
        threadId: m.threadId,
      })) as Message[];
      setMessages(formatted);
      await MessageService.cacheMessages(chatId, formatted);

      // Set up real-time listener
      const unsubscribe = databaseService.onChatMessages(chatId, (message) => {
        if (message.selfDestructAt && message.selfDestructAt <= Date.now()) {
          return;
        }
        const formatted: Message = {
          id: message.id,
          content: message.text,
          senderId: message.sender,
          receiverId:
            message.sender === currentUser?.username
              ? chatUsername!
              : currentUser!.username,
          senderName: message.senderName,
          timestamp: new Date(message.timestamp).toISOString(),
          isEdited: !!message.isEdited,
          editedAt: message.editedAt
            ? new Date(message.editedAt).toISOString(),
            : null,
          chatId: message.chatId,
          type: message.type,
          isRead: !!message.isRead,
          isDelivered: !!message.isDelivered,
          selfDestructAt: message.selfDestructAt,
          pinned: message.pinned,
          starred: message.starred,
          replyTo: message.replyTo,
          reactions: message.reactions,
          threadId: message.threadId,
        };
        setMessages((prev) => {
          const filtered = prev.filter((m) => m.id !== formatted.id && filterExpired(m));
          const updated = [...filtered, formatted].filter(filterExpired).sort(
            (a, b) =>
              new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
          );
          MessageService.cacheMessages(chatId, updated);
          return updated;
        });
      });

      return unsubscribe;
    } catch (error) {
      console.error('useMessages: Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = useCallback(
    async (
      text: string,
      options?: { selfDestructAt?: number },
      type:
        | 'text'
        | 'image'
        | 'file'
        | 'voice'
        | 'location'
        | 'contact' = 'text',
      replyTo?: string,
    ): Promise<boolean> => {
      if (!currentUser || !chatId || !text.trim()) return false;

      try {
        const sent = await databaseService.sendMessage({
          text: text.trim(),
          sender: currentUser.username,
          senderName: currentUser.fullName,
          chatId,
          type,
          selfDestructAt: options?.selfDestructAt,
          replyTo,
        });

        if (
          options?.selfDestructAt &&
          isFeatureEnabled('NOTIFICATIONS.PUSH_NOTIFICATIONS')
        ) {
          NotificationService.create(currentUser.username, {
            type: 'selfDestruct',
            title: 'Self-destruct timer set',
            content: text.trim(),
            relatedId: sent.id,
            fromUser: {
              username: currentUser.username,
              fullName: currentUser.fullName,
              avatar: currentUser.avatar || null,
            },
          });
        }

        return true;
      } catch (error) {
        console.error('useMessages: Error sending message:', error);
        return false;
      }
    },
    [currentUser, chatId]
  );

  const updateMessage = useCallback(
    async (messageId: string, text: string) => {
      if (!currentUser || !chatId || !text.trim()) return false;
      try {
        await databaseService.updateMessage(chatId, messageId, { text });
        const editedAt = new Date().toISOString();
        setMessages((prev) => {
          const updated = prev.map((m) =>
            m.id === messageId
              ? { ...m, content: text, isEdited: true, editedAt }
              : m
          );
          MessageService.cacheMessages(chatId, updated);
          return updated;
        });
        return true;
      } catch (error) {
        console.error('useMessages: Error updating message:', error);
        return false;
      }
    },
    [currentUser, chatId]
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      if (!currentUser || !chatId) return false;
      try {
        await databaseService.deleteMessage(chatId, messageId);
        setMessages((prev) => {
          const updated = prev.filter((m) => m.id !== messageId);
          MessageService.cacheMessages(chatId, updated);
          return updated;
        });
        return true;
      } catch (error) {
        console.error('useMessages: Error deleting message:', error);
        return false;
      }
    },
    [currentUser, chatId]
  );

  return {
    messages,
    loading,
    sendMessage,
    updateMessage,
    deleteMessage,
    chatId,
  };
}
