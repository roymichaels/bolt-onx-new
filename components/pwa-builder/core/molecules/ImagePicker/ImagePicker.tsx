import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Platform,
} from 'react-native';
import * as ExpoImagePicker from 'expo-image-picker';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import Button from '@/components/ui/Button';

interface ImagePickerProps {
  label?: string;
  image?: string;
  onChange: (uri: string) => void;
}

export default function ImagePicker({
  label,
  image,
  onChange,
}: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handlePick = async () => {
    if (Platform.OS === 'web') {
      inputRef.current?.click();
    } else {
      const lib = await ExpoImagePicker.requestMediaLibraryPermissionsAsync();
      if (lib.status !== 'granted') return;
      const result = await ExpoImagePicker.launchImageLibraryAsync({
        mediaTypes: ExpoImagePicker.MediaTypeOptions.Images,
        quality: 1,
      });
      if (!result.canceled && result.assets.length > 0) {
        onChange(result.assets[0].uri);
      }
    }
  };

  const handleFile = (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onChange(url);
    e.target.value = '';
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}
      {image ? (
        <TouchableOpacity onPress={handlePick} style={styles.previewWrap}>
          <Image source={{ uri: image }} style={styles.preview} />
        </TouchableOpacity>
      ) : (
        <Button title="Select Image" onPress={handlePick} loading={uploading} />
      )}
      {Platform.OS === 'web' && (
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFile}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.sm,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  previewWrap: {
    width: 100,
    height: 100,
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
  },
  preview: {
    width: '100%',
    height: '100%',
  },
});
