import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Linking,
} from 'react-native';
import { Audio, Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import {
  Play,
  Pause,
  File as FileIcon,
  Pin,
  Star,
  MessageCircle,
  CheckCircle
} from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import Avatar from '@/components/ui/Avatar';

import type { Message } from '@/types';

interface MessageBubbleProps {
  message: Message;
  isOwnMessage: boolean;
  showAvatar?: boolean;
  showName?: boolean;
  showTime?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  replyToMessage?: Message;
  onPreviewPress?: () => void;
  repliesCount?: number;
  onThreadPress?: () => void;
  selected?: boolean;
}

export default function MessageBubble({
  message,
  isOwnMessage,
  showAvatar = true,
  showName = false,
  showTime = true,
  onPress,
  onLongPress,
  replyToMessage,
  onPreviewPress,
  repliesCount,
  onThreadPress,
  selected = false,
}: MessageBubbleProps) {
  const isSystemMessage = message.type === 'system';
  const isVoiceMessage = message.type === 'voice';
  const isVideoMessage = message.type === 'video';
  const isImageMessage = message.type === 'image';
  const isFileMessage = message.type === 'file';
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound]);

  const handlePlay = async () => {
    try {
      if (playing && sound) {
        await sound.stopAsync();
        await sound.unloadAsync();
        setPlaying(false);
        setSound(null);
        return;
      }
      const { sound: newSound } = await Audio.Sound.createAsync({
        uri: message.content,
      });
      setSound(newSound);
      setPlaying(true);
      newSound.setOnPlaybackStatusUpdate((status: AVPlaybackStatus) => {
        // Only stop when the sound has finished playing
        if (status.isLoaded && status.didJustFinish) {
          setPlaying(false);
          newSound.unloadAsync();
          setSound(null);
        }
      });
      await newSound.playAsync();
    } catch (err) {
      console.error('Failed to play sound', err);
    }
  };

  if (isSystemMessage) {
    return (
      <View style={styles.systemMessageContainer}>
        <Text style={styles.systemMessageText}>{message.content}</Text>
        <Text style={styles.systemMessageTime}>
          {formatMessageTime(message.timestamp)}
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.messageContainer,
        isOwnMessage && styles.ownMessageContainer,
        !showTime && styles.groupedMessage,
      ]}
    >
      {!isOwnMessage && showAvatar && (
        <Avatar
          source={undefined}
          name={message.senderName}
          size="sm"
          style={styles.messageAvatar}
        />
      )}
      {!isOwnMessage && !showAvatar && <View style={styles.avatarSpacer} />}

      <TouchableOpacity
        style={[
          styles.messageBubble,
          isOwnMessage && styles.ownMessageBubble,
          !showTime && styles.groupedBubble,
          selected && styles.selectedBubble,
        ]}
        onPress={onPress}
        onLongPress={onLongPress}
        activeOpacity={onPress ? 0.7 : 1}
      >
        {selected && (
          <CheckCircle
            size={16}
            color={isOwnMessage ? COLORS.white : COLORS.primary[500]}
            style={styles.selectedIcon}
          />
        )}
        {showName && (
          <Text style={styles.senderName}>{message.senderName}</Text>
        )}
        {message.isForwarded && message.forwardedFrom && (
          <Text style={styles.forwardedLabel}>
            Forwarded from {message.forwardedFrom}
          </Text>
        )}
        {replyToMessage && (
          <TouchableOpacity
            style={styles.replyPreview}
            onPress={onPreviewPress}
            activeOpacity={onPreviewPress ? 0.7 : 1}
          >
            <Text style={styles.replySender}>{replyToMessage.senderName}</Text>
            <Text style={styles.replyText} numberOfLines={1}>
              {replyToMessage.content}
            </Text>
          </TouchableOpacity>
        )}
        {isVoiceMessage ? (
          <TouchableOpacity onPress={handlePlay} style={styles.voiceButton}>
            {playing ? (
              <Pause
                size={20}
                color={isOwnMessage ? COLORS.white : COLORS.neutral[900]}
              />
            ) : (
              <Play
                size={20}
                color={isOwnMessage ? COLORS.white : COLORS.neutral[900]}
              />
            )}
          </TouchableOpacity>
        ) : isVideoMessage ? (
          <Video
            source={{ uri: message.content }}
            style={styles.video}
            useNativeControls
            resizeMode={ResizeMode.CONTAIN}
          />
        ) : isImageMessage ? (
          <Image source={{ uri: message.content }} style={styles.image} />
        ) : isFileMessage ? (
          <TouchableOpacity
            onPress={() => Linking.openURL(message.content)}
            style={styles.fileButton}
          >
            <FileIcon
              size={20}
              color={isOwnMessage ? COLORS.white : COLORS.neutral[900]}
            />
            <Text
              style={[
                styles.messageText,
                isOwnMessage && styles.ownMessageText,
              ]}
              numberOfLines={1}
            >
              {message.content.split('/').pop()}
            </Text>
          </TouchableOpacity>
        ) : (
          <Text
            style={[styles.messageText, isOwnMessage && styles.ownMessageText]}
          >
            {message.content}
          </Text>
        )}
        {showTime && (
          <View style={styles.messageFooter}>
            <Text
              style={[
                styles.messageTime,
                isOwnMessage && styles.ownMessageTime,
              ]}
            >
              {formatMessageTime(message.timestamp)}
            </Text>
            {message.isEdited && <Text style={styles.editedLabel}>edited</Text>}
            {message.pinned && (
              <Pin
                size={12}
                color={isOwnMessage ? COLORS.white : COLORS.neutral[500]}
                style={styles.statusIcon}
              />
            )}
            {message.starred && (
              <Star
                size={12}
                color={COLORS.warning}
                fill={COLORS.warning}
                style={styles.statusIcon}
              />
            )}
            {isOwnMessage && (
              <View style={styles.messageStatus}>
                <View
                  style={[
                    styles.checkMark,
                    message.isDelivered && styles.delivered,
                  ]}
                />
                <View
                  style={[
                    styles.checkMark,
                    styles.secondCheck,
                    message.isRead && styles.read,
                  ]}
                />
              </View>
            )}
          </View>
        )}
        {message.reactions && Object.keys(message.reactions).length > 0 && (
          <View style={styles.reactionsRow}>
            {Object.entries(message.reactions).map(([emoji, users]) => (
              <View key={emoji} style={styles.reaction}>
                <Text style={styles.reactionText}>
                  {emoji} {users.length}
                </Text>
              </View>
            ))}
          </View>
        )}
        {repliesCount && repliesCount > 0 && (
          <TouchableOpacity
            style={styles.threadIndicator}
            onPress={onThreadPress}
            disabled={!onThreadPress}
            activeOpacity={onThreadPress ? 0.7 : 1}
          >
            <MessageCircle
              size={12}
              color={isOwnMessage ? COLORS.white : COLORS.neutral[600]}
              style={styles.threadIcon}
            />
            <Text
              style={[
                styles.threadText,
                isOwnMessage && styles.ownThreadText,
              ]}
            >
              {repliesCount} {repliesCount === 1 ? 'reply' : 'replies'}
            </Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    </View>
  );
}

// Helper function to format message time
function formatMessageTime(timestamp: string | number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

  if (diffInHours < 24) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } else {
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
}

const styles = StyleSheet.create({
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
  systemMessageContainer: {
    alignItems: 'center',
    marginVertical: SPACING.sm,
  },
  systemMessageText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    fontStyle: 'italic',
  },
  systemMessageTime: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginTop: SPACING.xs,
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
    position: 'relative',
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
  image: {
    width: 160,
    height: 120,
    borderRadius: BORDER_RADIUS.md,
  },
  video: {
    width: 160,
    height: 160,
    borderRadius: BORDER_RADIUS.md,
  },
  fileButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  voiceButton: {
    padding: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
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
  editedLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    marginLeft: SPACING.xs,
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
  statusIcon: {
    marginLeft: SPACING.xs,
  },
    replyPreview: {
      borderLeftWidth: 2,
      borderLeftColor: COLORS.primary[100],
      paddingLeft: SPACING.xs,
      marginBottom: SPACING.xs,
    },
  replySender: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Medium',
    color: COLORS.primary[600],
  },
  replyText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.neutral[700],
  },
  reactionsRow: {
    flexDirection: 'row',
    marginTop: SPACING.xs,
    flexWrap: 'wrap',
  },
  reaction: {
    backgroundColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    marginRight: SPACING.xs,
  },
  reactionText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
  },
  forwardedLabel: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[500],
    fontStyle: 'italic',
    marginBottom: SPACING.xs,
  },
  threadIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  threadIcon: {
    marginRight: SPACING.xs,
  },
  threadText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  ownThreadText: {
    color: COLORS.white,
  },
  selectedBubble: {
    borderWidth: 2,
    borderColor: COLORS.primary[500],
  },
  selectedIcon: {
    position: 'absolute',
    top: -8,
    right: -8,
  },
});
