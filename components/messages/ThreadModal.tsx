import React from 'react';
import { Modal, SafeAreaView, View, Text, TouchableOpacity, FlatList, StyleSheet } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import MessageBubble from './MessageBubble';
import { COLORS, SPACING, FONT_SIZES } from '@/utils/constants';
import { Message } from '@/types';

interface ThreadModalProps {
  visible: boolean;
  messages: Message[];
  threadRoot?: Message | null;
  currentUser?: string | null;
  onClose: () => void;
}

export default function ThreadModal({ visible, messages, threadRoot, currentUser, onClose }: ThreadModalProps) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <ArrowLeft size={20} color={COLORS.neutral[900]} />
          </TouchableOpacity>
          <Text style={styles.title}>{threadRoot?.senderName}</Text>
        </View>
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MessageBubble
              message={item}
              isOwnMessage={item.sender === currentUser}
              showAvatar
              showName
              showTime
            />
          )}
        />
      </SafeAreaView>
    </Modal>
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
    padding: SPACING.md,
  },
  title: {
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
  },
});

