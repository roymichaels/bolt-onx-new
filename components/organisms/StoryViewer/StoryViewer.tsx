import React from 'react';
import { View, Text, StyleSheet, Modal, Image, TouchableOpacity } from 'react-native';
import { X, Trash2 } from 'lucide-react-native';
import { COLORS, SPACING } from '@/utils/constants';
import { Story } from '@/types';
import Avatar from '@/components/ui/Avatar';

interface StoryViewerProps {
  visible: boolean;
  story: Story | null;
  onClose: () => void;
  onDelete?: (id: string) => void;
  canDelete?: boolean;
  userAvatar?: string;
  userName?: string;
}

export default function StoryViewer({ visible, story, onClose, onDelete, canDelete, userAvatar, userName }: StoryViewerProps) {
  if (!story) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.header}>
          <Avatar source={userAvatar} name={userName} size="sm" />
          <Text style={styles.username}>{userName}</Text>
          {canDelete && (
            <TouchableOpacity onPress={() => story && onDelete && onDelete(story.id)} style={styles.deleteButton}>
              <Trash2 size={20} color={COLORS.neutral[900]} />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={20} color={COLORS.neutral[900]} />
          </TouchableOpacity>
        </View>
        <View style={styles.content}>
          {story.mediaUrl ? (
            <Image source={{ uri: story.mediaUrl }} style={styles.image} resizeMode="contain" />
          ) : (
            <Text style={styles.text}>{story.content}</Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    position: 'absolute',
    top: SPACING.xl,
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  username: {
    color: COLORS.neutral[900],
    marginLeft: SPACING.sm,
    fontSize: 16,
  },
  deleteButton: {
    marginLeft: 'auto',
    marginRight: SPACING.sm,
  },
  closeButton: {
    
  },
  content: {
    width: '90%',
    height: '70%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  text: {
    color: COLORS.neutral[900],
    fontSize: 24,
    textAlign: 'center',
  },
});
