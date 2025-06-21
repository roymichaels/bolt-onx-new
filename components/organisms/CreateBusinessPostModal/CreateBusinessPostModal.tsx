import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { X } from 'lucide-react-native';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import i18n from '@/i18n';
import { BusinessPost } from '@/types/business';

interface CreateBusinessPostModalProps {
  visible: boolean;
  onClose: () => void;
  onCreatePost: (data: Partial<BusinessPost>) => Promise<void>;
}

export default function CreateBusinessPostModal({
  visible,
  onClose,
  onCreatePost,
}: CreateBusinessPostModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    price: '',
    tags: '',
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!formData.title.trim() || !formData.content.trim()) {
      Alert.alert(i18n.t('general.error'), i18n.t('createPostModal.titleRequired'));
      return;
    }

    setLoading(true);
    try {
      await onCreatePost({
        title: formData.title.trim(),
        content: formData.content.trim(),
        price: formData.price ? parseFloat(formData.price) : undefined,
        tags: formData.tags
          .split(',')
          .map(t => t.trim())
          .filter(t => t.length > 0),
        type: 'announcement',
      });
      handleClose();
    } catch (err: any) {
      Alert.alert(i18n.t('general.error'), err.message || i18n.t('createPostModal.createFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({ title: '', content: '', price: '', tags: '' });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleClose}
      presentationStyle="pageSheet"
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose}>
            <X size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{i18n.t('createPostModal.createPost')}</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{i18n.t('createPostModal.titleLabel')}</Text>
            <TextInput
              style={styles.input}
              value={formData.title}
              onChangeText={v => handleChange('title', v)}
              placeholder={i18n.t('businessScreen.postTitlePlaceholder')}
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{i18n.t('createPostModal.contentLabel')}</Text>
            <TextInput
              style={[styles.input, { height: 120 }]}
              value={formData.content}
              onChangeText={v => handleChange('content', v)}
              multiline
              placeholder={i18n.t('businessScreen.postContentPlaceholder')}
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{i18n.t('createPostModal.priceLabel')}</Text>
            <TextInput
              style={styles.input}
              value={formData.price}
              onChangeText={v => handleChange('price', v)}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{i18n.t('createPostModal.tagsLabel')}</Text>
            <TextInput
              style={styles.input}
              value={formData.tags}
              onChangeText={v => handleChange('tags', v)}
              placeholder={i18n.t('createPostModal.tagsPlaceholder')}
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <Button title={i18n.t('createPostModal.createPost')} onPress={handleSubmit} loading={loading} style={styles.submitButton} />
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderColor: COLORS.neutral[100],
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    color: COLORS.neutral[600],
  },
  content: { padding: SPACING.md },
  inputGroup: { marginBottom: SPACING.md },
  label: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[500],
    marginBottom: SPACING.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    color: COLORS.neutral[600],
    backgroundColor: COLORS.white,
  },
  submitButton: { marginTop: SPACING.lg },
});
