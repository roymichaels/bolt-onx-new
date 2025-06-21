import React, { useState, useRef } from 'react';
import {
  View,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MessageBubble from '@/components/messages/MessageBubble';
import Composer from '@/components/messages/Composer';
import ReactionPicker from '@/components/messages/ReactionPicker';
import ChatList, { ChatListItem } from '@/components/messages/ChatList';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import type { Message } from '@/types';

interface ChatViewProps {
  messages: Message[];
  currentUser?: string | null;
  selectedChatType: 'direct' | 'group' | 'channel';
  onSendMessage: (text: string) => void;
  onAddReaction: (id: string, emoji: string) => void;
  onForwardMessage: (chatId: string, message: Message) => void;
  chats: ChatListItem[];
  onBack: () => void;
  title?: string;
}

export default function ChatView({
  messages,
  currentUser,
  selectedChatType,
  onSendMessage,
  onAddReaction,
  onForwardMessage,
  chats,
  onBack,
  title,
}: ChatViewProps) {
  const [text, setText] = useState('');
  const listRef = useRef<FlatList>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<string | null>(null);
  const [forwardModalVisible, setForwardModalVisible] = useState(false);
  const [messageToForward, setMessageToForward] = useState<Message | null>(null);

  const handleLongPress = (id: string) => {
    setSelectedMessage(id);
    setPickerVisible(true);
  };

  const handleSelectReaction = (emoji: string) => {
    if (selectedMessage) {
      onAddReaction(selectedMessage, emoji);
    }
    setPickerVisible(false);
    setSelectedMessage(null);
  };

  const handleForwardPress = () => {
    if (selectedMessage) {
      const msg = messages.find((m) => m.id === selectedMessage);
      if (msg) {
        setMessageToForward(msg);
        setForwardModalVisible(true);
      }
    }
    setPickerVisible(false);
    setSelectedMessage(null);
  };

  const handleSelectChat = (chatId: string) => {
    if (messageToForward) {
      const forwarded: Message = {
        ...messageToForward,
        id: `${messageToForward.id}-fw-${Date.now()}`,
        senderId: currentUser || '',
        senderName: currentUser || '',
        isForwarded: true,
        forwardedFrom: messageToForward.senderName || messageToForward.senderId,
        timestamp: new Date().toISOString(),
        chatId,
      };
      onForwardMessage(chatId, forwarded);
      setMessageToForward(null);
      setForwardModalVisible(false);
    }
  };

  const handleSend = () => {
    onSendMessage(text);
    setText('');
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <ArrowLeft size={24} color={COLORS.neutral[600]} onPress={onBack} />
        <Text style={styles.title}>{title}</Text>
      </View>
      <KeyboardAvoidingView
        style={styles.chatContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          renderItem={({ item, index }) => {
            const prev = index > 0 ? messages[index - 1] : null;
            const next = index < messages.length - 1 ? messages[index + 1] : null;
            const isOwn = item.senderId === currentUser;
            const showAvatar = !isOwn && (!next || next.senderId !== item.senderId);
            const showName =
              !isOwn && (!prev || prev.senderId !== item.senderId) && selectedChatType === 'group';
            const showTime =
              !next ||
              next.senderId !== item.senderId ||
              new Date(next.timestamp).getTime() - new Date(item.timestamp).getTime() > 300000;
            return (
              <MessageBubble
                message={item}
                isOwnMessage={isOwn}
                showAvatar={showAvatar}
                showName={showName}
                showTime={showTime}
                onLongPress={() => handleLongPress(item.id)}
              />
            );
          }}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
        />
        <Composer text={text} onChangeText={setText} onSend={handleSend} onToggleRecord={() => {}}
          isRecording={false}
          onPickDocument={() => {}}
          onShareLocation={() => {}}
          onShareContact={() => {}}
          onRemoveAttachment={() => {}}
          showAttachmentMenu={false}
          toggleAttachmentMenu={() => {}}
        />
        <ReactionPicker
          visible={pickerVisible}
          reactions={['👍', '❤️', '😂', '😮', '🎉', '😢']}
          onSelect={handleSelectReaction}
          onClose={() => setPickerVisible(false)}
          onForward={handleForwardPress}
        />
        <Modal visible={forwardModalVisible} animationType="slide">
          <SafeAreaView style={styles.forwardModal}>
            <ChatList chats={chats} onSelect={(id) => handleSelectChat(id)} />
            <TouchableOpacity
              onPress={() => setForwardModalVisible(false)}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </Modal>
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  title: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[900],
    marginLeft: SPACING.sm,
  },
  chatContainer: {
    flex: 1,
  },
  messagesList: {
    padding: SPACING.md,
  },
  forwardModal: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  cancelButton: {
    padding: SPACING.md,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.primary[500],
  },
});
