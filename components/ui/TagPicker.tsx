import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  FlatList, 
  TextInput 
} from 'react-native';
import { X, Hash, Plus } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, MOCK_INTERESTS } from '@/utils/constants';

interface TagPickerProps {
  visible: boolean;
  onClose: () => void;
  onTagsSelected: (tags: string[]) => void;
  selectedTags: string[];
}

export default function TagPicker({ 
  visible, 
  onClose, 
  onTagsSelected,
  selectedTags = []
}: TagPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [tags, setTags] = useState<string[]>(selectedTags);
  const [customTag, setCustomTag] = useState('');

  // Use MOCK_INTERESTS as suggested tags
  const suggestedTags = MOCK_INTERESTS.filter(tag => 
    !tags.includes(tag) && 
    (searchQuery ? tag.toLowerCase().includes(searchQuery.toLowerCase()) : true)
  );

  const handleAddTag = (tag: string) => {
    if (!tags.includes(tag)) {
      const newTags = [...tags, tag];
      setTags(newTags);
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag));
  };

  const handleAddCustomTag = () => {
    if (customTag.trim() && !tags.includes(customTag.trim())) {
      const newTags = [...tags, customTag.trim()];
      setTags(newTags);
      setCustomTag('');
    }
  };

  const handleSave = () => {
    onTagsSelected(tags);
  };

  const renderTagItem = ({ item }: { item: string }) => (
    <TouchableOpacity 
      style={styles.tagItem} 
      onPress={() => handleAddTag(item)}
    >
      <Hash size={16} color={COLORS.neutral[300]} />
      <Text style={styles.tagText}>{item}</Text>
    </TouchableOpacity>
  );

  const renderSelectedTagItem = ({ item }: { item: string }) => (
    <View style={styles.selectedTagItem}>
      <Text style={styles.selectedTagText}>#{item}</Text>
      <TouchableOpacity 
        style={styles.removeTagButton}
        onPress={() => handleRemoveTag(item)}
      >
        <X size={14} color={COLORS.neutral[300]} />
      </TouchableOpacity>
    </View>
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
            <Text style={styles.title}>Add Tags</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={COLORS.neutral[300]} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search or create a tag"
              placeholderTextColor={COLORS.neutral[300]}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
            />
          </View>
          
          {/* Custom tag input */}
          <View style={styles.customTagContainer}>
            <TextInput
              style={styles.customTagInput}
              placeholder="Create a custom tag"
              placeholderTextColor={COLORS.neutral[300]}
              value={customTag}
              onChangeText={setCustomTag}
              onSubmitEditing={handleAddCustomTag}
            />
            <TouchableOpacity 
              style={[
                styles.addCustomTagButton,
                !customTag.trim() && styles.addCustomTagButtonDisabled
              ]}
              onPress={handleAddCustomTag}
              disabled={!customTag.trim()}
            >
              <Plus size={16} color={COLORS.white} />
            </TouchableOpacity>
          </View>
          
          {/* Selected tags */}
          {tags.length > 0 && (
            <View style={styles.selectedTagsContainer}>
              <Text style={styles.sectionTitle}>Selected Tags</Text>
              <FlatList
                data={tags}
                renderItem={renderSelectedTagItem}
                keyExtractor={(item) => item}
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.selectedTagsList}
              />
            </View>
          )}
          
          {/* Suggested tags */}
          <View style={styles.suggestedTagsContainer}>
            <Text style={styles.sectionTitle}>Suggested Tags</Text>
            <FlatList
              data={suggestedTags}
              renderItem={renderTagItem}
              keyExtractor={(item) => item}
              numColumns={2}
              style={styles.suggestedTagsList}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No suggested tags found</Text>
              }
            />
          </View>
          
          <View style={styles.footer}>
            <TouchableOpacity 
              style={styles.saveButton}
              onPress={handleSave}
            >
              <Text style={styles.saveButtonText}>Save Tags</Text>
            </TouchableOpacity>
          </View>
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
    maxHeight: '70%',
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
  searchContainer: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  searchInput: {
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
  },
  customTagContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  customTagInput: {
    flex: 1,
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginRight: SPACING.sm,
  },
  addCustomTagButton: {
    backgroundColor: COLORS.primary[500],
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addCustomTagButtonDisabled: {
    backgroundColor: COLORS.neutral[300],
  },
  selectedTagsContainer: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  sectionTitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[300],
    marginBottom: SPACING.sm,
  },
  selectedTagsList: {
    maxHeight: 50,
  },
  selectedTagItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary[500] + '10',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  selectedTagText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
  },
  removeTagButton: {
    marginLeft: SPACING.xs,
    padding: 2,
  },
  suggestedTagsContainer: {
    padding: SPACING.md,
    flex: 1,
  },
  suggestedTagsList: {
    flex: 1,
  },
  tagItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    margin: SPACING.xs,
    flex: 1,
  },
  tagText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    marginLeft: SPACING.xs,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    textAlign: 'center',
    padding: SPACING.lg,
  },
  footer: {
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
  },
  saveButton: {
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.full,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.white,
  },
});