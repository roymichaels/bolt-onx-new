import React, { useState } from 'react';
import { View, FlatList, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { MessageCircle, Send, X } from 'lucide-react-native';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { Text } from '@/components/atoms/Text/Text';
import MessageBubble from '@/components/ui/MessageBubble';
import { useMessages } from '@/hooks/useMessages';
import { AuthService } from '@/services/auth';

interface ChatWidgetProps {
  usernames: string[];
}

export default function ChatWidget({ usernames }: ChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');
  const { messages, sendMessage } = useMessages(selected || undefined);

  const handleSend = async () => {
    const ok = await sendMessage(messageText);
    if (ok) setMessageText('');
  };

  if (!open) {
    return (
      <TouchableOpacity style={styles.fab} onPress={() => setOpen(true)} activeOpacity={0.7}>
        <MessageCircle size={24} color={COLORS.white} />
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="label" weight="medium" style={styles.headerTitle}>
          {selected ? `Chat with ${selected}` : 'Select representative'}
        </Text>
        <TouchableOpacity onPress={() => setOpen(false)} style={styles.close} activeOpacity={0.7}>
          <X size={16} color={COLORS.neutral[600]} />
        </TouchableOpacity>
      </View>
      {!selected ? (
        <FlatList
          data={usernames}
          keyExtractor={(item) => item}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.repItem} onPress={() => setSelected(item)} activeOpacity={0.7}>
              <Text variant="body" weight="medium">{item}</Text>
            </TouchableOpacity>
          )}
        />
      ) : (
        <>
          <FlatList
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <MessageBubble
                message={item}
                isOwnMessage={item.sender === AuthService.getCurrentUser()?.username}
                showAvatar={false}
                showTime
              />
            )}
            contentContainerStyle={styles.messages}
          />
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={messageText}
              onChangeText={setMessageText}
              placeholder="Type a message..."
              placeholderTextColor={COLORS.neutral[400]}
            />
            <TouchableOpacity
              style={[styles.sendButton, !messageText.trim() && styles.sendButtonDisabled]}
              onPress={handleSend}
              disabled={!messageText.trim()}
              activeOpacity={0.7}
            >
              <Send size={16} color={messageText.trim() ? COLORS.white : COLORS.neutral[400]} />
            </TouchableOpacity>
          </View>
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
    backgroundColor: COLORS.primary[500],
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
  },
  container: {
    position: 'absolute',
    bottom: SPACING.xl,
    right: SPACING.xl,
    width: 300,
    maxHeight: 400,
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    ...SHADOWS.md,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    backgroundColor: COLORS.neutral[50],
  },
  headerTitle: {
    flex: 1,
    color: COLORS.neutral[800],
  },
  close: {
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
    backgroundColor: COLORS.primary[500],
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: COLORS.neutral[200],
  },
});
