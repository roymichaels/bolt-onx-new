import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Image, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, CameraView } from 'expo-camera';
import type { FlashMode } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { router } from 'expo-router';
import { X, Image as ImageIcon, Zap } from 'lucide-react-native';
import { BORDER_RADIUS, COLORS, SPACING } from '@/utils/constants';
import { hexToRgba } from '@/styles/utils';
import {
  uploadImageToPinata,
  uploadVideoToPinata,
  uploadAudioToPinata,
  compressImage,
} from '@/services/pinata';
import { useStories } from '@/hooks/useStories';
import IconButton from '@/components/ui/IconButton';

export default function StoryCreationScreen() {
  const cameraRef = useRef<CameraView | null>(null);
  const { createStory } = useStories();
  const [hasCameraPermission, setHasCameraPermission] = useState<
    boolean | null
  >(null);
  const [hasMediaPermission, setHasMediaPermission] = useState<boolean | null>(
    null,
  );
  const [recentImage, setRecentImage] = useState<string | null>(null);
  const [flash, setFlash] = useState<FlashMode>('off');
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const cam = await Camera.requestCameraPermissionsAsync();
      setHasCameraPermission(cam.status === 'granted');
      const lib = await MediaLibrary.requestPermissionsAsync();
      setHasMediaPermission(lib.status === 'granted');
      if (lib.status === 'granted') {
        const assets = await MediaLibrary.getAssetsAsync({
          first: 1,
          mediaType: MediaLibrary.MediaType.photo,
        });
        if (assets.assets.length > 0) setRecentImage(assets.assets[0].uri);
      }
    })();
  }, []);

  const takePhoto = async () => {
    if (!cameraRef.current) return;
    const result = await cameraRef.current.takePictureAsync({ quality: 1 });
    setPreview(result.uri);
  };

  const pickFromGallery = async () => {
    if (!hasMediaPermission) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      quality: 1,
    });
    if (!result.canceled && result.assets.length > 0) {
      setPreview(result.assets[0].uri);
    }
  };

  const submitStory = async () => {
    if (!preview) return;
    setLoading(true);
    let url: string | null = null;

    try {
      const blob = await fetch(preview).then((res) => res.blob());
      const file = new File([blob], 'story', { type: blob.type });

      if (blob.type.startsWith('video/')) {
        url = await uploadVideoToPinata(file);
      } else if (blob.type.startsWith('audio/')) {
        url = await uploadAudioToPinata(file);
      } else {
        const compressed = await compressImage(file, 1024, 0.8);
        url = await uploadImageToPinata(compressed);
      }
    } catch (err) {
      console.error('Image upload failed', err);
    }

    try {
      await createStory('', url || preview);
      router.back();
    } catch (e) {
      console.error('Failed to create story', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {preview ? (
        <>
          <Image source={{ uri: preview }} style={styles.preview} />
          <View style={styles.previewActions}>
            <TouchableOpacity
              onPress={() => setPreview(null)}
              style={styles.actionButton}
            >
              <Text style={styles.actionText}>Retake</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={submitStory}
              style={styles.actionButton}
              disabled={loading}
            >
              <Text style={styles.actionText}>Post</Text>
            </TouchableOpacity>
          </View>
        </>
      ) : (
        <>
          {hasCameraPermission ? (
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              flash={flash}
            />
          ) : (
            <View style={styles.permissionContainer}>
              <Text style={styles.permissionText}>Camera access denied</Text>
            </View>
          )}
          <View style={styles.topBar}>
            <IconButton
              icon={<X color={COLORS.neutral[900]} size={24} />}
              onPress={() => router.back()}
              style={styles.iconButton}
              variant="ghost"
            />
            <IconButton
              icon={
                <Zap
                  color={
                    flash === 'on' ? COLORS.primary[500] : COLORS.neutral[900]
                  }
                  size={24}
                />
              }
              onPress={() => setFlash(flash === 'off' ? 'on' : 'off')}
              style={styles.iconButton}
              variant="ghost"
            />
          </View>
          <View style={styles.bottomBar}>
            <TouchableOpacity
              onPress={pickFromGallery}
              style={styles.recentImageContainer}
            >
              {recentImage && (
                <Image
                  source={{ uri: recentImage }}
                  style={styles.recentImage}
                />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={takePhoto}
              style={styles.captureButton}
            />
            <IconButton
              icon={<ImageIcon color={COLORS.neutral[900]} size={28} />}
              onPress={pickFromGallery}
              style={styles.iconButton}
              variant="ghost"
            />
          </View>
        </>
      )}
      <View style={styles.overlay} pointerEvents="none" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionText: {
    color: COLORS.neutral[900],
  },
  topBar: {
    position: 'absolute',
    top: SPACING.xl,
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: SPACING.xl,
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconButton: {
    padding: SPACING.sm,
  },
  recentImageContainer: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.neutral[900],
  },
  recentImage: {
    width: '100%',
    height: '100%',
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 4,
    borderColor: COLORS.neutral[900],
  },
  preview: {
    flex: 1,
  },
  previewActions: {
    position: 'absolute',
    bottom: SPACING.xl,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    backgroundColor: hexToRgba(COLORS.black, 0.6),
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
  },
  actionText: {
    color: COLORS.neutral[900],
    fontSize: 16,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
});
