import React, { useState, useEffect, useRef } from 'react';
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
  Trash2,
  Pencil,
  CornerUpLeft,
  Paperclip,
  Smile,
  ChevronLeft,
} from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { Text } from '@/components/atoms/Text/Text';
import MessageBubble from '@/components/messages/MessageBubble';
import ReplyBar from '@/components/messages/ReplyBar';
import { useMessages } from '@/hooks/useMessages';
import type { Message } from '@/types';
import { useAuth } from '@/hooks/useAuth';
import StickerPicker from '@/components/organisms/StickerPicker';
import { BusinessService } from '@/services/business/BusinessService';

interface ChatWidgetProps {
  businessId: string;
  ownerId: string;
  bottomOffset?: number;
}

export default function ChatWidget({
  businessId,
  ownerId,
  bottomOffset = 0,
}: ChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const { currentUser } = useAuth();
  const [usernames, setUsernames] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [attachment, setAttachment] = useState<{
    uri: string;
    type: 'image' | 'file';
  } | null>(null);
  const [replyTo, setReplyTo] = useState<{
    id: string;
    text: string;
    senderName?: string;
  } | null>(null);
  const [showStickers, setShowStickers] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    id: string;
    text: string;
    senderId: string;
  } | null>(null);
  const { messages, sendMessage, updateMessage, deleteMessage } = useMessages(
    selected || undefined
  );
  const listRef = useRef<FlatList<Message>>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    (async () => {
      const reps = await BusinessService.getChatRepresentatives(businessId);
      if (alive) {
        const list = reps.length > 0 ? reps : [ownerId];
        setUsernames(list);
        if (list.length === 1) {
          setSelected(list[0]);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [open, businessId, ownerId]);

  useEffect(() => {
    if (open && usernames.length === 1) {
      setSelected(usernames[0]);
    }
  }, [open, usernames]);

  const handleSend = async () => {
    if (editingId) {
      const ok = await updateMessage(editingId, messageText);
      if (ok) {
        setEditingId(null);
        setMessageText('');
      }
      return;
    }

    let ok = false;
    if (attachment) {
      ok = await sendMessage(attachment.uri, attachment.type, replyTo?.id);
    } else {
      ok = await sendMessage(messageText, 'text', replyTo?.id);
    }
    if (ok) {
      setMessageText('');
      setAttachment(null);
      setShowStickers(false);
      setReplyTo(null);
    }
  };

  const handleSelectSticker = async (uri: string) => {
    await sendMessage(uri, 'image', replyTo?.id);
    setShowStickers(false);
    setReplyTo(null);
  };

  const onMessageLongPress = (msg: {
    id: string;
    text: string;
    senderId: string;
  }) => {
    setActionMessage(msg);
    setEditingId(null);
  };

  const handleEdit = () => {
    if (actionMessage) {
      setEditingId(actionMessage.id);
      setMessageText(actionMessage.text);
      setActionMessage(null);
    }
  };

  const handleDelete = async () => {
    if (actionMessage) {
      await deleteMessage(actionMessage.id);
      setActionMessage(null);
    }
  };

  const jumpToMessage = (id: string) => {
    const index = messages.findIndex((m) => m.id === id);
    if (index >= 0) {
      listRef.current?.scrollToIndex({ index, animated: true });
    }
  };

  const handleReply = () => {
    if (actionMessage) {
      setReplyTo(actionMessage);
      setActionMessage(null);
    }
  };

  if (!open) {
    return (
      <TouchableOpacity
        style={[styles.fab, { bottom: SPACING.xl + bottomOffset }]}
        onPress={() => setOpen(true)}
        activeOpacity={0.7}
      >
        <BlurView
          intensity={30}
          tint="dark"
          style={[StyleSheet.absoluteFill, styles.fabOverlay]}
        />
        <LinearGradient
          colors={['#B99C5A', '#B99C5A']}
          style={[StyleSheet.absoluteFill, styles.fabOverlay]}
        />
        <MessageCircle size={24} color={COLORS.neutral[900]} />
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.container, { bottom: SPACING.xl + bottomOffset }]}>
      <View style={styles.header}>
        {selected && (
          <TouchableOpacity
            onPress={() => setSelected(null)}
            style={styles.back}
            activeOpacity={0.7}
          >
            <ChevronLeft size={16} color={COLORS.neutral[600]} />
          </TouchableOpacity>
        )}
        <Text variant="label" weight="medium" style={styles.headerTitle}>
          {selected ? `Chat with ${selected}` : 'Select representative'}
        </Text>
        <TouchableOpacity
          onPress={() => setOpen(false)}
          style={styles.close}
          activeOpacity={0.7}
        >
          <X size={16} color={COLORS.neutral[600]} />
        </TouchableOpacity>
      </View>
      {!selected ? (
        <FlatList
          data={usernames}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.repItem}
              onPress={() => setSelected(item)}
              activeOpacity={0.7}
            >
              <Text variant="body" weight="medium">
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      ) : (
        <>
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            renderItem={({ item }) => (
              <MessageBubble
                key={item.id}
                message={item}
                isOwnMessage={item.senderId === currentUser?.username}
                showAvatar={false}
                showTime
                onLongPress={() =>
                  onMessageLongPress({
                    id: item.id,
                    text: item.content,
                    senderId: item.senderId,
                  })
                }
              />
            )}
            renderItem={({ item }) => {
              const replyMsg = messages.find((m) => m.id === item.replyTo);
              return (
                <MessageBubble
                  key={item.id}
                  message={item}
                  isOwnMessage={item.senderId === currentUser?.username}
                  showAvatar={false}
                  showTime
                  replyToMessage={replyMsg}
                  onPreviewPress={() => replyMsg && jumpToMessage(replyMsg.id)}
                  onLongPress={() =>
                    onMessageLongPress({ id: item.id, text: item.content })
                  }
                />
              );
            }}
            contentContainerStyle={styles.messages}
          />
          {replyTo && (
            <ReplyBar
              message={{
                id: replyTo.id,
                senderId: '',
                receiverId: '',
                content: replyTo.text,
                type: 'text',
                timestamp: '',
                isRead: false,
                isDelivered: false,
                senderName: replyTo.senderName,
              }}
              onCancel={() => setReplyTo(null)}
            />
          )}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={messageText}
              onChangeText={setMessageText}
              placeholder="Type a message..."
              placeholderTextColor={COLORS.neutral[400]}
              selectionColor="#B99C5A"
            />
            {attachment && (
              <TouchableOpacity
                onPress={() => setAttachment(null)}
                style={styles.attachmentPreview}
              >
                <Text numberOfLines={1} style={styles.attachmentText}>
                  {attachment.uri.split('/').pop()}
                </Text>
              </TouchableOpacity>
            )}
            {editingId && (
              <TouchableOpacity
                onPress={() => {
                  setEditingId(null);
                  setMessageText('');
                }}
              >
                <X size={16} color={COLORS.neutral[400]} />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.attachButton}
              onPress={() => setShowStickers(!showStickers)}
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
                  setAttachment({ uri: res.assets[0].uri, type: 'image' });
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
                if (!res.canceled && res.assets && res.assets.length > 0) {
                  setAttachment({ uri: res.assets[0].uri, type: 'file' });
                }
              }}
            >
              <Paperclip size={16} color={COLORS.neutral[600]} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.sendButton,
                !messageText.trim() && !attachment && styles.sendButtonDisabled,
              ]}
              onPress={handleSend}
              disabled={!messageText.trim() && !attachment}
              activeOpacity={0.7}
            >
              <Send
                size={16}
                color={
                  messageText.trim() || attachment
                    ? COLORS.neutral[900]
                    : COLORS.neutral[400]
                }
              />
            </TouchableOpacity>
          </View>
          {showStickers && <StickerPicker onSelect={handleSelectSticker} />}
          {actionMessage && (
            <View style={styles.actionsMenu}>
              {actionMessage.senderId === currentUser?.username && (
                <TouchableOpacity
                  onPress={handleEdit}
                  style={styles.actionButton}
                >
                  <Pencil size={16} color={COLORS.neutral[600]} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleReply}
                style={styles.actionButton}
              >
                <CornerUpLeft size={16} color={COLORS.neutral[600]} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleEdit}
                style={styles.actionButton}
              >
                <Pencil size={16} color={COLORS.neutral[600]} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDelete}
                style={styles.actionButton}
              >
                <Trash2 size={16} color={COLORS.error} />
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: SPACING.xl,
    right: SPACING.xl,
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: '#B99C5A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    ...SHADOWS.md,
  },
  fabOverlay: {
    borderRadius: BORDER_RADIUS.full,
  },
  container: {
    position: 'absolute',
    bottom: SPACING.xl,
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    backgroundColor: COLORS.neutral[100],
  },
  headerTitle: {
    flex: 1,
    color: COLORS.neutral[800],
  },
  close: {
    padding: SPACING.xs,
  },
  back: {
    padding: SPACING.xs,
  },
  repItem: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  messages: {
    padding: SPACING.md,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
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
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[900],
    marginRight: SPACING.sm,
  },
  sendButton: {
    backgroundColor: '#B99C5A',
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.neutral[200],
  },
  attachButton: {
    padding: SPACING.xs,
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
  actionsMenu: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  actionButton: {
    marginLeft: SPACING.md,
  },
});
