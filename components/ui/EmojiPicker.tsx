import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  FlatList, 
  SafeAreaView 
} from 'react-native';
import { X } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';

interface EmojiPickerProps {
  visible: boolean;
  onClose: () => void;
  onEmojiSelected: (emoji: string) => void;
}

// Common emojis grouped by category
const EMOJIS = {
  smileys: ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙'],
  people: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '👍', '👎'],
  nature: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆'],
  food: ['🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑'],
  activities: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓', '🏸', '🏒', '🏑', '🥍', '🏏', '🪃', '🥅', '⛳'],
  travel: ['🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🛵', '🏍️', '🛺', '🚲', '🛴', '🛹'],
  symbols: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❤️‍🔥', '❤️‍🩹', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝'],
  cannabis: ['🌿', '🍃', '🌱', '🌴', '🌵', '🌲', '🌳', '🍁', '🍂', '🍄', '💨', '🔥', '💊', '💉', '🧪', '🧬', '🔬', '🔭', '📡', '🧠'],
};

export default function EmojiPicker({ visible, onClose, onEmojiSelected }: EmojiPickerProps) {
  const [activeCategory, setActiveCategory] = useState('smileys');
  
  const categories = [
    { id: 'smileys', name: 'Smileys', icon: '😀' },
    { id: 'people', name: 'People', icon: '👋' },
    { id: 'nature', name: 'Nature', icon: '🐶' },
    { id: 'food', name: 'Food', icon: '🍏' },
    { id: 'activities', name: 'Activities', icon: '⚽' },
    { id: 'travel', name: 'Travel', icon: '🚗' },
    { id: 'symbols', name: 'Symbols', icon: '❤️' },
    { id: 'cannabis', name: 'Plant', icon: '🌿' },
  ];

  const renderEmojiItem = ({ item }: { item: string }) => (
    <TouchableOpacity 
      style={styles.emojiItem} 
      onPress={() => onEmojiSelected(item)}
    >
      <Text style={styles.emoji}>{item}</Text>
    </TouchableOpacity>
  );

  const renderCategoryItem = ({ item }: { item: typeof categories[0] }) => (
    <TouchableOpacity 
      style={[
        styles.categoryItem,
        activeCategory === item.id && styles.activeCategoryItem
      ]} 
      onPress={() => setActiveCategory(item.id)}
    >
      <Text style={styles.categoryIcon}>{item.icon}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Emojis</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={COLORS.neutral[300]} />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={categories}
            renderItem={renderCategoryItem}
            keyExtractor={(item) => item.id}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoriesList}
          />
          
          <FlatList
            data={EMOJIS[activeCategory as keyof typeof EMOJIS]}
            renderItem={renderEmojiItem}
            keyExtractor={(item, index) => `${activeCategory}-${index}`}
            numColumns={8}
            style={styles.emojiList}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.lg,
    borderTopRightRadius: BORDER_RADIUS.lg,
    maxHeight: '50%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  title: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  closeButton: {
    padding: SPACING.xs,
  },
  categoriesList: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  categoryItem: {
    padding: SPACING.sm,
    marginHorizontal: SPACING.xs,
  },
  activeCategoryItem: {
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary[500],
  },
  categoryIcon: {
    fontSize: FONT_SIZES.xl,
  },
  emojiList: {
    padding: SPACING.sm,
  },
  emojiItem: {
    width: '12.5%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: FONT_SIZES.xl,
  },
});