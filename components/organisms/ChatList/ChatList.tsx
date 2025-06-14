import React from 'react';
import { FlatList, View, StyleSheet } from 'react-native';
import { Text } from '@/components/atoms/Text/Text';
import { UserInfo } from '@/components/molecules/UserInfo/UserInfo';
import { Touchable } from '@/components/atoms/Touchable/Touchable';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';
import { formatTimeAgo } from '@/utils/helpers';

interface ChatItem {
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

interface ChatListProps {
  chats: ChatItem[];
  onChatPress: (username: string) => void;
  currentUsername?: string;
}

export function ChatList({ chats, onChatPress, currentUsername }: ChatListProps) {
  const renderChatItem = ({ item }: { item: ChatItem }) => {
    const isUnread = item.unreadCount > 0;
    
    return (
      <Touchable onPress={() => onChatPress(item.username)} style={styles.chatItem}>
        <UserInfo
          username={item.username}
          fullName={item.fullName}
          avatar={item.avatar}
          isOnline={item.isOnline}
          showOnlineStatus
        />
        
        <View style={styles.chatMeta}>
          <View style={styles.messageInfo}>
            {item.lastMessage ? (
              <>
                <Text
                  variant="caption"
                  color={isUnread ? COLORS.neutral[800] : COLORS.neutral[600]}
                  weight={isUnread ? 'medium' : 'regular'}
                  numberOfLines={1}
                >
                  {item.lastMessage.sender === currentUsername ? 'You: ' : ''}
                  {item.lastMessage.text}
                </Text>
                <Text variant="label" color={COLORS.neutral[400]}>
                  {formatTimeAgo(new Date(item.lastMessage.timestamp).toISOString())}
                </Text>
              </>
            ) : (
              <Text variant="caption" color={COLORS.neutral[400]}>
                No messages yet
              </Text>
            )}
          </View>
          
          {isUnread && (
            <View style={styles.unreadBadge}>
              <Text variant="label" color={COLORS.white} weight="bold">
                {item.unreadCount > 99 ? '99+' : item.unreadCount.toString()}
              </Text>
            </View>
          )}
        </View>
      </Touchable>
    );
  };

  return (
    <FlatList
      data={chats}
      renderItem={renderChatItem}
      keyExtractor={(item) => item.username}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  chatItem: {
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.sm,
  },
  chatMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  messageInfo: {
    flex: 1,
  },
  unreadBadge: {
    backgroundColor: COLORS.primary[500],
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
});