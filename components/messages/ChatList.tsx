import React from 'react';
import {
  FlatList,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Users, Star, Pin, Mail, Archive, Trash2 } from 'lucide-react-native';
import Avatar from '@/components/ui/Avatar';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { formatChatTime } from '@/utils/messageUtils';
import i18n from '@/i18n';

export interface ChatListItem {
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
  starred?: boolean;
  pinned?: boolean;
}

interface ChatListProps {
  chats: ChatListItem[];
  selectedId?: string | null;
  currentUsername?: string;
  onSelect: (id: string, type: ChatListItem['type']) => void;
  onLongPress?: (item: ChatListItem) => void;
  onAction?: (
    id: string,
    action: 'star' | 'pin' | 'unread' | 'archive' | 'delete'
  ) => void;
}

export default function ChatList({
  chats,
  selectedId,
  currentUsername,
  onSelect,
  onLongPress,
  onAction,
}: ChatListProps) {
  const renderLeftActions = (item: ChatListItem) => (
    <View style={styles.leftActions}>
      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: COLORS.warning }]}
        onPress={() => onAction?.(item.id, 'star')}
      >
        <Star size={18} color={COLORS.white} />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: COLORS.primary[500] }]}
        onPress={() => onAction?.(item.id, 'pin')}
      >
        <Pin size={18} color={COLORS.white} />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: COLORS.neutral[500] }]}
        onPress={() => onAction?.(item.id, 'unread')}
      >
        <Mail size={18} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  );

  const renderRightActions = (item: ChatListItem) => (
    <View style={styles.rightActions}>
      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: COLORS.neutral[500] }]}
        onPress={() => onAction?.(item.id, 'archive')}
      >
        <Archive size={18} color={COLORS.white} />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: COLORS.error }]}
        onPress={() => onAction?.(item.id, 'delete')}
      >
        <Trash2 size={18} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  );
  const renderItem = ({ item }: { item: ChatListItem }) => {
    const isSelected = selectedId === item.id;
    const isUnread = item.unreadCount > 0;

    return (
      <Swipeable
        renderLeftActions={() => renderLeftActions(item)}
        renderRightActions={() => renderRightActions(item)}
      >
        <TouchableOpacity
          style={[styles.chatItem, isSelected && styles.selectedChatItem]}
          onPress={() => onSelect(item.id, item.type)}
          onLongPress={() => onLongPress?.(item)}
          activeOpacity={0.7}
        >
          <View style={styles.chatItemLeft}>
            {item.type === 'group' || item.type === 'channel' ? (
              <View style={styles.groupAvatarContainer}>
                <Users size={24} color={COLORS.primary[500]} />
              </View>
            ) : (
              <Avatar
                source={item.avatar}
                name={item.name}
                size="md"
                showOnlineStatus
                isOnline={item.isOnline}
              />
            )}
          </View>
          <View style={styles.chatItemInfo}>
            <View style={styles.chatItemHeader}>
              <Text
                style={[styles.chatItemName, isUnread && styles.unreadChatName]}
              >
                {item.name}
              </Text>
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
                  isUnread && styles.unreadLastMessage,
                ]}
                numberOfLines={1}
              >
                {item.lastMessage.sender === currentUsername ? 'You: ' : ''}
                {item.lastMessage.text}
              </Text>
            ) : (
              <Text style={styles.chatItemNoMessage}>No messages yet</Text>
            )}
          </View>
          {isUnread && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>
                {item.unreadCount > 99 ? '99+' : item.unreadCount.toString()}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </Swipeable>
    );
  };

  return (
    <FlatList
      data={chats}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      ListEmptyComponent={() => (
        <Text style={styles.emptyText} testID="empty-text">
          {i18n.t('messagesScreen.noConversations')}
        </Text>
      )}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    padding: SPACING.md,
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
    borderColor: COLORS.primary[100],
  },
  chatItemLeft: {
    marginRight: SPACING.sm,
  },
  groupAvatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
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
  leftActions: {
    flexDirection: 'row',
  },
  rightActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    width: 48,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: SPACING.lg,
    color: COLORS.neutral[400],
    fontFamily: 'Inter-Regular',
  },
});
