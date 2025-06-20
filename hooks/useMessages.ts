import { useState, useEffect, useCallback } from 'react';
import {
  databaseService,
  DatabaseMessage,
} from '@/services/database/DatabaseService';
import { MessageService } from '@/services/messages/MessageService';
import { useAuth } from './useAuth';

export function useMessages(chatUsername?: string) {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState<DatabaseMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser && chatUsername) {
      const newChatId = databaseService.getChatId(
        currentUser.username,
        chatUsername,
      );
      setChatId(newChatId);
      loadMessages(newChatId);
    }
  }, [currentUser, chatUsername]);

  const loadMessages = async (chatId: string) => {
    setLoading(true);
    try {
      const chatMessages = await databaseService.getChatMessages(chatId);
      setMessages(chatMessages);
      await MessageService.cacheMessages(chatId, chatMessages);

      // Set up real-time listener
      const unsubscribe = databaseService.onChatMessages(chatId, (message) => {
        setMessages((prev) => {
          const filtered = prev.filter((m) => m.id !== message.id);
          const updated = [...filtered, message].sort(
            (a, b) => a.timestamp - b.timestamp,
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
      type: 'text' | 'image' | 'file' | 'voice' | 'location' | 'contact' = 'text',
    ): Promise<boolean> => {
      if (!currentUser || !chatId || !text.trim()) return false;

      try {
        await databaseService.sendMessage({
          text: text.trim(),
          sender: currentUser.username,
          senderName: currentUser.fullName,
          chatId,
          type,
        });

        return true;
      } catch (error) {
        console.error('useMessages: Error sending message:', error);
        return false;
      }
    },
    [currentUser, chatId],
  );

  const updateMessage = useCallback(
    async (messageId: string, text: string) => {
      if (!currentUser || !chatId || !text.trim()) return false;
      try {
        await databaseService.updateMessage(chatId, messageId, { text });
        return true;
      } catch (error) {
        console.error('useMessages: Error updating message:', error);
        return false;
      }
    },
    [currentUser, chatId],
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
    [currentUser, chatId],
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
