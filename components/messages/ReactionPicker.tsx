import React from 'react';
import { Modal, TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';

interface ReactionPickerProps {
  visible: boolean;
  reactions: string[];
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

export default function ReactionPicker({ visible, reactions, onSelect, onClose }: ReactionPickerProps) {
  return (
    <Modal visible={visible} transparent animationType="fade">
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.picker}>
          {reactions.map(r => (
            <TouchableOpacity key={r} onPress={() => onSelect(r)} style={styles.option}>
              <Text style={styles.optionText}>{r}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </TouchableOpacity>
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
  picker: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
  },
  option: {
    marginHorizontal: SPACING.xs,
  },
  optionText: {
    fontSize: 24,
  },
});

