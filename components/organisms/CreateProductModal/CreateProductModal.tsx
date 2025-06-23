import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
  TextInput,
  Alert,
} from 'react-native';
import { X, Image as ImageIcon } from 'lucide-react-native';
import i18n from '@/i18n';
import Button from '@/components/ui/Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { BusinessProduct, BusinessCategory } from '@/types/business';
import { BusinessService } from '@/services/business/BusinessService';
import PostCarousel from '@/components/organisms/PostCarousel/PostCarousel';
import MediaPickerModal from '@/components/ui/MediaPickerModal';
import * as ImagePicker from 'expo-image-picker';
import {
  uploadImageToPinata,
  uploadVideoToPinata,
  uploadAudioToPinata,
  compressImage,
} from '@/services/pinata';

interface CreateProductModalProps {
  visible: boolean;
  businessId?: string;
  onClose: () => void;
  onCreateProduct: (data: Partial<BusinessProduct>) => Promise<void>;
}

export default function CreateProductModal({
  visible,
  businessId,
  onClose,
  onCreateProduct,
}: CreateProductModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    categoryId: '',
  });
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const load = async () => {
      if (businessId) {
        const data = await BusinessService.getCategories(businessId);
        setCategories(
          data.sort(
            (a, b) =>
              new Date(b.createdAt || 0).getTime() -
              new Date(a.createdAt || 0).getTime(),
          ),
        );
      }
    };
    if (visible) {
      load();
    }
  }, [businessId, visible]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleImageUpload = () => {
    if (Platform.OS === 'web') {
      fileInputRef.current?.click();
    } else {
      setShowMediaPicker(true);
    }
  };

  const pickFromLibrary = async () => {
    if (isUploading) return;
    const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (lib.status !== 'granted') {
      Alert.alert(
        i18n.t('createPostModal.permission'),
        i18n.t('createPostModal.libraryAccess')
      );
      return;
    }
    try {
      setIsUploading(true);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        allowsMultipleSelection: true,
        quality: 1,
      });
      if (!result.canceled && result.assets.length > 0) {
        for (const asset of result.assets) {
          const blob = await fetch(asset.uri).then((res) => res.blob());
          const file = new File([blob], asset.fileName || 'upload', {
            type: blob.type,
          });

          let url: string | null = null;
          if (blob.type.startsWith('video/')) {
            url = await uploadVideoToPinata(file);
          } else if (blob.type.startsWith('audio/')) {
            url = await uploadAudioToPinata(file);
          } else {
            const compressed = await compressImage(file, 1024, 0.8);
            url = await uploadImageToPinata(compressed);
          }

          if (url) setImages((prev) => [...prev, url]);
        }
      }
    } catch (err: any) {
      Alert.alert(
        i18n.t('general.error'),
        err.message || i18n.t('createPostModal.uploadFailed')
      );
    } finally {
      setIsUploading(false);
    }
  };

  const pickFromCamera = async () => {
    if (isUploading) return;
    const cam = await ImagePicker.requestCameraPermissionsAsync();
    if (cam.status !== 'granted') {
      Alert.alert(
        i18n.t('createPostModal.permission'),
        i18n.t('createPostModal.cameraRequired')
      );
      return;
    }

    try {
      setIsUploading(true);
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        quality: 1,
      });
      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        const blob = await fetch(asset.uri).then((res) => res.blob());
        const file = new File([blob], asset.fileName || 'photo', {
          type: blob.type,
        });

        let url: string | null = null;
        if (blob.type.startsWith('video/')) {
          url = await uploadVideoToPinata(file);
        } else if (blob.type.startsWith('audio/')) {
          url = await uploadAudioToPinata(file);
        } else {
          const compressed = await compressImage(file, 1024, 0.8);
          url = await uploadImageToPinata(compressed);
        }

        if (url) setImages((prev) => [...prev, url]);
      }
    } catch (err: any) {
      Alert.alert(
        i18n.t('general.error'),
        err.message || i18n.t('createPostModal.uploadFailed')
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileSelect = async (event: any) => {
    const files = event.target.files;
    if (!files || files.length === 0 || isUploading) return;
    try {
      setIsUploading(true);
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        let url: string | null = null;
        if (file.type.startsWith('video/')) {
          url = await uploadVideoToPinata(file);
        } else if (file.type.startsWith('audio/')) {
          url = await uploadAudioToPinata(file);
        } else {
          const compressed = await compressImage(file, 1024, 0.8);
          url = await uploadImageToPinata(compressed);
        }

        if (url) setImages((prev) => [...prev, url]);
      }
    } catch (err: any) {
      Alert.alert(
        i18n.t('general.error'),
        err.message || i18n.t('createPostModal.uploadFailed')
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    if (activeImageIndex >= index && activeImageIndex > 0) {
      setActiveImageIndex(activeImageIndex - 1);
    }
  };

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      Alert.alert(
        i18n.t('general.error'),
        i18n.t('createProductModal.nameRequired')
      );
      return;
    }
    if (!formData.description.trim()) {
      Alert.alert(
        i18n.t('general.error'),
        i18n.t('createProductModal.descriptionRequired')
      );
      return;
    }

    setLoading(true);
    try {
      await onCreateProduct({
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price) || 0,
        categoryId: formData.categoryId || undefined,
        images: images.length > 0 ? images : undefined,
      });
      handleClose();
    } catch (err: any) {
      Alert.alert(
        i18n.t('general.error'),
        err.message || i18n.t('createProductModal.createFailed')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({ name: '', description: '', price: '', categoryId: '' });
    setImages([]);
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
          <Text style={styles.headerTitle}>
            {i18n.t('createProductModal.title')}
          </Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
        >
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {i18n.t('createProductModal.nameLabel')} *
            </Text>
            <TextInput
              style={styles.input}
              value={formData.name}
              onChangeText={(v) => handleInputChange('name', v)}
              placeholder={i18n.t('createProductModal.namePlaceholder')}
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {i18n.t('createProductModal.descriptionLabel')} *
            </Text>
            <TextInput
              style={[styles.input, { height: 100 }]}
              value={formData.description}
              onChangeText={(v) => handleInputChange('description', v)}
              multiline
              placeholder={i18n.t(
                'createProductModal.descriptionPlaceholder',
              )}
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {i18n.t('createProductModal.priceLabel')}
            </Text>
            <TextInput
              style={styles.input}
              value={formData.price}
              onChangeText={(v) => handleInputChange('price', v)}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={COLORS.neutral[400]}
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>
              {i18n.t('createProductModal.categoryLabel')}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.categoryContainer}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryChip,
                      formData.categoryId === cat.id &&
                        styles.categoryChipSelected,
                    ]}
                    onPress={() => handleInputChange('categoryId', cat.id)}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        formData.categoryId === cat.id &&
                          styles.categoryChipTextSelected,
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
          {images.length > 0 && (
            <View style={styles.carouselWrapper}>
              <PostCarousel
                images={images}
                onIndexChange={setActiveImageIndex}
              />
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => removeImage(activeImageIndex)}
              >
                <X size={16} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.inputGroup}>
            {images.length < 10 && (
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleImageUpload}
            disabled={isUploading}
          >
            {isUploading ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <ImageIcon size={20} color={COLORS.white} />
                <Text style={styles.uploadText}>
                  {i18n.t('createProductModal.addPhotos')}
                </Text>
              </>
            )}
          </TouchableOpacity>
            )}
            {Platform.OS === 'web' && (
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                style={{ display: 'none' }}
                onChange={handleFileSelect}
              />
            )}
          </View>
          <Button
            title={i18n.t('createProductModal.createProduct')}
            onPress={handleSubmit}
            loading={loading}
            style={styles.submitButton}
          />
        </ScrollView>
      </View>
      <MediaPickerModal
        visible={showMediaPicker}
        onClose={() => setShowMediaPicker(false)}
        onCamera={pickFromCamera}
        onLibrary={pickFromLibrary}
      />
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
  categoryContainer: {
    flexDirection: 'row',
    paddingVertical: SPACING.xs,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neutral[200],
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
  },
  categoryChipSelected: {
    backgroundColor: COLORS.primary[500],
    borderColor: COLORS.primary[600],
  },
  categoryChipText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[700],
  },
  categoryChipTextSelected: {
    color: COLORS.white,
  },
  carouselWrapper: {
    marginBottom: SPACING.md,
    position: 'relative',
  },
  removeImageButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: BORDER_RADIUS.full,
    padding: SPACING.xs,
    zIndex: 10,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary[500],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  uploadText: {
    color: COLORS.white,
    marginLeft: SPACING.sm,
    fontFamily: 'Inter-Medium',
  },
  submitButton: { marginTop: SPACING.lg },
});
