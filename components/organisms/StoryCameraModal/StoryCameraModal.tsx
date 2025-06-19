import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Camera, CameraType } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { COLORS, SPACING, BORDER_RADIUS } from '@/utils/constants';
import { uploadImageToPinata } from '@/services/pinata';
import { useStories } from '@/hooks/useStories';

interface StoryCameraModalProps {
  visible: boolean;
  onClose: () => void;
  onStoryCreated?: () => void;
}

export default function StoryCameraModal({ visible, onClose, onStoryCreated }: StoryCameraModalProps) {
  const cameraRef = useRef<Camera | null>(null);
  const { createStory } = useStories();
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [hasMediaPermission, setHasMediaPermission] = useState<boolean | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible) {
      (async () => {
        const cam = await Camera.requestCameraPermissionsAsync();
        setHasCameraPermission(cam.status === 'granted');
        const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
        setHasMediaPermission(lib.status === 'granted');
      })();
    } else {
      setPreviewUri(null);
    }
  }, [visible]);

  const takePicture = async () => {
    if (!cameraRef.current) return;
    const result = await cameraRef.current.takePictureAsync({ quality: 1 });
    setPreviewUri(result.uri);
  };

  const pickImage = async () => {
    if (!hasMediaPermission) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
    });
    if (!result.canceled && result.assets.length > 0) {
      setPreviewUri(result.assets[0].uri);
    }
  };

  const postStory = async () => {
    if (!previewUri) return;
    setLoading(true);
    try {
      const blob = await fetch(previewUri).then(res => res.blob());
      const file = new File([blob], 'story.jpg', { type: blob.type });
      const url = await uploadImageToPinata(file);
      await createStory('', url || previewUri);
      onClose();
      onStoryCreated?.();
    } catch (e) {
      console.error('Story post failed', e);
    } finally {
      setLoading(false);
      setPreviewUri(null);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        {previewUri ? (
          <>
            <Image source={{ uri: previewUri }} style={styles.preview} />
            <View style={styles.previewControls}>
              <TouchableOpacity onPress={() => setPreviewUri(null)} style={styles.controlButton}>
                <Text style={styles.controlText}>Retake</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={postStory} style={styles.controlButton} disabled={loading}>
                {loading ? <ActivityIndicator color={COLORS.neutral[900]} /> : (
                  <Text style={styles.controlText}>Post</Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            {hasCameraPermission ? (
              <Camera ref={cameraRef} style={styles.camera} type={CameraType.back} />
            ) : (
              <View style={styles.permissionContainer}>
                <Text style={styles.permissionText}>Camera access denied</Text>
              </View>
            )}
            <View style={styles.cameraControls}>
              <TouchableOpacity onPress={pickImage} style={styles.galleryButton}>
                <Text style={styles.galleryText}>Gallery</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={takePicture} style={styles.captureButton} />
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.black,
  },
  camera: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionText: {
    color: COLORS.neutral[900],
  },
  cameraControls: {
    position: 'absolute',
    bottom: SPACING.xl,
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
  },
  galleryButton: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.lg,
  },
  galleryText: {
    color: COLORS.neutral[900],
    fontSize: 12,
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
  previewControls: {
    position: 'absolute',
    bottom: SPACING.xl,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  controlButton: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
  },
  controlText: {
    color: COLORS.neutral[900],
    fontSize: 16,
  },
});
