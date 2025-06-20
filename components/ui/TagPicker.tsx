import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, FlatList } from 'react-native';
import { X, Plus, Tag } from 'lucide-react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, MOCK_INTERESTS } from '@/utils/constants';

const GOLD = '#B99C5A';

interface TagPickerProps {
  visible: boolean;
  onClose: () => void;
  onTagsSelected: (tags: string[]) => void;
  selectedTags: string[];
  title?: string;
  suggestedTags?: string[];
}

export default function TagPicker({ 
  visible, 
  onClose, 
  onTagsSelected, 
  selectedTags = [],
  title = 'Select Tags',
  suggestedTags = MOCK_INTERESTS
}: TagPickerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [localSelectedTags, setLocalSelectedTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState('');

  useEffect(() => {
    if (visible) {
      setLocalSelectedTags([...selectedTags]);
      setSearchQuery('');
      setCustomTag('');
    }
  }, [visible, selectedTags]);

  const handleTagPress = (tag: string) => {
    setLocalSelectedTags(prev => {
      if (prev.includes(tag)) {
        return prev.filter(t => t !== tag);
      } else {
        return [...prev, tag];
      }
    });
  };

  const handleAddCustomTag = () => {
    if (customTag.trim() && !localSelectedTags.includes(customTag.trim())) {
      setLocalSelectedTags(prev => [...prev, customTag.trim()]);
      setCustomTag('');
    }
  };

  const handleSave = () => {
    onTagsSelected(localSelectedTags);
    onClose();
  };

  const filteredTags = suggestedTags.filter(tag => 
    tag.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderTag = ({ item }: { item: string }) => (
    <TouchableOpacity
      style={[
        styles.tag,
        localSelectedTags.includes(item) && styles.selectedTag
      ]}
      onPress={() => handleTagPress(item)}
    >
      <Text 
        style={[
          styles.tagText,
          localSelectedTags.includes(item) && styles.selectedTagText
        ]}
      >
        {item}
      </Text>
      {localSelectedTags.includes(item) && (
        <X size={14} color={COLORS.white} style={styles.tagIcon} />
      )}
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={COLORS.neutral[600]} />
            </TouchableOpacity>
          </View>

          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search tags..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>

          <View style={styles.selectedTagsContainer}>
            <Text style={styles.sectionTitle}>Selected Tags ({localSelectedTags.length})</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.selectedTagsRow}>
                {localSelectedTags.length > 0 ? (
                  localSelectedTags.map((tag, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.selectedTagChip}
                      onPress={() => handleTagPress(tag)}
                    >
                      <Text style={styles.selectedTagChipText}>{tag}</Text>
                      <X size={14} color={COLORS.primary[500]} />
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.noTagsText}>No tags selected</Text>
                )}
              </View>
            </ScrollView>
          </View>

          <View style={styles.customTagContainer}>
            <TextInput
              style={styles.customTagInput}
              placeholder="Add custom tag..."
              value={customTag}
              onChangeText={setCustomTag}
              placeholderTextColor={COLORS.neutral[400]}
              onSubmitEditing={handleAddCustomTag}
            />
            <TouchableOpacity 
              style={[
                styles.customTagButton,
                !customTag.trim() && styles.disabledButton
              ]}
              onPress={handleAddCustomTag}
              disabled={!customTag.trim()}
            >
              <Plus size={20} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Suggested Tags</Text>
          <FlatList
            data={filteredTags}
            renderItem={renderTag}
            keyExtractor={(item) => item}
            numColumns={3}
            style={styles.tagsList}
            contentContainerStyle={styles.tagsListContent}
            ListEmptyComponent={
              <Text style={styles.noTagsText}>No matching tags found</Text>
            }
          />

          <View style={styles.footer}>
            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={onClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.saveButton}
              onPress={handleSave}
            >
              <Text style={styles.saveButtonText}>Save</Text>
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
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: COLORS.neutral[100],
    borderTopLeftRadius: BORDER_RADIUS.lg,
    borderTopRightRadius: BORDER_RADIUS.lg,
    height: '80%',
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
    backgroundColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
  },
  selectedTagsContainer: {
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: GOLD,
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  selectedTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  selectedTagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[100],
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: GOLD,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    marginRight: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  selectedTagChipText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: GOLD,
    marginRight: SPACING.xs,
  },
  noTagsText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[400],
    fontStyle: 'italic',
    padding: SPACING.md,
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
    backgroundColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[700],
    marginRight: SPACING.sm,
  },
  customTagButton: {
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
  },
  disabledButton: {
    backgroundColor: COLORS.neutral[300],
  },
  tagsList: {
    flex: 1,
  },
  tagsListContent: {
    padding: SPACING.md,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: GOLD,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    margin: SPACING.xs,
    flex: 1,
    justifyContent: 'center',
  },
  selectedTag: {
    backgroundColor: COLORS.neutral[100],
    borderColor: GOLD,
  },
  tagText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Regular',
    color: GOLD,
    textAlign: 'center',
  },
  selectedTagText: {
    color: GOLD,
  },
  tagIcon: {
    marginLeft: SPACING.xs,
  },
  footer: {
    flexDirection: 'row',
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.sm,
    marginRight: SPACING.sm,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
  },
  saveButton: {
    flex: 1,
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.md,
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