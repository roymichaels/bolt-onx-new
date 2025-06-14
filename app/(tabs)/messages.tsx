import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Send, ArrowLeft, Search, X, MessageCircle as MessageIcon, Phone, Video, MoveVertical as MoreVertical } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import Avatar from '@/components/ui/Avatar';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { formatTimeAgo, generateId } from '@/utils/helpers';

interface Message {
  id: string;
  text: string;
  sender: string;
  senderName: string;
  timestamp: number;
  chatId: string;
  isDelivered?: boolean;
  isRead?: boolean;
}

interface ChatUser {
  username: string;
  fullName: string;
  avatar?: string;
  isOnline: boolean;
}

interface ChatListItem {
  username: string;
  fullName: string;
  avatar?: string;
  isOnline: boolean;
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: number;
  };
  unreadCount: number;
  updatedAt: string;
}

export default function MessagesScreen() {
  const { chatWith } = useLocalSearchParams<{ chatWith?: string }>();
  const { currentUser, searchUsers, updateChat, getChat, chats, markChatAsRead, incrementUnreadCount, allUsers } = useGlobalState();
  const [selectedChat, setSelectedChat] = useState<string | null>(chatWith || null);
  const [chatUser, setChatUser] = useState<ChatUser | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageText, setMessageText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [chatList, setChatList] = useState<ChatListItem[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const messageListenerRef = useRef<any>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const chatListenerRef = useRef<any>(null);

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadAllChats();
    }
  }, [currentUser]);

  useEffect(() => {
    if (selectedChat && currentUser) {
      loadChatData();
      loadMessages();
      // Mark chat as read when opened
      const chatId = getChatId(currentUser.username, selectedChat);
      markChatAsRead(chatId);
    } else {
      // Clear messages when no chat is selected
      setMessages([]);
      setChatUser(null);
      // Clean up message listener
      if (messageListenerRef.current) {
        messageListenerRef.current.off();
        messageListenerRef.current = null;
      }
    }

    // Cleanup function
    return () => {
      if (messageListenerRef.current) {
        messageListenerRef.current.off();
        messageListenerRef.current = null;
      }
    };
  }, [selectedChat, currentUser]);

  useEffect(() => {
    // Update chat list from global state and discovered chats
    if (!currentUser) return;

    const chatListWithUsers = chats.map(chat => {
      const otherUsername = chat.chatId.split('_').find(u => u !== currentUser.username);
      const user = allUsers.find(u => u.username === otherUsername);
      
      if (!otherUsername || !user) return null;
      
      return {
        username: otherUsername,
        fullName: user.fullName,
        avatar: user.avatar,
        isOnline: user.isOnline,
        lastMessage: chat.lastMessage,
        unreadCount: chat.unreadCount,
        updatedAt: chat.updatedAt,
      };
    }).filter((chat): chat is ChatListItem => chat !== null);

    setChatList(chatListWithUsers);
  }, [chats, currentUser, allUsers]);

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

    // Clean up previous listener
    if (chatListenerRef.current) {
      chatListenerRef.current.off();
      chatListenerRef.current = null;
    }

    // Listen for all chats that involve this user
    chatListenerRef.current = gun.get('onx_chats').map();
    
    chatListenerRef.current.on((chatData: any, chatId: string) => {
      if (chatData && chatId && chatId.includes(currentUser.username)) {
        console.log('Found chat:', chatId);
        
        // Get all messages for this chat to find the latest one
        gun.get('onx_chats').get(chatId).map().once((messageData: any, messageId: string) => {
          if (messageData && messageData.text) {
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

  const loadChatData = () => {
    if (!selectedChat) return;
    
    gun.get('onx_users').get(selectedChat).once((userData) => {
      if (userData) {
        setChatUser({
          username: selectedChat,
          fullName: userData.fullName || selectedChat,
          avatar: userData.avatar,
          isOnline: userData.isOnline || false,
        });
      }
    });
  };

  const loadMessages = () => {
    if (!selectedChat || !currentUser) return;

    // Clean up previous listener
    if (messageListenerRef.current) {
      messageListenerRef.current.off();
      messageListenerRef.current = null;
    }

    const chatId = getChatId(currentUser.username, selectedChat);
    console.log('Loading messages for chat:', chatId);
    
    // Clear existing messages first
    setMessages([]);
    
    // Set up new listener for this specific chat
    messageListenerRef.current = gun.get('onx_chats').get(chatId).map();
    
    messageListenerRef.current.on((messageData: any, messageId: string) => {
      if (messageData && messageData.text && messageData.chatId === chatId) {
        console.log('Received message for chat:', chatId, 'messageId:', messageId);
        
        setMessages(prev => {
          // Remove any existing message with same ID
          const filtered = prev.filter(m => m.id !== messageId);
          const newMessage: Message = {
            id: messageId,
            text: messageData.text,
            sender: messageData.sender,
            senderName: messageData.senderName,
            timestamp: messageData.timestamp,
            chatId: messageData.chatId,
            isDelivered: true,
            isRead: messageData.sender === currentUser.username,
          };
          
          const updatedMessages = [...filtered, newMessage].sort((a, b) => a.timestamp - b.timestamp);
          
          // Update global chat state with latest message
          updateChat(chatId, {
            lastMessage: {
              text: messageData.text,
              sender: messageData.sender,
              timestamp: messageData.timestamp,
            },
            updatedAt: new Date(messageData.timestamp).toISOString(),
          });

          // Only increment unread count if message is from other user and this chat is not currently selected
          if (messageData.sender !== currentUser.username && selectedChat !== messageData.sender) {
            incrementUnreadCount(chatId);
          }
          
          return updatedMessages;
        });
      }
    });
  };

  const getChatId = (user1: string, user2: string) => {
    return [user1, user2].sort().join('_');
  };

  const sendMessage = () => {
    if (!messageText.trim() || !selectedChat || !currentUser) return;

    const chatId = getChatId(currentUser.username, selectedChat);
    const messageId = generateId();
    const timestamp = Date.now();
    const message = {
      text: messageText.trim(),
      sender: currentUser.username,
      senderName: currentUser.fullName,
      timestamp,
      chatId,
    };

    console.log('Sending message to chat:', chatId);
    gun.get('onx_chats').get(chatId).get(messageId).put(message);
    setMessageText('');
    
    // Update global chat state
    updateChat(chatId, {
      lastMessage: {
        text: message.text,
        sender: message.sender,
        timestamp: message.timestamp,
      },
      updatedAt: new Date(timestamp).toISOString(),
    });
    
    // Scroll to bottom after sending
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const toggleSearch = () => {
    setShowSearch(!showSearch);
    if (showSearch) {
      setSearchQuery('');
    }
  };

  const selectChat = (username: string) => {
    console.log('Selecting chat with:', username);
    setSelectedChat(username);
    if (currentUser) {
      const chatId = getChatId(currentUser.username, username);
      markChatAsRead(chatId);
    }
  };

  const goBack = () => {
    setSelectedChat(null);
    setMessages([]);
    setChatUser(null);
    if (messageListenerRef.current) {
      messageListenerRef.current.off();
      messageListenerRef.current = null;
    }
  };

  const openProfile = (username: string) => {
    router.push({
      pathname: '/profile/[username]',
      params: { username }
    });
  };

  const handleTyping = (text: string) => {
    setMessageText(text);
    
    if (!isTyping && text.trim()) {
      setIsTyping(true);
    }
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Set new timeout
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 1000);
  };

  const formatMessageTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const formatChatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffInDays === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInDays === 1) {
      return 'Yesterday';
    } else if (diffInDays < 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const filteredUsers = searchQuery.trim()
    ? searchUsers(searchQuery)
    : [];

  const renderMessage = ({ item, index }: { item: Message; index: number }) => {
    const isOwnMessage = item.sender === currentUser?.username;
    const prevMessage = index > 0 ? messages[index - 1] : null;
    const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;
    
    const showAvatar = !isOwnMessage && (!nextMessage || nextMessage.sender !== item.sender);
    const showName = !isOwnMessage && (!prevMessage || prevMessage.sender !== item.sender);
    const showTime = !nextMessage || 
      nextMessage.sender !== item.sender || 
      (nextMessage.timestamp - item.timestamp) > 300000; // 5 minutes
    
    return (
      <View style={[
        styles.messageContainer, 
        isOwnMessage && styles.ownMessageContainer,
        !showTime && styles.groupedMessage
      ]}>
        {!isOwnMessage && showAvatar && (
          <TouchableOpacity onPress={() => openProfile(item.sender)} activeOpacity={0.7}>
            <Avatar
              source={chatUser?.avatar}
              name={chatUser?.fullName}
              size="sm"
              style={styles.messageAvatar}
            />
          </TouchableOpacity>
        )}
        {!isOwnMessage && !showAvatar && <View style={styles.avatarSpacer} />}
        
        <View style={[
          styles.messageBubble, 
          isOwnMessage && styles.ownMessageBubble,
          !showTime && styles.groupedBubble
        ]}>
          {showName && (
            <TouchableOpacity onPress={() => openProfile(item.sender)} activeOpacity={0.7}>
              <Text style={styles.senderName}>{item.senderName}</Text>
            </TouchableOpacity>
          )}
          <Text style={[styles.messageText, isOwnMessage && styles.ownMessageText]}>
            {item.text}
          </Text>
          {showTime && (
            <View style={styles.messageFooter}>
              <Text style={[styles.messageTime, isOwnMessage && styles.ownMessageTime]}>
                {formatMessageTime(item.timestamp)}
              </Text>
              {isOwnMessage && (
                <View style={styles.messageStatus}>
                  <View style={[styles.checkMark, item.isDelivered && styles.delivered]} />
                  <View style={[styles.checkMark, styles.secondCheck, item.isRead && styles.read]} />
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderUserItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={[styles.userItem, selectedChat === item.username && styles.selectedUserItem]}
      onPress={() => selectChat(item.username)}
      activeOpacity={0.7}
    >
      <Avatar
        source={item.avatar}
        name={item.fullName}
        size="md"
        showOnlineStatus
        isOnline={item.isOnline}
      />
      <View style={styles.userItemInfo}>
        <Text style={styles.userItemName}>{item.fullName}</Text>
        <Text style={styles.userItemHandle}>@{item.username}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderChatItem = ({ item }: { item: ChatListItem }) => (
    <TouchableOpacity
      style={[styles.chatItem, selectedChat === item.username && styles.selectedChatItem]}
      onPress={() => selectChat(item.username)}
      activeOpacity={0.7}
    >
      <Avatar
        source={item.avatar}
        name={item.fullName}
        size="md"
        showOnlineStatus
        isOnline={item.isOnline}
      />
      <View style={styles.chatItemInfo}>
        <View style={styles.chatItemHeader}>
          <Text style={[
            styles.chatItemName,
            item.unreadCount > 0 && styles.unreadChatName
          ]}>
            {item.fullName}
          </Text>
          {item.lastMessage && (
            <Text style={styles.chatItemTime}>
              {formatChatTime(item.lastMessage.timestamp)}
            </Text>
          )}
        </View>
        {item.lastMessage ? (
          <Text style={[
            styles.chatItemLastMessage,
            item.unreadCount > 0 && styles.unreadLastMessage
          ]} numberOfLines={1}>
            {item.lastMessage.sender === currentUser?.username ? 'You: ' : ''}
            {item.lastMessage.text}
          </Text>
        ) : (
          <Text style={styles.chatItemNoMessage}>No messages yet</Text>
        )}
      </View>
      {item.unreadCount > 0 && (
        <View style={styles.unreadBadge}>
          <Text style={styles.unreadBadgeText}>
            {item.unreadCount > 99 ? '99+' : item.unreadCount.toString()}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  if (!selectedChat) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Messages</Text>
            <Text style={styles.headerSubtitle}>
              {showSearch ? 'Search for people to chat with' : 'Your conversations'}
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={toggleSearch} 
            activeOpacity={0.7}
          >
            {showSearch ? (
              <X size={24} color={COLORS.neutral[600]} />
            ) : (
              <Search size={24} color={COLORS.neutral[600]} />
            )}
          </TouchableOpacity>
        </View>
        
        {showSearch && (
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search users..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={COLORS.neutral[400]}
              autoFocus
            />
          </View>
        )}
        
        <FlatList
          data={showSearch ? filteredUsers : chatList}
          renderItem={showSearch ? renderUserItem : renderChatItem}
          keyExtractor={(item) => item.username}
          contentContainerStyle={styles.usersList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MessageIcon size={48} color={COLORS.neutral[400]} />
              <Text style={styles.emptyText}>
                {showSearch 
                  ? searchQuery 
                    ? 'No users found' 
                    : 'Start typing to search users'
                  : chatList.length === 0 && chats.length === 0
                    ? 'No conversations yet'
                    : 'Loading conversations...'
                }
              </Text>
              <Text style={styles.emptySubtext}>
                {showSearch 
                  ? 'Try a different search term'
                  : chatList.length === 0 && chats.length === 0
                    ? 'Start a conversation by searching for people!'
                    : 'Your chat history is loading...'
                }
              </Text>
            </View>
          }
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.chatHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={goBack}
          activeOpacity={0.7}
        >
          <ArrowLeft size={24} color={COLORS.neutral[600]} />
        </TouchableOpacity>
        
        {chatUser && (
          <TouchableOpacity 
            style={styles.chatUserInfo} 
            onPress={() => openProfile(chatUser.username)}
            activeOpacity={0.7}
          >
            <Avatar
              source={chatUser.avatar}
              name={chatUser.fullName}
              size="sm"
              showOnlineStatus
              isOnline={chatUser.isOnline}
            />
            <View style={styles.chatUserDetails}>
              <Text style={styles.chatUserName}>{chatUser.fullName}</Text>
              <Text style={styles.chatUserStatus}>
                {isTyping ? 'typing...' : chatUser.isOnline ? 'Online' : 'Offline'}
              </Text>
            </View>
          </TouchableOpacity>
        )}

        <View style={styles.chatActions}>
          <TouchableOpacity style={styles.chatActionButton} activeOpacity={0.7}>
            <Phone size={20} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.chatActionButton} activeOpacity={0.7}>
            <Video size={20} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.chatActionButton} activeOpacity={0.7}>
            <MoreVertical size={20} color={COLORS.neutral[600]} />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={styles.emptyMessagesContainer}>
              <MessageIcon size={48} color={COLORS.neutral[400]} />
              <Text style={styles.emptyMessagesText}>Start the conversation!</Text>
              <Text style={styles.emptyMessagesSubtext}>Send a message to {chatUser?.fullName}</Text>
            </View>
          }
        />

        <View style={styles.messageInputContainer}>
          <TextInput
            style={styles.messageInput}
            value={messageText}
            onChangeText={handleTyping}
            placeholder="Type a message..."
            placeholderTextColor={COLORS.neutral[400]}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendButton, !messageText.trim() && styles.sendButtonDisabled]}
            onPress={sendMessage}
            disabled={!messageText.trim()}
            activeOpacity={0.7}
          >
            <Send size={20} color={messageText.trim() ? COLORS.white : COLORS.neutral[400]} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginTop: 2,
  },
  actionButton: {
    padding: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  searchContainer: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  searchInput: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
  },
  chatHeader: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: SPACING.md,
  },
  chatUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  chatUserDetails: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  chatUserName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  chatUserStatus: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  chatActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatActionButton: {
    padding: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  usersList: {
    padding: SPACING.md,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
  },
  selectedUserItem: {
    backgroundColor: COLORS.primary[50],
    borderWidth: 1,
    borderColor: COLORS.primary[200],
  },
  userItemInfo: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  userItemName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
  },
  userItemHandle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
    position: 'relative',
  },
  selectedChatItem: {
    backgroundColor: COLORS.primary[50],
    borderWidth: 1,
    borderColor: COLORS.primary[200],
  },
  chatItemInfo: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  chatItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  chatItemName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[900],
    flex: 1,
  },
  unreadChatName: {
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  chatItemTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
  },
  chatItemLastMessage: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  unreadLastMessage: {
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[800],
  },
  chatItemNoMessage: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    fontStyle: 'italic',
  },
  unreadBadge: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    backgroundColor: COLORS.primary[500],
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  unreadBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
  },
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    padding: SPACING.md,
    flexGrow: 1,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    alignItems: 'flex-end',
  },
  ownMessageContainer: {
    justifyContent: 'flex-end',
    flexDirection: 'row-reverse',
  },
  groupedMessage: {
    marginBottom: SPACING.xs,
  },
  messageAvatar: {
    marginRight: SPACING.xs,
  },
  avatarSpacer: {
    width: 32 + SPACING.xs,
  },
  messageBubble: {
    backgroundColor: COLORS.white,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    maxWidth: '75%',
    borderBottomLeftRadius: 4,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  ownMessageBubble: {
    backgroundColor: COLORS.primary[500],
    borderBottomLeftRadius: BORDER_RADIUS.lg,
    borderBottomRightRadius: 4,
  },
  groupedBubble: {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  senderName: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginBottom: SPACING.xs,
  },
  messageText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
    lineHeight: 20,
  },
  ownMessageText: {
    color: COLORS.white,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  messageTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
  },
  ownMessageTime: {
    color: COLORS.white,
    opacity: 0.8,
  },
  messageStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: SPACING.xs,
  },
  checkMark: {
    width: 12,
    height: 6,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderColor: COLORS.white,
    opacity: 0.6,
    transform: [{ rotate: '45deg' }],
  },
  secondCheck: {
    marginLeft: -6,
  },
  delivered: {
    opacity: 0.8,
  },
  read: {
    borderColor: COLORS.success,
    opacity: 1,
  },
  messageInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: SPACING.md,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
  },
  messageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
    maxHeight: 100,
    marginRight: SPACING.sm,
  },
  sendButton: {
    backgroundColor: COLORS.primary[500],
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.neutral[200],
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    textAlign: 'center',
    marginBottom: SPACING.xs,
    marginTop: SPACING.md,
  },
  emptySubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
  },
  emptyMessagesContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyMessagesText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    textAlign: 'center',
    marginBottom: SPACING.xs,
    marginTop: SPACING.md,
  },
  emptyMessagesSubtext: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    textAlign: 'center',
  },
});