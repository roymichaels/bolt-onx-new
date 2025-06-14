import { useState, useEffect, useCallback, useRef } from 'react';
import { MessagesService, Message } from '@/services/messages/MessagesService';
import { useGlobalState } from './useGlobalState';

export function useMessages(chatUsername?: string) {
  const { currentUser } = useGlobalState();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [chatId, setChatId] = useState<string | null>(null);
  const messageListenerRef = useRef<() => void | null>(null);
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    
    return () => {
      isMounted.current = false;
      if (messageListenerRef.current) {
        messageListenerRef.current();
      }
    };
  }, []);

  useEffect(() => {
    if (currentUser && chatUsername) {
      const newChatId = MessagesService.getChatId(currentUser.username, chatUsername);
      setChatId(newChatId);
      loadMessages(newChatId);
    }
  }, [currentUser, chatUsername]);

  const loadMessages = async (chatId: string) => {
    if (!currentUser) return;
    
    setLoading(true);
    try {
      // Clean up previous listener
      if (messageListenerRef.current) {
        messageListenerRef.current();
      }
      
      // Get initial messages
      const chatMessages = await MessagesService.getMessages(chatId, currentUser.username);
      
      if (isMounted.current) {
        setMessages(chatMessages);
      }
      
      // Set up real-time listener
      messageListenerRef.current = MessagesService.onChatMessages(
        chatId,
        currentUser.username,
        (message) => {
          if (isMounted.current) {
            setMessages(prev => {
              const filtered = prev.filter(m => m.id !== message.id);
              return [...filtered, message].sort((a, b) => a.timestamp - b.timestamp);
            });
          }
        }
      );
      
      // Mark messages as read
      MessagesService.markAllAsRead(chatId, currentUser.username);
    } catch (error) {
      console.error('useMessages: Error loading messages:', error);
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const sendMessage = useCallback(async (text: string): Promise<boolean> => {
    if (!currentUser || !chatId || !text.trim()) return false;

    try {
      await MessagesService.sendMessage({
        text: text.trim(),
        sender: currentUser.username,
        senderName: currentUser.fullName,
        chatId,
        type: 'text',
      });
      
      return true;
    } catch (error) {
      console.error('useMessages: Error sending message:', error);
      return false;
    }
  }, [currentUser, chatId]);

  const markAsRead = useCallback(async (messageId: string): Promise<void> => {
    if (!chatId) return;
    
    try {
      await MessagesService.markAsRead(chatId, messageId);
    } catch (error) {
      console.error('useMessages: Error marking message as read:', error);
    }
  }, [chatId]);

  return {
    messages,
    loading,
    sendMessage,
    markAsRead,
    chatId,
    refresh: chatId ? () => loadMessages(chatId) : () => {},
  };
}