import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Send, ArrowLeft, Phone, Video, MoveVertical as MoreVertical, Users, Plus, MessageCircle as MessageIcon, Lock } from 'lucide-react-native';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import MessageBubble from '@/components/ui/MessageBubble';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { formatTimeAgo, generateId } from '@/utils/helpers';
import { useMessages } from '@/hooks/useMessages';
import { seaService } from '@/services/sea';

interface ChatUser {
  username: string;
  fullName: string;
  avatar?: string;
  isOnline: boolean;
}

interface ChatListItem {
  id: string;
  type: 'direct' | 'group';
  name: string;
  avatar?: string;
  isOnline?: boolean;
  members?: string[];
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: number;
    isEncrypted?: boolean;
  };
  unreadCount: number;
  updatedAt: string;
}

export default function MessagesScreen() {
  const isMounted = useRef(true);
  const { chatWith, openChat } = useLocalSearchParams<{ chatWith?: string; openChat?: string }>();
  const { currentUser, searchUsers, updateChat, getChat, chats, markChatAsRead, incrementUnreadCount, allUsers } = useGlobalState();
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [selectedChatType, setSelectedChatType] = useState<'direct' | 'group'>('direct');
  const [chatUser, setChatUser] = useState<ChatUser | null>(null);
  const [messageText, setMessageText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [chatList, setChatList] = useState<ChatListItem[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [encryptionEnabled, setEncryptionEnabled] = useState(true);
  const flatListRef = useRef<FlatList>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const chatListenerRef = useRef<any>(null);
  
  // Use the useMessages hook
  const { messages, sendMessage, loading: messagesLoading } = useMessages(selectedChat);

  useEffect(() => {
    checkAuthAndLoadData();

    return () => {
      isMounted.current = false;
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
    }
  }, [currentUser]);

  useEffect(() => {
    // Handle direct chat opening from discovery
    if (chatWith && openChat === 'true' && isMounted.current) {
      selectDirectChat(chatWith);
    }
  }, [chatWith, openChat]);

  useEffect(() => {
    if (selectedChat && currentUser && isMounted.current) {
      if (selectedChatType === 'direct') {
        loadDirectChatData();
      }
      
      const chatId = selectedChatType === 'direct' 
        ? getChatId(currentUser.username, selectedChat)
        : selectedChat;
      markChatAsRead(chatId);
    } else if (isMounted.current) {
      setChatUser(null);
    }
  }, [selectedChat, selectedChatType, currentUser]);

  useEffect(() => {
    if (searchQuery.trim()) {
      setFilteredUsers(searchUsers(searchQuery));
    } else {
      setFilteredUsers([]);
    }
  }, [searchQuery]);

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
                  isEncrypted: messageData.isEncrypted,
                },
                updatedAt: new Date(messageData.timestamp).toISOString(),
              });
            }
          }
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

  const getChatId = (user1: string, user2: string): string => {
    return [user1, user2].sort().join('_');
  };

  const handleSendMessage = async () => {
    if (!messageText.trim() || !currentUser || !selectedChat) return;

    const success = await sendMessage(messageText);
    if (success) {
      setMessageText('');
      
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } else {
      Alert.alert('Error', 'Failed to send message. Please try again.');
    }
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

  const goBack = () => {
    if (!isMounted.current) return;
    
    setSelectedChat(null);
    setSelectedChatType('direct');
    setChatUser(null);
  };

  const handleSearch = (query: string) => {
    if (!isMounted.current) return;
    setSearchQuery(query);
  };

  const handleTyping = (text: string) => {
    if (!isMounted.current) return;
    
    setMessageText(text);
    
    if (!isTyping && text.trim()) {
      setIsTyping(true);
    }
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      if (isMounted.current) {
        setIsTyping(false);
      }
    }, 1000);
  };
  
  const handleUserPress = (user: any) => {
    // Dispatch event to open user profile modal
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('openProfileModal', {
        detail: {
          username: user.username,
          fullName: user.fullName,
          avatar: user.avatar,
          isOnline: user.isOnline,
          lastSeen: user.lastSeen,
          joinedAt: user.joinedAt || new Date().toISOString(),
          interests: user.interests || ['Cannabis', 'Wellness']
        }
      });
      window.dispatchEvent(event);
    }
  };

  const toggleEncryption = () => {
    setEncryptionEnabled(!encryptionEnabled);
  };

  const renderUserItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.userItem}
      onPress={() => selectDirectChat(item.username)}
      activeOpacity={0.7}
    >
      <Avatar
        source={item.avatar}
        name={item.fullName}
        size="md"
        showOnlineStatus
        isOnline={item.isOnline}
        onPress={() => handleUserPress(item)}
      />
      <View style={styles.userItemInfo}>
        <Text style={styles.userItemName}>{item.fullName}</Text>
        <Text style={styles.userItemHandle}>@{item.username}</Text>
      </View>
    </TouchableOpacity>
  );

  const renderChatItem = ({ item }: { item: ChatListItem }) => {
    // Find the other user in direct chats
    let chatUser;
    if (item.type === 'direct' && currentUser) {
      const otherUsername = item.id.split('_').find(u => u !== currentUser.username);
      chatUser = allUsers.find(u => u.username === otherUsername);
    }
    
    // Check if the last message is encrypted
    const isEncryptedMessage = item.lastMessage?.isEncrypted;
    
    return (
      <TouchableOpacity
        style={[styles.chatItem, selectedChat === item.id && styles.selectedChatItem]}
        onPress={() => item.type === 'direct' 
          ? selectDirectChat(item.id.split('_').find(u => u !== currentUser?.username) || '')
          : null
        }
        activeOpacity={0.7}
      >
        <View style={styles.chatItemLeft}>
          {item.type === 'group' ? (
            <View style={styles.groupAvatarContainer}>
              <Users size={24} color={COLORS.primary[500]} />
            </View>
          ) : (
            <Avatar
              source={chatUser?.avatar}
              name={item.name}
              size="md"
              showOnlineStatus
              isOnline={item.isOnline}
              onPress={() => chatUser && handleUserPress(chatUser)}
            />
          )}
        </View>
        
        <View style={styles.chatItemInfo}>
          <View style={styles.chatItemHeader}>
            <Text style={[
              styles.chatItemName,
              item.unreadCount > 0 && styles.unreadChatName
            ]}>
              {item.name}
            </Text>
            {item.type === 'group' && (
              <Users size={14} color={COLORS.neutral[400]} style={styles.groupIcon} />
            )}
            {item.lastMessage && (
              <Text style={styles.chatItemTime}>
                {formatChatTime(item.lastMessage.timestamp)}
              </Text>
            )}
          </View>
          {item.lastMessage ? (
            <View style={styles.lastMessageContainer}>
              {isEncryptedMessage && (
                <Lock size={12} color={COLORS.primary[500]} style={styles.encryptionIconSmall} />
              )}
              <Text style={[
                styles.chatItemLastMessage,
                item.unreadCount > 0 && styles.unreadLastMessage
              ]} numberOfLines={1}>
                {item.lastMessage.sender === currentUser?.username ? 'You: ' : 
                 item.type === 'group' && item.lastMessage.sender !== 'system' ? `${item.lastMessage.sender}: ` : ''}
                {isEncryptedMessage ? 'Encrypted message' : item.lastMessage.text}
              </Text>
            </View>
          ) : (
            <Text style={styles.chatItemNoMessage}>
              {item.type === 'group' ? 'Group created' : 'No messages yet'}
            </Text>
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
  };

  // Prepare the combined chat list
  const combinedChatList = [
    ...chats.map(chat => {
      const otherUsername = chat.chatId.split('_').find(u => u !== currentUser?.username);
      const user = allUsers.find(u => u.username === otherUsername);
      
      if (!otherUsername || !user) return null;
      
      return {
        id: chat.chatId,
        type: 'direct' as const,
        name: user.fullName,
        avatar: user.avatar,
        isOnline: user.isOnline,
        lastMessage: chat.lastMessage,
        unreadCount: chat.unreadCount,
        updatedAt: chat.updatedAt,
      };
    }).filter((chat): chat is ChatListItem => chat !== null),
  ].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  if (!selectedChat) {
    return (
      <SafeAreaView style={styles.container}>
        <GlobalHeader
          title="Messages"
          subtitle="Your conversations"
          onSearch={handleSearch}
          searchPlaceholder="Search users..."
        />
        
        <FlatList
          data={searchQuery ? filteredUsers : combinedChatList}
          renderItem={searchQuery ? renderUserItem : renderChatItem}
          keyExtractor={(item) => searchQuery ? item.username : item.id}
          contentContainerStyle={styles.usersList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MessageIcon size={48} color={COLORS.neutral[400]} />
              <Text style={styles.emptyText}>
                {searchQuery 
                  ? searchQuery.length > 0 
                    ? 'No users found' 
                    : 'Start typing to search users'
                  : combinedChatList.length === 0
                    ? 'No conversations yet'
                    : 'Loading conversations...'}
              </Text>
              <Text style={styles.emptySubtext}>
                {searchQuery 
                  ? 'Try a different search term'
                  : combinedChatList.length === 0
                    ? 'Start a conversation or create a group!'
                    : 'Your chat history is loading...'}
              </Text>
            </View>
          }
        />
      </SafeAreaView>
    );
  }

  const currentChatName = selectedChatType === 'direct' 
    ? chatUser?.fullName || selectedChat
    : 'Group Chat';

  const currentChatSubtitle = selectedChatType === 'direct'
    ? (isTyping ? 'typing...' : chatUser?.isOnline ? 'Online' : 'Offline')
    : '';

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
        
        <View style={styles.chatUserInfo}>
          {selectedChatType === 'direct' ? (
            <Avatar
              source={chatUser?.avatar}
              name={chatUser?.fullName}
              size="sm"
              showOnlineStatus
              isOnline={chatUser?.isOnline}
              onPress={() => chatUser && handleUserPress(chatUser)}
            />
          ) : (
            <View style={styles.groupAvatarContainer}>
              <Users size={20} color={COLORS.primary[500]} />
            </View>
          )}
          <View style={styles.chatUserDetails}>
            <Text style={styles.chatUserName}>{currentChatName}</Text>
            <Text style={styles.chatUserStatus}>{currentChatSubtitle}</Text>
          </View>
        </View>

        <View style={styles.chatActions}>
          {selectedChatType === 'direct' && (
            <>
              <TouchableOpacity 
                style={styles.chatActionButton} 
                activeOpacity={0.7}
                onPress={toggleEncryption}
              >
                <Lock 
                  size={20} 
                  color={encryptionEnabled ? COLORS.primary[500] : COLORS.neutral[300]}
                />
              </TouchableOpacity>
              <TouchableOpacity style={styles.chatActionButton} activeOpacity={0.7}>
                <Phone size={20} color={COLORS.neutral[600]} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.chatActionButton} activeOpacity={0.7}>
                <Video size={20} color={COLORS.neutral[600]} />
              </TouchableOpacity>
            </>
          )}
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
          renderItem={({ item, index }) => {
            const isOwnMessage = item.sender === currentUser?.username;
            const isSystemMessage = item.type === 'system';
            const prevMessage = index > 0 ? messages[index - 1] : null;
            const nextMessage = index < messages.length - 1 ? messages[index + 1] : null;
            
            const showAvatar = !isOwnMessage && !isSystemMessage && (!nextMessage || nextMessage.sender !== item.sender);
            const showName = !isOwnMessage && !isSystemMessage && (!prevMessage || prevMessage.sender !== item.sender) && selectedChatType === 'group';
            const showTime = !nextMessage || 
              nextMessage.sender !== item.sender || 
              (nextMessage.timestamp - item.timestamp) > 300000;
              
            return (
              <MessageBubble
                message={item}
                isOwnMessage={isOwnMessage}
                showAvatar={showAvatar}
                showName={showName}
                showTime={showTime}
              />
            );
          }}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={styles.emptyMessagesContainer}>
              <MessageIcon size={48} color={COLORS.neutral[400]} />
              <Text style={styles.emptyMessagesText}>
                {selectedChatType === 'direct' 
                  ? 'Start the conversation!' 
                  : 'Welcome to the group!'}
              </Text>
              <Text style={styles.emptyMessagesSubtext}>
                {selectedChatType === 'direct'
                  ? `Send a message to ${currentChatName}`
                  : 'Say hello to everyone in the group'}
              </Text>
              {encryptionEnabled && (
                <View style={styles.encryptionInfoContainer}>
                  <Lock size={16} color={COLORS.primary[500]} />
                  <Text style={styles.encryptionInfoText}>
                    Messages are end-to-end encrypted
                  </Text>
                </View>
              )}
            </View>
          }
        />

        <View style={styles.messageInputContainer}>
          <TextInput
            style={styles.messageInput}
            value={messageText}
            onChangeText={handleTyping}
            placeholder={selectedChatType === 'direct' ? 'Type a message...' : 'Message the group...'}
            placeholderTextColor={COLORS.neutral[400]}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendButton, !messageText.trim() && styles.sendButtonDisabled]}
            onPress={handleSendMessage}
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

// Helper function to format chat time
function formatChatTime(timestamp: number): string {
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
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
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
  chatItemLeft: {
    marginRight: SPACING.sm,
  },
  chatItemInfo: {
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
  groupIcon: {
    marginLeft: SPACING.xs,
    marginRight: SPACING.sm,
  },
  chatItemTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
  },
  lastMessageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  encryptionIconSmall: {
    marginRight: SPACING.xs,
  },
  chatItemLastMessage: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    flex: 1,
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
  groupAvatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    padding: SPACING.md,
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
    marginBottom: SPACING.md,
  },
  encryptionInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[50],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  encryptionInfoText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginLeft: SPACING.xs,
  },
});