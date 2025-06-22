import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { X, Image as ImageIcon } from 'lucide-react-native';
import { BORDER_RADIUS, COLORS, SPACING } from '@/utils/constants';
import {
  uploadImageToPinata,
  validateFileForPinata,
  compressImage,
} from '@/services/pinata';
import { useBanners } from '@/hooks/useBanners';
import IconButton from '@/components/ui/IconButton';

export default function BannerCreateScreen() {
  const { createBanner } = useBanners();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['image/*'] });
    if (!res.canceled && res.assets && res.assets.length > 0) {
      setImageUri(res.assets[0].uri);
    }
  };

  const submitBanner = async () => {
    setLoading(true);
    let url: string | null = null;
    try {
      if (imageUri) {
        const blob = await fetch(imageUri).then((res) => res.blob());
        const file = new File([blob], 'banner', { type: blob.type });
        const compressed = await compressImage(file, 1024, 0.8);
        await validateFileForPinata(compressed);
        url = await uploadImageToPinata(compressed);
      }
      await createBanner(content.trim(), url || undefined);
      router.back();
    } catch (err) {
      console.error('Failed to create banner', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <IconButton
          icon={<X size={24} color={COLORS.neutral[900]} />}
          onPress={() => router.back()}
          variant="ghost"
          style={styles.closeButton}
        />
        <Text style={styles.headerTitle}>New Banner</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.content}>
        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.imagePreview} />
          ) : (
            <View style={styles.placeholder}>
              <ImageIcon size={32} color={COLORS.neutral[600]} />
              <Text style={styles.placeholderText}>Select Image</Text>
            </View>
          )}
        </TouchableOpacity>
        <TextInput
          style={styles.input}
          placeholder="Add a caption"
          placeholderTextColor={COLORS.neutral[400]}
          value={content}
          onChangeText={setContent}
        />
        <TouchableOpacity
          style={[styles.postButton, loading && styles.postButtonDisabled]}
          onPress={submitBanner}
          disabled={loading}
        >
          <Text style={styles.postButtonText}>Post</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.neutral[50] },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  headerTitle: {
    fontSize: 18,
    color: COLORS.neutral[900],
    fontFamily: 'Inter-Bold',
  },
  closeButton: { padding: SPACING.sm },
  content: { padding: SPACING.lg },
  imagePicker: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.lg,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    overflow: 'hidden',
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  placeholderText: {
    marginTop: SPACING.sm,
    color: COLORS.neutral[600],
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.neutral[300],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm,
    marginBottom: SPACING.lg,
    color: COLORS.neutral[900],
  },
  postButton: {
    backgroundColor: COLORS.primary[500],
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  postButtonDisabled: { opacity: 0.7 },
  postButtonText: { color: COLORS.white, fontFamily: 'Inter-Bold' },
});
