import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Send, ArrowLeft, Search, X, MessageCircle as MessageIcon, Phone, Video, MoveVertical as MoreVertical, Users, Plus } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { formatTimeAgo, generateId } from '@/utils/helpers';
import TopBar from '@/components/ui/TopBar';

export default function MessagesScreen() {
  const isMounted = useRef(true);
  const { chatWith, openChat } = useLocalSearchParams<{ chatWith?: string; openChat?: string }>();
  const { currentUser, searchUsers, updateChat, getChat, chats, markChatAsRead, incrementUnreadCount, allUsers } = useGlobalState();
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [selectedChatType, setSelectedChatType] = useState<'direct' | 'group'>('direct');
  const [chatUser, setChatUser] = useState<any | null>(null);
  const [groupChat, setGroupChat] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [messageText, setMessageText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [chatList, setChatList] = useState<any[]>([]);
  const [groupChats, setGroupChats] = useState<any[]>([]);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const messageListenerRef = useRef<any>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const chatListenerRef = useRef<any>(null);

  useEffect(() => {
    checkAuthAndLoadData();

    return () => {
      isMounted.current = false;
      if (messageListenerRef.current) {
        messageListenerRef.current.off();
        messageListenerRef.current = null;
      }
      if (chatListenerRef.current) {
        chatListenerRef.current.off();
        chatListenerRef.current = null;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (currentUser && isMounted.current) {
      loadAllChats();
      loadGroupChats();
    }
  }, [currentUser]);

  useEffect(() => {
    if (chatWith && openChat === 'true' && isMounted.current) {
      selectDirectChat(chatWith);
    }
  }, [chatWith, openChat]);

  useEffect(() => {
    if (selectedChat && currentUser && isMounted.current) {
      if (selectedChatType === 'direct') {
        loadDirectChatData();
        loadDirectMessages();
      } else {
        loadGroupChatData();
        loadGroupMessages();
      }
      
      const chatId = selectedChatType === 'direct' 
        ? getChatId(currentUser.username, selectedChat)
        : selectedChat;
      markChatAsRead(chatId);
    } else if (isMounted.current) {
      setMessages([]);
      setChatUser(null);
      setGroupChat(null);
      if (messageListenerRef.current) {
        messageListenerRef.current.off();
        messageListenerRef.current = null;
      }
    }

    return () => {
      if (messageListenerRef.current) {
        messageListenerRef.current.off();
        messageListenerRef.current = null;
      }
    };
  }, [selectedChat, selectedChatType, currentUser]);

  const handleSearchChange = (text: string) => {
    setSearchQuery(text);
  };

  const handleSearchClear = () => {
    setSearchQuery('');
  };

  const checkAuthAndLoadData = async () => {
    const isAuthenticated = await AuthService.isAuthenticated();
    if (!isAuthenticated) {
      router.replace('/(auth)/login');
      return;
    }
  };

  const loadAllChats = () => {
    if (!currentUser) return;

    console.log('Loading all chats for user:', currentUser.username);

    if (chatListenerRef.current) {
      chatListenerRef.current.off();
      chatListenerRef.current = null;
    }

    chatListenerRef.current = gun.get('onx_chats').map();
    
    chatListenerRef.current.on((chatData: any, chatId: string) => {
      if (chatData && chatId && chatId.includes(currentUser.username) && isMounted.current) {
        console.log('Found direct chat:', chatId);
        
        gun.get('onx_chats').get(chatId).map().once((messageData: any, messageId: string) => {
          if (messageData && messageData.text && isMounted.current) {
            const existingChat = getChat(chatId);
            const isNewerMessage = !existingChat?.lastMessage || 
              messageData.timestamp > existingChat.lastMessage.timestamp;

            if (isNewerMessage) {
              updateChat(chatId, {
                lastMessage: {
                  text: messageData.text,
                  sender: messageData.sender,
                  timestamp: messageData.timestamp,
                },
                updatedAt: new Date(messageData.timestamp).toISOString(),
              });
            }
          }
        });
      }
    });
  };

  const loadGroupChats = () => {
    if (!currentUser) return;

    console.log('Loading group chats for user:', currentUser.username);

    gun.get('onx_group_chats').map().on((groupData: any, groupId: string) => {
      if (groupData && groupData.members && groupData.members.includes(currentUser.username) && isMounted.current) {
        console.log('Found group chat:', groupData.name);
        
        setGroupChats(prev => {
          const filtered = prev.filter(g => g.id !== groupId);
          return [...filtered, { ...groupData, id: groupId }];
        });
      }
    });
  };

  const loadDirectChatData = () => {
    if (!selectedChat) return;
    
    gun.get('onx_users').get(selectedChat).once((userData) => {
      if (userData && isMounted.current) {
        setChatUser({
          username: selectedChat,
          fullName: userData.fullName || selectedChat,
          avatar: userData.avatar,
          isOnline: userData.isOnline || false,
        });
      }
    });
  };

  const loadGroupChatData = () => {
    if (!selectedChat) return;
    
    gun.get('onx_group_chats').get(selectedChat).once((groupData) => {
      if (groupData && isMounted.current) {
        setGroupChat(groupData);
      }
    });
  };

  const loadDirectMessages = () => {
    if (!selectedChat || !currentUser) return;

    if (messageListenerRef.current) {
      messageListenerRef.current.off();
      messageListenerRef.current = null;
    }

    const chatId = getChatId(currentUser.username, selectedChat);
    console.log('Loading direct messages for chat:', chatId);
    
    if (isMounted.current) {
      setMessages([]);
    }
    
    messageListenerRef.current = gun.get('onx_chats').get(chatId).map();
    
    messageListenerRef.current.on((messageData: any, messageId: string) => {
      if (messageData && messageData.text && messageData.chatId === chatId && isMounted.current) {
        console.log('Received direct message for chat:', chatId, 'messageId:', messageId);
        
        setMessages(prev => {
          const filtered = prev.filter(m => m.id !== messageId);
          const newMessage = {
            id: messageId,
            text: messageData.text,
            sender: messageData.sender,
            senderName: messageData.senderName,
            timestamp: messageData.timestamp,
            chatId: messageData.chatId,
            isDelivered: true,
            isRead: messageData.sender === currentUser.username,
            type: messageData.type || 'text',
          };
          
          return [...filtered, newMessage].sort((a, b) => a.timestamp - b.timestamp);
        });
      }
    });
  };

  const loadGroupMessages = () => {
    if (!selectedChat || !currentUser) return;

    if (messageListenerRef.current) {
      messageListenerRef.current.off();
      messageListenerRef.current = null;
    }

    console.log('Loading group messages for chat:', selectedChat);
    
    if (isMounted.current) {
      setMessages([]);
    }
    
    messageListenerRef.current = gun.get('onx_group_messages').get(selectedChat).map();
    
    messageListenerRef.current.on((messageData: any, messageId: string) => {
      if (messageData && messageData.text && messageData.groupId === selectedChat && isMounted.current) {
        console.log('Received group message for chat:', selectedChat, 'messageId:', messageId);
        
        setMessages(prev => {
          const filtered = prev.filter(m => m.id !== messageId);
          const newMessage = {
            id: messageId,
            text: messageData.text,
            sender: messageData.sender,
            senderName: messageData.senderName,
            timestamp: messageData.timestamp,
            chatId: messageData.groupId,
            isDelivered: true,
            isRead: messageData.sender === currentUser.username,
            type: messageData.type || 'text',
          };
          
          return [...filtered, newMessage].sort((a, b) => a.timestamp - b.timestamp);
        });
      }
    });
  };

  const getChatId = (user1: string, user2: string) => {
    return [user1, user2].sort().join('_');
  };

  const selectDirectChat = (username: string) => {
    if (!isMounted.current) return;
    
    console.log('Selecting direct chat with:', username);
    setSelectedChat(username);
    setSelectedChatType('direct');
    if (currentUser) {
      const chatId = getChatId(currentUser.username, username);
      markChatAsRead(chatId);
    }
  };

  const selectGroupChat = (groupId: string) => {
    if (!isMounted.current) return;
    
    console.log('Selecting group chat:', groupId);
    setSelectedChat(groupId);
    setSelectedChatType('group');
    markChatAsRead(groupId);
  };

  return (
    <SafeAreaView style={styles.container}>
      <TopBar 
        title="Messages"
        showSearch={!selectedChat}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearchClear={handleSearchClear}
      />
      
      <View style={styles.content}>
        {/* Chat list and messages will be implemented here */}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  content: {
    flex: 1,
    paddingTop: SPACING.md,
  },
});