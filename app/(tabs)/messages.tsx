import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Send,
  ArrowLeft,
  Mic,
  MoveVertical as MoreVertical,
  Users,
  Plus,
  Paperclip,
  MessageCircle as MessageIcon,
  Pin,
  Star,
} from 'lucide-react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ExpoLocation from 'expo-location';
import { Audio } from 'expo-av';
import { AuthService } from '@/services/auth';
import { gun } from '@/services/gun';
import { ChannelService } from '@/services/channels/ChannelService';
import { GroupChatService } from '@/services/groupChats/GroupChatService';
import { seaService } from '@/services/sea';
import { MessageService } from '@/services/messages/MessageService';
import { useGlobalState } from '@/hooks/useGlobalState';
import { GlobalHeader } from '@/components/organisms/GlobalHeader/GlobalHeader';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import MessageBubble from '@/components/ui/MessageBubble';
import {
  COLORS,
  SPACING,
  FONT_SIZES,
  BORDER_RADIUS,
  SHADOWS,
} from '@/utils/constants';
import { formatTimeAgo, generateId, isAdminOrAbove } from '@/utils/helpers';
import { UserRole } from '@/types';
import { eventEmitter } from '@/utils';
import i18n from '@/i18n';
import { uploadAudioToPinata } from '@/services/pinata';
import type { Message } from '@/types';
import type { DatabaseMessage } from '@/services/database/DatabaseService';

interface ChatUser {
  username: string;
  fullName: string;
  avatar?: string;
  isOnline: boolean;
}

interface GroupChat {
  id: string;
  name: string;
  description?: string;
  avatar?: string;
  members: string[];
  admins: string[];
  createdBy: string;
  createdAt: string;
  secret?: string;
  isPrivate: boolean;
  isBroadcast?: boolean;
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: number;
  };
  unreadCount: number;
}

interface ChatListItem {
  id: string;
  type: 'direct' | 'group' | 'channel';
  name: string;
  avatar?: string;
  isOnline?: boolean;
  members?: string[];
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: number;
  };
  unreadCount: number;
  updatedAt: string;
  archived?: boolean;
}

const filterExpired = (m: Message) =>
  !m.selfDestructAt || m.selfDestructAt > Date.now();

export default function MessagesScreen() {
  const isMounted = useRef(true);
  const { chatWith, openChat } = useLocalSearchParams<{
    chatWith?: string;
    openChat?: string;
  }>();
  const {
    currentUser,
    searchUsers,
    updateChat,
    getChat,
    chats,
    markChatAsRead,
    incrementUnreadCount,
    allUsers,
  } = useGlobalState();

  const REACTIONS = ['👍', '❤️', '😂', '🔥', '🎉'];
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [selectedChatType, setSelectedChatType] = useState<
    'direct' | 'group' | 'channel'
  >('direct');
  const [chatUser, setChatUser] = useState<ChatUser | null>(null);
  const [groupChat, setGroupChat] = useState<GroupChat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [showPinned, setShowPinned] = useState(false);
  const [showStarred, setShowStarred] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [chatList, setChatList] = useState<ChatListItem[]>([]);
  const [groupChats, setGroupChats] = useState<GroupChat[]>([]);
  const [channels, setChannels] = useState<GroupChat[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createStep, setCreateStep] = useState<'choose' | 'selectUsers'>(
    'choose',
  );
  const [createType, setCreateType] = useState<
    'dm' | 'group' | 'channel' | null
  >(null);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [autoSearch, setAutoSearch] = useState(false);
  const [chatFilter, setChatFilter] = useState<'all' | 'direct' | 'group'>(
    'all',
  );
  const [isTyping, setIsTyping] = useState(false);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [messageResults, setMessageResults] = useState<DatabaseMessage[]>([]);
  const flatListRef = useRef<FlatList>(null);
  const messageListenerRef = useRef<any>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showAttachmentMenu, setShowAttachmentMenu] = useState(false);
  const [attachment, setAttachment] = useState<{
    uri: string;
    name: string;
  } | null>(null);
  const [reactionTarget, setReactionTarget] = useState<Message | null>(null);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [threadRoot, setThreadRoot] = useState<Message | null>(null);
  const [threadMessages, setThreadMessages] = useState<Message[]>([]);
  const [showThreadModal, setShowThreadModal] = useState(false);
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
      loadChannels();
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
        loadDirectMessages();
      } else if (selectedChatType === 'group') {
        loadGroupChatData();
        loadGroupMessages();
      } else {
        loadChannelData();
        loadChannelMessages();
      }

      const chatId =
        selectedChatType === 'direct'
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

  useEffect(() => {
    if (searchQuery.trim()) {
      setFilteredUsers(searchUsers(searchQuery));
      MessageService.searchMessages(searchQuery).then(setMessageResults);
    } else {
      setFilteredUsers([]);
      setMessageResults([]);
    }
  }, [searchQuery]);

  useEffect(() => {
    if (autoSearch) {
      setAutoSearch(false);
    }
  }, [autoSearch]);

  useEffect(() => {
    if (!messages.length) return;
    const now = Date.now();
    const next = Math.min(
      ...messages
        .filter((m) => m.selfDestructAt && m.selfDestructAt > now)
        .map((m) => m.selfDestructAt as number),
    );
    if (!isFinite(next)) return;
    const t = setTimeout(() => {
      setMessages((prev) => prev.filter(filterExpired));
    }, next - now);
    return () => clearTimeout(t);
  }, [messages]);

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

    gun
      .get('onx_archived_chats')
      .get(currentUser.username)
      .map()
      .once((val: any, cId: string) => {
        if (isMounted.current) {
          updateChat(cId, { archived: !!val });
        }
      });

    chatListenerRef.current.on((chatData: any, chatId: string) => {
      if (
        chatData &&
        chatId &&
        chatId.includes(currentUser.username) &&
        isMounted.current
      ) {
        console.log('Found direct chat:', chatId);

        gun
          .get('onx_chats')
          .get(chatId)
          .map()
          .once((messageData: any, messageId: string) => {
            if (messageData && messageData.text && isMounted.current) {
              const existingChat = getChat(chatId);
              const isNewerMessage =
                !existingChat?.lastMessage ||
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

    GroupChatService.listenForUserGroups(
      currentUser.username,
      (groupData: any, groupId: string) => {
        if (
          groupData &&
          groupData.members &&
          groupData.members.includes(currentUser.username) &&
          isMounted.current
        ) {
          console.log('Found group chat:', groupData.name);

          // Check if group already exists
          const exists = groupChats.some((g) => g.id === groupId);

          if (exists) {
            setGroupChats((prev) =>
              prev.map((g) =>
                g.id === groupId ? { ...groupData, id: groupId } : g,
              ),
            );
          } else {
            setGroupChats((prev) => [...prev, { ...groupData, id: groupId }]);
          }
        }
      },
    );
  };

  const loadChannels = () => {
    if (!currentUser) return;

    gun
      .get('onx_channels')
      .map()
      .on((channelData: any, channelId: string) => {
        if (
          channelData &&
          channelData.members &&
          channelData.members.includes(currentUser.username) &&
          isMounted.current
        ) {
          const exists = channels.some((c) => c.id === channelId);
          if (exists) {
            setChannels((prev) =>
              prev.map((c) =>
                c.id === channelId ? { ...channelData, id: channelId } : c,
              ),
            );
          } else {
            setChannels((prev) => [...prev, { ...channelData, id: channelId }]);
          }
        }
      });
  };

  const loadDirectChatData = () => {
    if (!selectedChat) return;

    gun
      .get('onx_users')
      .get(selectedChat)
      .once((userData: any) => {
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

    gun
      .get('onx_group_chats')
      .get(selectedChat)
      .once((groupData: any) => {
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
      (async () => {
        if (
          messageData &&
          messageData.text &&
          messageData.chatId === chatId &&
          isMounted.current
        ) {
          console.log(
            'Received direct message for chat:',
            chatId,
            'messageId:',
            messageId,
          );

          let text = messageData.text;
          const senderKey = await seaService.getPublicKey(messageData.sender);
          if (senderKey) {
            const decrypted = await seaService.decryptData(
              messageData.text,
              senderKey,
            );
            if (decrypted)
              text = typeof decrypted === 'string' ? decrypted : text;
          }

          const [pinned, starred] = await Promise.all([
            MessageService.isMessagePinned(messageData.chatId, messageId),
            MessageService.isMessageStarred(currentUser.username, messageId),
          ]);
          setMessages((prev) => {
            const filtered = prev.filter((m) => m.id !== messageId);
            const newMessage: Message = {
              id: messageId,
              content: text,
              senderId: messageData.sender,
              senderName: messageData.senderName,
              receiverId:
                messageData.sender === currentUser.username
                  ? selectedChat
                  : currentUser.username,
              timestamp: new Date(messageData.timestamp).toISOString(),
              chatId: messageData.chatId,
              selfDestructAt: messageData.selfDestructAt,
              isDelivered: true,
              isRead: messageData.sender === currentUser.username,
              type: messageData.type || 'text',
              pinned,
              starred,
            };
            if (
              newMessage.selfDestructAt &&
              newMessage.selfDestructAt <= Date.now()
            ) {
              return filtered;
            }
            return [...filtered, newMessage]
              .filter(filterExpired)
              .sort(
                (a, b) =>
                  new Date(a.timestamp).getTime() -
                  new Date(b.timestamp).getTime(),
              );
          });
        }
      })();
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

    messageListenerRef.current = GroupChatService.listenForMessages(
      selectedChat,
      async (messageData: any, messageId: string) => {
        if (
          messageData &&
          messageData.text &&
          messageData.groupId === selectedChat &&
          isMounted.current
        ) {
          console.log(
            'Received group message for chat:',
            selectedChat,
            'messageId:',
            messageId,
          );

          let text = messageData.text;
          let secret = groupChat?.secret;
          if (!secret) {
            const data = await new Promise<{ secret?: string } | null>(
              (resolve) => {
                gun.get('onx_group_chats').get(selectedChat).once(resolve);
              },
            );
            secret = data?.secret;
          }
          if (secret) {
            const decrypted = await seaService.decryptData(
              messageData.text,
              secret,
            );
            if (decrypted)
              text = typeof decrypted === 'string' ? decrypted : text;
          }

          const [pinned, starred] = await Promise.all([
            MessageService.isMessagePinned(selectedChat, messageId),
            MessageService.isMessageStarred(currentUser.username, messageId),
          ]);
          setMessages((prev) => {
            const filtered = prev.filter((m) => m.id !== messageId);
            const newMessage: Message = {
              id: messageId,
              content: text,
              senderId: messageData.sender,
              senderName: messageData.senderName,
              receiverId: selectedChat,
              timestamp: new Date(messageData.timestamp).toISOString(),
              chatId: messageData.groupId,
              selfDestructAt: messageData.selfDestructAt,
              isDelivered: true,
              isRead: messageData.sender === currentUser.username,
              type: messageData.type || 'text',
              pinned,
              starred,
            };
            if (
              newMessage.selfDestructAt &&
              newMessage.selfDestructAt <= Date.now()
            ) {
              return filtered;
            }
          return [...filtered, newMessage]
            .filter(filterExpired)
            .sort(
              (a, b) =>
                new Date(a.timestamp).getTime() -
                new Date(b.timestamp).getTime(),
            );
          });
        }
      },
    );
  };

  const loadChannelData = () => {
    if (!selectedChat) return;

    gun
      .get('onx_channels')
      .get(selectedChat)
      .once((data) => {
        if (data && isMounted.current) {
          setGroupChat(data);
        }
      });
  };

  const loadChannelMessages = () => {
    if (!selectedChat) return;

    if (messageListenerRef.current) {
      messageListenerRef.current.off();
      messageListenerRef.current = null;
    }

    if (isMounted.current) {
      setMessages([]);
    }

    messageListenerRef.current = gun
      .get('onx_channel_posts')
      .get(selectedChat)
      .map();

    messageListenerRef.current.on((messageData: any, messageId: string) => {
      if (messageData && isMounted.current) {
        setMessages((prev) => {
          const filtered = prev.filter((m) => m.id !== messageId);
          const newMessage: Message = {
            id: messageId,
            content: messageData.text,
            senderId: messageData.sender,
            senderName: messageData.senderName,
            receiverId: selectedChat,
            timestamp: new Date(messageData.timestamp).toISOString(),
            chatId: selectedChat,
            isDelivered: true,
            isRead: messageData.sender === currentUser?.username,
            type: messageData.type || 'text',
          };
          return [...filtered, newMessage].sort(
            (a, b) =>
              new Date(a.timestamp).getTime() -
              new Date(b.timestamp).getTime(),
          );
        });
      }
    });
  };

  const getChatId = (user1: string, user2: string) => {
    return [user1, user2].sort().join('_');
  };

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) return;
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );
      setRecording(recording);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
    }
  };

  const stopRecording = async () => {
    try {
      if (!recording) return;
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      if (uri) {
        await sendVoiceMessage(uri);
      }
    } catch (err) {
      console.error('Failed to stop recording', err);
    }
  };

  const sendVoiceMessage = async (uri: string) => {
    if (!selectedChat || !currentUser || !isMounted.current) return;

    const messageId = generateId();
    const timestamp = Date.now();

    let uploadedUrl: string | null = null;
    try {
      const resp = await fetch(uri);
      const blob = await resp.blob();
      const extMatch = blob.type.match(/\/(.+)$/);
      const extension = extMatch ? extMatch[1] : 'm4a';
      const file = new File([blob], `voice-${Date.now()}.${extension}`, {
        type: blob.type || 'audio/m4a',
      });
      uploadedUrl = await uploadAudioToPinata(file);
    } catch (err) {
      console.error('Failed to upload voice message', err);
    }
    const voiceUrl = uploadedUrl || uri;

    if (selectedChatType === 'direct') {
      const chatId = getChatId(currentUser.username, selectedChat);
      const message = {
        text: voiceUrl,
        sender: currentUser.username,
        senderName: currentUser.fullName,
        timestamp,
        chatId,
        type: 'voice',
      };
      gun.get('onx_chats').get(chatId).get(messageId).put(message);
      updateChat(chatId, {
        lastMessage: {
          text: '[Voice message]',
          sender: message.sender,
          timestamp,
        },
        updatedAt: new Date(timestamp).toISOString(),
      });
    } else {
      let text = voiceUrl;
      let secret = groupChat?.secret;
      if (!secret) {
        const data = await new Promise<{ secret?: string } | null>(
          (resolve) => {
            gun.get('onx_group_chats').get(selectedChat).once(resolve);
          },
        );
        secret = data?.secret;
      }
      if (secret) {
        const encrypted = await seaService.encryptData(text, secret);
        if (encrypted) text = encrypted;
      }
      const message = {
        text,
        sender: currentUser.username,
        senderName: currentUser.fullName,
        timestamp,
        groupId: selectedChat,
        type: 'voice',
      };
      GroupChatService.sendMessage(selectedChat, messageId, message);
    }

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const sendMessage = async () => {
    if (
      (!messageText.trim() && !attachment) ||
      !selectedChat ||
      !currentUser ||
      !isMounted.current
    )
      return;

    const messageId = generateId();
    const timestamp = Date.now();

    if (selectedChatType === 'direct') {
      const chatId = getChatId(currentUser.username, selectedChat);
      let text =
        messageText.trim() || (attachment ? `[File] ${attachment.name}` : '');
      const recipientKey = await seaService.getPublicKey(selectedChat);
      if (recipientKey) {
        const encrypted = await seaService.encryptData(text, recipientKey);
        if (encrypted) text = encrypted;
      }
      const message = {
        text,
        sender: currentUser.username,
        senderName: currentUser.fullName,
        timestamp,
        chatId,
        type: 'text',
      };

      console.log('Sending direct message to chat:', chatId);
      gun.get('onx_chats').get(chatId).get(messageId).put(message);

      updateChat(chatId, {
        lastMessage: {
          text: message.text,
          sender: message.sender,
          timestamp: message.timestamp,
        },
        updatedAt: new Date(timestamp).toISOString(),
      });
    } else if (selectedChatType === 'group') {
      let text =
        messageText.trim() || (attachment ? `[File] ${attachment.name}` : '');
      let secret = groupChat?.secret;
      if (!secret) {
        const data = await new Promise<{ secret?: string } | null>(
          (resolve) => {
            gun.get('onx_group_chats').get(selectedChat).once(resolve);
          },
        );
        secret = data?.secret;
      }
      if (secret) {
        const encrypted = await seaService.encryptData(text, secret);
        if (encrypted) text = encrypted;
      }
      const message = {
        text,
        sender: currentUser.username,
        senderName: currentUser.fullName,
        timestamp,
        groupId: selectedChat,
        type: 'text',
      };

      console.log('Sending group message to chat:', selectedChat);
      gun
        .get('onx_group_messages')
        .get(selectedChat)
        .get(messageId)
        .put(message);

      // Update group chat last message
      gun.get('onx_group_chats').get(selectedChat).get('lastMessage').put({
        text: message.text,
        sender: message.sender,
        timestamp: message.timestamp,
      });
    } else {
      await ChannelService.postMessage(selectedChat, {
        userId: currentUser.username,
        userName: currentUser.fullName,
        role: currentUser.role,
        text:
          messageText.trim() || (attachment ? `[File] ${attachment.name}` : ''),
      });

      GroupChatService.sendMessage(selectedChat, messageId, message);
    }

    setMessageText('');
    setAttachment(null);

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const shareCurrentLocation = async () => {
    if (!currentUser || !selectedChat) return;
    try {
      const perm = await ExpoLocation.requestForegroundPermissionsAsync();
      if (!perm.granted) return;
      const pos = await ExpoLocation.getCurrentPositionAsync({});
      const chatId = getChatId(currentUser.username, selectedChat);
      await MessageService.sendLocationMessage(
        chatId,
        currentUser.username,
        currentUser.fullName,
        { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
      );
    } catch (err) {
      console.error('share location failed', err);
    }
    setShowAttachmentMenu(false);
  };

  const shareContactCard = async () => {
    if (!currentUser || !selectedChat) return;
    const chatId = getChatId(currentUser.username, selectedChat);
    await MessageService.sendContactMessage(
      chatId,
      currentUser.username,
      currentUser.fullName,
      {
        name: currentUser.fullName,
        phone: currentUser.username,
      },
    );
    setShowAttachmentMenu(false);
  };

  const createGroupChat = async () => {
    if (!currentUser) return;

    const group = await GroupChatService.createGroupChat({
      name: newGroupName.trim() || 'New Group',
      description: '',
      members: selectedMembers,
      createdBy: currentUser.username,
      isPrivate: createType === 'group',
      isBroadcast: createType === 'channel',
    });

    const groupId = group.id;

    if (createType === 'channel') {
      ChannelService.createChannel({
        name: group.name,
        description: group.description,
        avatar: group.avatar,
        members: group.members,
        admins: group.admins,
        createdBy: group.createdBy,
        isBroadcast: true,
      });
      setChannels((prev) => [...prev, { ...group }]);
    }

    GroupChatService.sendMessage(groupId, generateId(), {
      text: `${currentUser.fullName} created the ${createType === 'channel' ? 'channel' : 'group'}`,
      sender: 'system',
      senderName: 'System',
      timestamp: Date.now(),
      groupId,
      type: 'system',
    });

    if (createType !== 'channel') {
      setGroupChats((prev) => [...prev, group]);
    }

    setShowCreateModal(false);
    setCreateType(null);
    setSelectedMembers([]);
    setNewGroupName('');
    setCreateStep('choose');

    if (createType === 'channel') {
      selectChannel(groupId);
    } else {
      selectGroupChat(groupId);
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

  const selectGroupChat = (groupId: string) => {
    if (!isMounted.current) return;

    console.log('Selecting group chat:', groupId);
    setSelectedChat(groupId);
    setSelectedChatType('group');
    markChatAsRead(groupId);
  };

  const selectChannel = (channelId: string) => {
    if (!isMounted.current) return;

    setSelectedChat(channelId);
    setSelectedChatType('channel');
    markChatAsRead(channelId);
  };

  const goBack = () => {
    if (!isMounted.current) return;

    setSelectedChat(null);
    setSelectedChatType('direct');
    setMessages([]);
    setChatUser(null);
    setGroupChat(null);
    if (messageListenerRef.current) {
      messageListenerRef.current.off();
      messageListenerRef.current = null;
    }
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

  const handleMessageLongPress = (msg: Message) => {
    setReactionTarget(msg);
    setShowReactionPicker(true);
  };

  const handleMessagePress = async (msg: Message) => {
    if (!currentUser || !selectedChat) return;
    const chatKey =
      selectedChatType === 'direct'
        ? getChatId(currentUser.username, selectedChat)
        : selectedChat;
    const threadId = msg.threadId || msg.id;
    const thread = await MessageService.getThread(
      chatKey,
      threadId,
      selectedChatType === 'group',
    );
    setThreadRoot(msg);
    setThreadMessages(thread);
    setShowThreadModal(true);
  };

  const addReaction = async (emoji: string) => {
    if (!reactionTarget || !currentUser) return;
    await MessageService.addReaction(
      reactionTarget.id,
      currentUser.username,
      emoji,
    );
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id === reactionTarget.id) {
          const map = { ...(m.reactions || {}) };
          const arr = map[emoji] || [];
          if (!arr.includes(currentUser.username))
            arr.push(currentUser.username);
          map[emoji] = arr;
          return { ...m, reactions: map };
        }
        return m;
      }),
    );
    setShowReactionPicker(false);
    setReactionTarget(null);
  };

  const handleUserPress = (user: any) => {
    if (
      currentUser?.role !== UserRole.Vendor &&
      !currentUser?.role?.includes('vendor') &&
      !isAdminOrAbove(currentUser?.role as UserRole)
    ) {
      return;
    }
    eventEmitter.emit('openProfileModal', {
      username: user.username,
      fullName: user.fullName,
      avatar: user.avatar,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
      joinedAt: user.joinedAt || new Date().toISOString(),
      interests: user.interests || ['Cannabis', 'Wellness'],
    });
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
    let chatUser: ChatUser | undefined;
    if (item.type === 'direct' && currentUser) {
      const idParts = typeof item.id === 'string' ? item.id.split('_') : [];
      const otherUsername = idParts.find((u) => u !== currentUser.username);
      chatUser = allUsers.find((u) => u.username === otherUsername);
    }

    return (
      <TouchableOpacity
        style={[
          styles.chatItem,
          selectedChat === item.id && styles.selectedChatItem,
          item.archived && styles.archivedChat,
        ]}
        onPress={() => {
          if (item.type === 'direct') {
            const parts = typeof item.id === 'string' ? item.id.split('_') : [];
            const username =
              parts.find((u) => u !== currentUser?.username) || '';
            selectDirectChat(username);
          } else if (item.type === 'group') {
            selectGroupChat(item.id);
          } else {
            selectChannel(item.id);
          }
        }}
        onLongPress={() => {
          if (currentUser) {
            const newStatus = !item.archived;
            MessageService.setArchivedStatus(currentUser.username, item.id, newStatus);
            updateChat(item.id, { archived: newStatus });
          }
        }}
        activeOpacity={0.7}
      >
        <View style={styles.chatItemLeft}>
          {item.type === 'group' || item.type === 'channel' ? (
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
            <Text
              style={[
                styles.chatItemName,
                item.unreadCount > 0 && styles.unreadChatName,
              ]}
            >
              {item.name}
            </Text>
            {(item.type === 'group' || item.type === 'channel') && (
              <Users
                size={14}
                color={COLORS.neutral[400]}
                style={styles.groupIcon}
              />
            )}
            {item.lastMessage && (
              <Text style={styles.chatItemTime}>
                {formatChatTime(item.lastMessage.timestamp)}
              </Text>
            )}
          </View>
          {item.lastMessage ? (
            <Text
              style={[
                styles.chatItemLastMessage,
                item.unreadCount > 0 && styles.unreadLastMessage,
              ]}
              numberOfLines={1}
            >
              {item.lastMessage.sender === currentUser?.username
                ? 'You: '
                : item.type === 'group' && item.lastMessage.sender !== 'system'
                  ? `${item.lastMessage.sender}: `
                  : ''}
              {item.lastMessage.text}
            </Text>
          ) : (
            <Text style={styles.chatItemNoMessage}>
              {item.type === 'group' || item.type === 'channel'
                ? 'Group created'
                : 'No messages yet'}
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
    ...(chats
      .map((chat) => {
        const parts =
          typeof chat.chatId === 'string' ? chat.chatId.split('_') : [];
        const otherUsername = parts.find((u) => u !== currentUser?.username);
        const user = allUsers.find((u) => u.username === otherUsername);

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
          archived: chat.archived,
        };
      })
      .filter(Boolean) as ChatListItem[]),
    ...groupChats.map((group) => ({
      id: group.id,
      type: 'group' as const,
      name: group.name,
      avatar: group.avatar,
      members: group.members,
      lastMessage: group.lastMessage,
      unreadCount: group.unreadCount || 0,
      updatedAt: group.createdAt,
      archived: (getChat(group.id)?.archived) || false,
    })),
    ...channels.map((ch) => ({
      id: ch.id,
      type: 'channel' as const,
      name: ch.name,
      avatar: ch.avatar,
      members: ch.members,
      lastMessage: ch.lastMessage,
      unreadCount: ch.unreadCount || 0,
      updatedAt: ch.createdAt,
    })),
  ].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  const messageChatIds = new Set(messageResults.map((m) => m.chatId));
  const filteredChatList = combinedChatList.filter((item) => {
    const filterMatch =
      chatFilter === 'all' ||
      (chatFilter === 'direct' && item.type === 'direct') ||
      (chatFilter === 'group' && item.type === 'group');
    if (!filterMatch) return false;
    if (!searchQuery.trim()) return true;
    const textMatch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.lastMessage?.text
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase()));
    const msgMatch = messageChatIds.has(item.id);
    return textMatch || msgMatch;
    if (chatFilter === 'all') return true;
    if (chatFilter === 'direct') return item.type === 'direct';
    if (chatFilter === 'group')
      return item.type === 'group' || item.type === 'channel';
    return true;
  });

  if (!selectedChat) {
    return (
      <SafeAreaView style={styles.container}>
        <GlobalHeader
          title={i18n.t('messagesScreen.title')}
          subtitle={i18n.t('messagesScreen.subtitle')}
          onSearch={handleSearch}
          searchPlaceholder={i18n.t('messagesScreen.searchPlaceholder')}
          autoShowSearchInput={autoSearch}
        />

        <View style={styles.chatFilters}>
          <TouchableOpacity
            style={[
              styles.filterButton,
              chatFilter === 'all' && styles.activeFilter,
            ]}
            onPress={() => setChatFilter('all')}
          >
            <Text
              style={[
                styles.filterText,
                chatFilter === 'all' && styles.activeFilterText,
              ]}
            >
              {i18n.t('messagesScreen.filterAll')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              chatFilter === 'direct' && styles.activeFilter,
            ]}
            onPress={() => setChatFilter('direct')}
          >
            <Text
              style={[
                styles.filterText,
                chatFilter === 'direct' && styles.activeFilterText,
              ]}
            >
              {i18n.t('messagesScreen.filterDMs')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              chatFilter === 'group' && styles.activeFilter,
            ]}
            onPress={() => setChatFilter('group')}
          >
            <Text
              style={[
                styles.filterText,
                chatFilter === 'group' && styles.activeFilterText,
              ]}
            >
              {i18n.t('messagesScreen.filterGroups')}
            </Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={searchQuery ? filteredUsers : filteredChatList}
          renderItem={searchQuery ? renderUserItem : renderChatItem}
          keyExtractor={(item) =>
            'username' in item ? (item as any).username : item.id
          }
          contentContainerStyle={styles.usersList}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MessageIcon size={48} color={COLORS.neutral[400]} />
              <Text style={styles.emptyText}>
                {searchQuery
                  ? searchQuery.length > 0
                    ? i18n.t('messagesScreen.noUsersFound')
                    : i18n.t('messagesScreen.startTyping')
                  : combinedChatList.length === 0
                    ? i18n.t('messagesScreen.noConversations')
                    : i18n.t('messagesScreen.loadingConversations')}
              </Text>
              <Text style={styles.emptySubtext}>
                {searchQuery
                  ? i18n.t('messagesScreen.tryDifferentSearch')
                  : combinedChatList.length === 0
                    ? i18n.t('messagesScreen.startConversation')
                    : i18n.t('messagesScreen.loadingConversations')}
              </Text>
            </View>
          }
        />

        {/* Create Group Button */}
        <TouchableOpacity
          style={styles.createGroupButton}
          onPress={() => setShowCreateModal(true)}
        >
          <Plus size={20} color={COLORS.white} />
        </TouchableOpacity>

        {Platform.OS === 'web' ? (
          <Modal
            visible={showCreateModal}
            transparent
            animationType="fade"
            onRequestClose={() => {
              setShowCreateModal(false);
              setCreateStep('choose');
              setCreateType(null);
            }}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                {createStep === 'choose' ? (
                  <>
                    <Text style={styles.modalTitle}>
                      {i18n.t('messagesScreen.startNew')}
                    </Text>
                    <Button
                      title={i18n.t('messagesScreen.privateMessage')}
                      onPress={() => {
                        setShowCreateModal(false);
                        setAutoSearch(true);
                      }}
                    />
                    <Button
                      title={i18n.t('messagesScreen.group')}
                      onPress={() => {
                        setCreateType('group');
                        setCreateStep('selectUsers');
                      }}
                      style={styles.modalOption}
                    />
                    <Button
                      title={i18n.t('messagesScreen.channel')}
                      onPress={() => {
                        setCreateType('channel');
                        setCreateStep('selectUsers');
                      }}
                      style={styles.modalOption}
                    />
                    <Button
                      title={i18n.t('general.cancel')}
                      variant="outline"
                      onPress={() => setShowCreateModal(false)}
                      style={styles.modalOption}
                    />
                  </>
                ) : (
                  <>
                    <Text style={styles.modalTitle}>
                      {i18n.t('messagesScreen.addMembers')}
                    </Text>
                    <TextInput
                      style={styles.groupNameInput}
                      placeholder={i18n.t('messagesScreen.namePlaceholder')}
                      value={newGroupName}
                      onChangeText={setNewGroupName}
                      placeholderTextColor={COLORS.neutral[400]}
                    />
                    <ScrollView style={{ maxHeight: 200 }}>
                      {allUsers.map((u) => (
                        <TouchableOpacity
                          key={u.username}
                          style={[
                            styles.userSelectItem,
                            selectedMembers.includes(u.username) &&
                              styles.userSelectItemSelected,
                          ]}
                          onPress={() => {
                            setSelectedMembers((prev) =>
                              prev.includes(u.username)
                                ? prev.filter((m) => m !== u.username)
                                : [...prev, u.username],
                            );
                          }}
                        >
                          <Avatar
                            source={u.avatar}
                            name={u.fullName}
                            size="sm"
                          />
                          <Text
                            style={[
                              styles.userSelectText,
                              selectedMembers.includes(u.username) &&
                                styles.userSelectTextSelected,
                            ]}
                          >
                            {u.fullName}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    <Button
                      title={i18n.t('messagesScreen.create')}
                      onPress={createGroupChat}
                      style={styles.modalOption}
                    />
                    <Button
                      title={i18n.t('messagesScreen.back')}
                      variant="outline"
                      onPress={() => {
                        setCreateStep('choose');
                        setSelectedMembers([]);
                      }}
                      style={styles.modalOption}
                    />
                  </>
                )}
              </View>
            </View>
          </Modal>
        ) : (
          <Modal
            visible={showCreateModal}
            animationType="slide"
            transparent
            onRequestClose={() => {
              setShowCreateModal(false);
              setCreateStep('choose');
              setCreateType(null);
            }}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                {createStep === 'choose' ? (
                  <>
                    <Text style={styles.modalTitle}>
                      {i18n.t('messagesScreen.startNew')}
                    </Text>
                    <Button
                      title={i18n.t('messagesScreen.privateMessage')}
                      onPress={() => {
                        setShowCreateModal(false);
                        setAutoSearch(true);
                      }}
                    />
                    <Button
                      title={i18n.t('messagesScreen.group')}
                      onPress={() => {
                        setCreateType('group');
                        setCreateStep('selectUsers');
                      }}
                      style={styles.modalOption}
                    />
                    <Button
                      title={i18n.t('messagesScreen.channel')}
                      onPress={() => {
                        setCreateType('channel');
                        setCreateStep('selectUsers');
                      }}
                      style={styles.modalOption}
                    />
                    <Button
                      title={i18n.t('general.cancel')}
                      variant="outline"
                      onPress={() => setShowCreateModal(false)}
                      style={styles.modalOption}
                    />
                  </>
                ) : (
                  <>
                    <Text style={styles.modalTitle}>
                      {i18n.t('messagesScreen.addMembers')}
                    </Text>
                    <TextInput
                      style={styles.groupNameInput}
                      placeholder={i18n.t('messagesScreen.namePlaceholder')}
                      value={newGroupName}
                      onChangeText={setNewGroupName}
                      placeholderTextColor={COLORS.neutral[400]}
                    />
                    <ScrollView style={{ maxHeight: 200 }}>
                      {allUsers.map((u) => (
                        <TouchableOpacity
                          key={u.username}
                          style={[
                            styles.userSelectItem,
                            selectedMembers.includes(u.username) &&
                              styles.userSelectItemSelected,
                          ]}
                          onPress={() => {
                            setSelectedMembers((prev) =>
                              prev.includes(u.username)
                                ? prev.filter((m) => m !== u.username)
                                : [...prev, u.username],
                            );
                          }}
                        >
                          <Avatar
                            source={u.avatar}
                            name={u.fullName}
                            size="sm"
                          />
                          <Text
                            style={[
                              styles.userSelectText,
                              selectedMembers.includes(u.username) &&
                                styles.userSelectTextSelected,
                            ]}
                          >
                            {u.fullName}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    <Button
                      title={i18n.t('messagesScreen.create')}
                      onPress={createGroupChat}
                      style={styles.modalOption}
                    />
                    <Button
                      title={i18n.t('messagesScreen.back')}
                      variant="outline"
                      onPress={() => {
                        setCreateStep('choose');
                        setSelectedMembers([]);
                      }}
                      style={styles.modalOption}
                    />
                  </>
                )}
              </View>
            </View>
          </Modal>
        )}
      </SafeAreaView>
    );
  }

  const currentChatName =
    selectedChatType === 'direct'
      ? chatUser?.fullName || selectedChat
      : groupChat?.name || i18n.t('messagesScreen.groupChat');

  const selectedGroup =
    groupChat || groupChats.find((g) => g.id === selectedChat);
  const currentChatSubtitle =
    selectedChatType === 'direct'
      ? isTyping
        ? i18n.t('messagesScreen.typing')
        : chatUser?.isOnline
          ? i18n.t('messagesScreen.online')
          : i18n.t('messagesScreen.offline')
      : selectedGroup && Array.isArray(selectedGroup.members)
        ? i18n.t('messagesScreen.membersCount', {
            count: selectedGroup.members.length,
          })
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
          <TouchableOpacity
            style={styles.chatUserDetails}
            onPress={() => chatUser && handleUserPress(chatUser)}
            activeOpacity={0.7}
          >
            <Text style={styles.chatUserName}>{currentChatName}</Text>
            <Text style={styles.chatUserStatus}>{currentChatSubtitle}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.chatActions}>
          <TouchableOpacity
            style={styles.chatActionButton}
            onPress={() => {
              setShowPinned((p) => !p);
              setShowStarred(false);
            }}
            activeOpacity={0.7}
          >
            <Pin
              size={20}
              color={showPinned ? COLORS.primary[500] : COLORS.neutral[600]}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.chatActionButton}
            onPress={() => {
              setShowStarred((s) => !s);
              setShowPinned(false);
            }}
            activeOpacity={0.7}
          >
            <Star
              size={20}
              color={showStarred ? COLORS.warning : COLORS.neutral[600]}
              fill={showStarred ? COLORS.warning : 'none'}
            />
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
          data={messages
            .filter((m) => (showPinned ? m.pinned : true))
            .filter((m) => (showStarred ? m.starred : true))}
          renderItem={({ item, index }) => {
            const isOwnMessage = item.senderId === currentUser?.username;
            const isSystemMessage = item.type === 'system';
            const prevMessage = index > 0 ? messages[index - 1] : null;
            const nextMessage =
              index < messages.length - 1 ? messages[index + 1] : null;

            const showAvatar =
              !isOwnMessage &&
              !isSystemMessage &&
              (!nextMessage || nextMessage.senderId !== item.senderId);
            const showName =
              !isOwnMessage &&
              !isSystemMessage &&
              (!prevMessage || prevMessage.senderId !== item.senderId) &&
              selectedChatType === 'group';
              const showTime =
                !nextMessage ||
                nextMessage.senderId !== item.senderId ||
                new Date(nextMessage.timestamp).getTime() -
                  new Date(item.timestamp).getTime() >
                  300000;

            return (
              <MessageBubble
                message={item}
                isOwnMessage={isOwnMessage}
                showAvatar={showAvatar}
                showName={showName}
                showTime={showTime}
                onLongPress={() => handleMessageLongPress(item)}
                onPress={() => handleMessagePress(item)}
              />
            );
          }}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
          onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            <View style={styles.emptyMessagesContainer}>
              <MessageIcon size={48} color={COLORS.neutral[400]} />
              <Text style={styles.emptyMessagesText}>
                {selectedChatType === 'direct'
                  ? i18n.t('messagesScreen.startDirect')
                  : i18n.t('messagesScreen.welcomeGroup')}
              </Text>
              <Text style={styles.emptyMessagesSubtext}>
                {selectedChatType === 'direct'
                  ? i18n.t('messagesScreen.sendPrompt', {
                      name: currentChatName,
                    })
                  : i18n.t('messagesScreen.groupPrompt')}
              </Text>
            </View>
          }
        />

        <View style={styles.messageInputContainer}>
          <TextInput
            style={styles.messageInput}
            value={messageText}
            onChangeText={handleTyping}
            placeholder={
              selectedChatType === 'direct'
                ? i18n.t('messagesScreen.placeholderDirect')
                : i18n.t('messagesScreen.placeholderGroup')
            }
            placeholderTextColor={COLORS.neutral[400]}
            multiline
            maxLength={500}
          />
          {attachment && (
            <TouchableOpacity
              onPress={() => setAttachment(null)}
              style={styles.attachmentPreview}
            >
              <Text numberOfLines={1} style={styles.attachmentText}>
                {attachment.name}
              </Text>
            </TouchableOpacity>
          )}
          <View style={styles.attachWrapper}>
            <TouchableOpacity
              style={styles.attachButton}
              onPress={() => setShowAttachmentMenu(!showAttachmentMenu)}
              activeOpacity={0.7}
            >
              <Paperclip size={20} color={COLORS.neutral[600]} />
            </TouchableOpacity>
            {showAttachmentMenu && (
              <View style={styles.attachMenu}>
                <TouchableOpacity
                  style={styles.attachMenuItem}
                  onPress={async () => {
                    const res = await DocumentPicker.getDocumentAsync({});
                    if (!res.canceled && res.assets?.length) {
                      const file = res.assets[0];
                      setAttachment({
                        uri: file.uri,
                        name: file.name || 'file',
                      });
                    }
                    setShowAttachmentMenu(false);
                  }}
                >
                  <Text style={styles.attachMenuItemText}>
                    {i18n.t('messagesScreen.pickDocument')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.attachMenuItem}
                  onPress={shareCurrentLocation}
                >
                  <Text style={styles.attachMenuItemText}>Share Location</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.attachMenuItem}
                  onPress={shareContactCard}
                >
                  <Text style={styles.attachMenuItemText}>Share Contact</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
          <TouchableOpacity
            style={[
              styles.recordButton,
              isRecording && styles.recordButtonActive,
            ]}
            onPress={isRecording ? stopRecording : startRecording}
            activeOpacity={0.7}
          >
            <Mic size={20} color={COLORS.white} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.sendButton,
              !messageText.trim() && styles.sendButtonDisabled,
            ]}
            onPress={sendMessage}
            disabled={!messageText.trim() && !attachment}
            activeOpacity={0.7}
          >
            <Send
              size={20}
              color={
                messageText.trim() || attachment
                  ? COLORS.white
                  : COLORS.neutral[400]
              }
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
      <Modal visible={showReactionPicker} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowReactionPicker(false)}
        >
          <View style={styles.reactionPicker}>
            {REACTIONS.map((r) => (
              <TouchableOpacity
                key={r}
                onPress={() => addReaction(r)}
                style={styles.reactionOption}
              >
                <Text style={styles.reactionOptionText}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showThreadModal}
        animationType="slide"
        onRequestClose={() => setShowThreadModal(false)}
      >
        <SafeAreaView style={styles.threadContainer}>
          <View style={styles.threadHeader}>
            <TouchableOpacity onPress={() => setShowThreadModal(false)}>
              <ArrowLeft size={20} color={COLORS.neutral[900]} />
            </TouchableOpacity>
            <Text style={styles.threadTitle}>{threadRoot?.senderName}</Text>
          </View>
          <FlatList
            data={threadMessages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <MessageBubble
                message={item}
                isOwnMessage={item.sender === currentUser?.username}
                showAvatar
                showName
                showTime
              />
            )}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

// Helper function to format chat time
function formatChatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffInDays = Math.floor(
    (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffInDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else if (diffInDays === 1) {
    return i18n.t('general.yesterday');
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
  archivedChat: {
    opacity: 0.5,
  },
  selectedChatItem: {
    backgroundColor: COLORS.primary[50],
    borderWidth: 1,
    borderColor: COLORS.primary[100],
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
  recordButton: {
    backgroundColor: COLORS.primary[500],
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  recordButtonActive: {
    backgroundColor: COLORS.error,
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.neutral[200],
  },
  attachWrapper: {
    position: 'relative',
    marginRight: SPACING.sm,
  },
  attachButton: {
    padding: SPACING.sm,
  },
  attachMenu: {
    position: 'absolute',
    bottom: 50,
    right: 0,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    width: 160,
    ...SHADOWS.md,
    zIndex: 20,
  },
  attachMenuItem: {
    paddingVertical: SPACING.sm,
  },
  attachMenuItemText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  attachmentPreview: {
    maxWidth: 100,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.xs,
    paddingVertical: SPACING.xs,
    marginRight: SPACING.xs,
  },
  attachmentText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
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
  createGroupButton: {
    position: 'absolute',
    bottom: SPACING.lg,
    right: SPACING.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary[500],
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  chatFilters: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
  },
  filterButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.neutral[200],
    marginRight: SPACING.sm,
  },
  activeFilter: {
    backgroundColor: COLORS.primary[500],
  },
  filterText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[700],
  },
  activeFilterText: {
    color: COLORS.white,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    width: 300,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  modalOption: {
    marginTop: SPACING.sm,
  },
  groupNameInput: {
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    marginBottom: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
  },
  userSelectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  userSelectItemSelected: {
    backgroundColor: COLORS.primary[50],
  },
  userSelectText: {
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
  },
  userSelectTextSelected: {
    color: COLORS.black,
  },
  reactionPicker: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  reactionOption: {
    marginHorizontal: SPACING.xs,
  },
  reactionOptionText: {
    fontSize: 24,
  },
  threadContainer: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  threadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
  },
  threadTitle: {
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
  },
});
