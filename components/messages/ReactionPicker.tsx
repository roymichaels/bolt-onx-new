import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  TextInput,
  Keyboard,
} from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';

interface ReactionPickerProps {
  visible: boolean;
  reactions: string[];
  onSelect: (emoji: string) => void;
  onClose: () => void;
  onForward?: () => void;
}

export default function ReactionPicker({ visible, reactions, onSelect, onClose, onForward }: ReactionPickerProps) {
  const inputRef = useRef<TextInput>(null);
  const [value, setValue] = useState('');

  useEffect(() => {
    if (visible) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setValue('');
    }
  }, [visible]);

  const handleChange = (text: string) => {
    if (text) {
      const emoji = text[text.length - 1];
      setValue('');
      Keyboard.dismiss();
      onSelect(emoji);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.picker}>
          {reactions.map((r) => (
            <TouchableOpacity key={r} onPress={() => onSelect(r)} style={styles.option}>
              <Text style={styles.optionText}>{r}</Text>
            </TouchableOpacity>
          ))}
          <View style={styles.optionsRow}>
            {reactions.map(r => (
              <TouchableOpacity key={r} onPress={() => onSelect(r)} style={styles.option}>
                <Text style={styles.optionText}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={handleChange}
            style={styles.input}
            placeholder="💬"
            autoFocus
          />
        </View>
        {onForward && (
          <TouchableOpacity onPress={onForward} style={styles.forwardButton}>
            <Text style={styles.forwardText}>Forward</Text>
          </TouchableOpacity>
        )}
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
    backgroundColor: COLORS.white,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    width: '80%',
    alignItems: 'center',
  },
  optionsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  option: {
    marginHorizontal: SPACING.xs,
  },
  optionText: {
    fontSize: 24,
  },
  forwardButton: {
    marginTop: SPACING.sm,
    backgroundColor: COLORS.primary[500],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
  },
  forwardText: {
    color: COLORS.white,
    fontSize: 14,
  },
  input: {
    fontSize: 24,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    width: '100%',
    textAlign: 'center',
  },
});

