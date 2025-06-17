import React, { useState, useRef } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { useStories } from '@/hooks/useStories';
import { useGlobalState } from '@/hooks/useGlobalState';

interface CreateStoryModalProps {
  visible: boolean;
  onClose: () => void;
  onStoryCreated?: () => void;
}

export default function CreateStoryModal({ visible, onClose, onStoryCreated }: CreateStoryModalProps) {
  const { createStory } = useStories();
  const { currentUser } = useGlobalState();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isMounted = useRef(true);

  const handleSubmit = async () => {
    if (!text.trim() || !currentUser || submitting) return;
    setSubmitting(true);
    await createStory(text.trim());
    if (isMounted.current) {
      setText('');
      setSubmitting(false);
      onClose();
      onStoryCreated?.();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>Create Story</Text>
          <TextInput
            style={styles.input}
            placeholder="Say something..."
            value={text}
            onChangeText={setText}
            multiline
          />
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.postButton} onPress={handleSubmit} disabled={submitting}>
              <Text style={styles.postText}>Post</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: COLORS.neutral[50],
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    width: '90%',
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    marginBottom: SPACING.md,
    color: COLORS.neutral[600],
  },
  input: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.neutral[100],
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  cancelButton: {
    marginRight: SPACING.md,
  },
  cancelText: {
    color: COLORS.error,
    fontSize: FONT_SIZES.md,
  },
  postButton: {
    backgroundColor: COLORS.primary[500],
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
  },
  postText: {
    color: '#fff',
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
  },
});
