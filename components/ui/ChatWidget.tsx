// components/ui/ChatWidget.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  FlatList,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import {
  MessageCircle,
  Send,
  X,
  Plus,
  Paperclip,
  Smile,
} from 'lucide-react-native';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { Text } from '@/components/atoms/Text/Text';
import MessageBubble from '@/components/messages/MessageBubble';
import StickerPicker from '@/components/organisms/StickerPicker';
import { useMessages } from '@/hooks/useMessages';
import { useGlobalState } from '@/hooks/useGlobalState';
import { BusinessService } from '@/services/business/BusinessService';
import type { Message as MessageType } from '@/types';

interface ChatWidgetProps {
  businessId: string;
  ownerId: string;
  bottomOffset?: number;
  onCreatePress?: () => void;
}

export default function ChatWidget({
  businessId,
  ownerId,
  bottomOffset = 0,
  onCreatePress,
}: ChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const { currentUser } = useGlobalState();
  const isOwner = currentUser?.username === ownerId;
  const [chatReps, setChatReps] = useState<string[]>([]);
  const [selected, setSelected] = useState(ownerId);
  const [messageText, setMessageText] = useState('');
  const [attachmentUri, setAttachmentUri] = useState<string | null>(null);
  const [showStickers, setShowStickers] = useState(false);

  useEffect(() => {
    BusinessService.getChatRepresentatives(businessId).then((reps) => {
      setChatReps(reps);
    });
  }, [businessId]);

  const isVendor = chatReps.includes(currentUser?.username || '');
  const canCreate = isOwner || isVendor;

  // Assumes useMessages(selected) returns { messages, sendMessage(content: string): Promise<boolean> }
  const { messages, sendMessage } = useMessages(selected);
  const listRef = useRef<FlatList<MessageType>>(null);

  const handleSend = async () => {
    const content = attachmentUri || messageText;
    if (!content.trim()) return;
    const ok = await sendMessage(content);
    if (ok) {
      setMessageText('');
      setAttachmentUri(null);
      setShowStickers(false);
    }
  };

  const renderItem = ({ item }: { item: MessageType }) => (
    <MessageBubble
      message={item}
      isOwnMessage={item.senderId === currentUser?.username}
      showAvatar={false}
      showTime
    />
  );

  // Show create button if user can manage products
  if (canCreate) {
    return (
      <TouchableOpacity
        style={[styles.fab, { bottom: SPACING.xl + bottomOffset }]}
        onPress={onCreatePress}
        activeOpacity={0.7}
      >
        <Plus size={24} color={COLORS.primary[500]} />
      </TouchableOpacity>
    );
  }

  // Closed FAB for chat
  if (!open) {
    return (
      <TouchableOpacity
        style={[styles.fab, { bottom: SPACING.xl + bottomOffset }]}
        onPress={() => {
          setSelected(ownerId);
          setOpen(true);
        }}
        activeOpacity={0.7}
      >
        <MessageCircle size={24} color={COLORS.neutral[900]} />
      </TouchableOpacity>
    );
  }

  // Open chat window
  return (
    <View style={[styles.container, { bottom: SPACING.xl + bottomOffset }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text variant="label" weight="medium" style={styles.headerTitle}>
          Chat with {selected}
        </Text>
        <TouchableOpacity onPress={() => setOpen(false)} style={styles.close}>
          <X size={16} color={COLORS.neutral[600]} />
        </TouchableOpacity>
      </View>

      {/* Messages list */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={renderItem}
        contentContainerStyle={styles.messages}
        onContentSizeChange={() =>
          listRef.current?.scrollToEnd({ animated: true })
        }
        onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
      />

      {/* Input & attachments */}
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={messageText}
          onChangeText={setMessageText}
          placeholder="Type a message..."
          placeholderTextColor={COLORS.neutral[400]}
          selectionColor="#B99C5A"
          returnKeyType="send"
          onSubmitEditing={handleSend}
        />

        {attachmentUri && (
          <TouchableOpacity
            onPress={() => setAttachmentUri(null)}
            style={styles.attachmentPreview}
          >
            <Text numberOfLines={1} style={styles.attachmentText}>
              {attachmentUri.split('/').pop()}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.attachButton}
          onPress={() => setShowStickers((v) => !v)}
        >
          <Smile size={16} color={COLORS.neutral[600]} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.attachButton}
          onPress={async () => {
            const res = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ImagePicker.MediaTypeOptions.Images,
            });
            if (!res.canceled && res.assets.length > 0) {
              setAttachmentUri(res.assets[0].uri);
            }
          }}
        >
          <Plus size={16} color={COLORS.neutral[600]} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.attachButton}
          onPress={async () => {
            const res = await DocumentPicker.getDocumentAsync({
              copyToCacheDirectory: false,
            });
            if (!res.canceled && 'uri' in res) {
              setAttachmentUri(res.uri);
            }
          }}
        >
          <Paperclip size={16} color={COLORS.neutral[600]} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.sendButton,
            !(messageText.trim() || attachmentUri) && styles.sendButtonDisabled,
          ]}
          onPress={handleSend}
          disabled={!(messageText.trim() || attachmentUri)}
          activeOpacity={0.7}
        >
          <Send
            size={16}
            color={
              messageText.trim() || attachmentUri
                ? COLORS.white
                : COLORS.neutral[400]
            }
          />
        </TouchableOpacity>
      </View>

      {/* Sticker picker */}
      {showStickers && (
        <StickerPicker
          onSelect={(uri) => {
            setAttachmentUri(uri);
            setShowStickers(false);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: SPACING.xl,
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.neutral[200],
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    ...SHADOWS.md,
  },
  container: {
    position: 'absolute',
    right: SPACING.xl,
    width: 300,
    maxHeight: 400,
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.md,
    overflow: 'hidden',
    zIndex: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  headerTitle: { flex: 1, color: COLORS.neutral[800] },
  close: { padding: SPACING.xs },
  messages: { padding: SPACING.md },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
    backgroundColor: COLORS.white,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    color: COLORS.neutral[900],
    marginRight: SPACING.sm,
  },
  attachButton: {
    padding: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  sendButton: {
    backgroundColor: COLORS.primary[500],
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: SPACING.sm,
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.neutral[200],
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
    fontSize: 10,
    color: COLORS.neutral[600],
  },
});
