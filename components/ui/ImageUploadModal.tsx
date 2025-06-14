import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  Alert,
  Platform,
  ActionSheetIOS,
  PanResponder,
  Animated,
} from 'react-native';
import { X, Camera, Image as ImageIcon, RotateCw, Check, Move } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Image } from 'react-native';
import Button from './Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import { uploadImageToPinata, validateFileForPinata } from '@/services/pinata';
import i18n from '@/utils/i18n';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const CROP_SIZE = screenWidth - 40;

interface ImageUploadModalProps {
  visible: boolean;
  onClose: () => void;
  onImagesSelected: (images: string[]) => void;
  maxImages?: number;
  aspectRatio?: [number, number];
  allowMultiple?: boolean;
}

interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export default function ImageUploadModal({
  visible,
  onClose,
  onImagesSelected,
  maxImages = 5,
  aspectRatio = [1, 1],
  allowMultiple = true,
}: ImageUploadModalProps) {
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [cropArea, setCropArea] = useState<CropArea>({ x: 0, y: 0, width: CROP_SIZE, height: CROP_SIZE });
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [uploading, setUploading] = useState(false);
  const [step, setStep] = useState<'select' | 'crop' | 'preview'>('select');

  const panX = useRef(new Animated.Value(0)).current;
  const panY = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  const requestPermissions = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(i18n.t('permissionNeeded'), i18n.t('libraryPermission'));
        return false;
      }
    }
    return true;
  };

  const showImagePickerOptions = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [i18n.t('cancel'), i18n.t('takePhoto'), i18n.t('chooseFromLibrary')],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) {
            openCamera();
          } else if (buttonIndex === 2) {
            openImagePicker();
          }
        }
      );
    } else if (Platform.OS === 'android') {
      Alert.alert(
        i18n.t('addImage'),
        '',
        [
          { text: i18n.t('cancel'), style: 'cancel' },
          { text: i18n.t('takePhoto'), onPress: openCamera },
          { text: i18n.t('chooseFromLibrary'), onPress: openImagePicker },
        ]
      );
    } else {
      openImagePicker();
    }
  };

  const openCamera = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        handleImageSelected([result.assets[0].uri]);
      }
    } catch (error) {
      Alert.alert(i18n.t('error'), 'Failed to open camera');
    }
  };

  const openImagePicker = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
        allowsMultipleSelection: allowMultiple,
        selectionLimit: maxImages,
      });

      if (!result.canceled && result.assets.length > 0) {
        const uris = result.assets.map(asset => asset.uri);
        handleImageSelected(uris);
      }
    } catch (error) {
      Alert.alert(i18n.t('error'), 'Failed to open image picker');
    }
  };

  const handleImageSelected = (uris: string[]) => {
    setSelectedImages(uris);
    setCurrentImageIndex(0);
    if (uris.length > 0) {
      loadImageDimensions(uris[0]);
      setStep('crop');
    }
  };

  const loadImageDimensions = (uri: string) => {
    Image.getSize(uri, (width, height) => {
      setImageSize({ width, height });
      
      // Calculate initial crop area
      const imageAspectRatio = width / height;
      const cropAspectRatio = aspectRatio[0] / aspectRatio[1];
      
      let cropWidth, cropHeight;
      if (imageAspectRatio > cropAspectRatio) {
        cropHeight = height;
        cropWidth = height * cropAspectRatio;
      } else {
        cropWidth = width;
        cropHeight = width / cropAspectRatio;
      }
      
      setCropArea({
        x: (width - cropWidth) / 2,
        y: (height - cropHeight) / 2,
        width: cropWidth,
        height: cropHeight,
      });
    });
  };

  const cropImage = async (uri: string, crop: CropArea) => {
    try {
      const result = await ImageManipulator.manipulateAsync(
        uri,
        [
          {
            crop: {
              originX: crop.x,
              originY: crop.y,
              width: crop.width,
              height: crop.height,
            },
          },
        ],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );
      return result.uri;
    } catch (error) {
      console.error('Error cropping image:', error);
      return uri;
    }
  };

  const handleCropNext = async () => {
    if (currentImageIndex < selectedImages.length - 1) {
      // Crop current image and move to next
      const croppedUri = await cropImage(selectedImages[currentImageIndex], cropArea);
      const updatedImages = [...selectedImages];
      updatedImages[currentImageIndex] = croppedUri;
      setSelectedImages(updatedImages);
      
      setCurrentImageIndex(currentImageIndex + 1);
      loadImageDimensions(selectedImages[currentImageIndex + 1]);
    } else {
      // Crop last image and go to preview
      const croppedUri = await cropImage(selectedImages[currentImageIndex], cropArea);
      const updatedImages = [...selectedImages];
      updatedImages[currentImageIndex] = croppedUri;
      setSelectedImages(updatedImages);
      setStep('preview');
    }
  };

  const handleUploadImages = async () => {
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      
      for (const imageUri of selectedImages) {
        if (Platform.OS === 'web') {
          const response = await fetch(imageUri);
          const blob = await response.blob();
          const file = new File([blob], 'image.jpg', { type: 'image/jpeg' });
          await validateFileForPinata(file);
          const url = await uploadImageToPinata(file);
          if (url) uploadedUrls.push(url);
        } else {
          const formData = new FormData();
          formData.append('file', {
            uri: imageUri,
            type: 'image/jpeg',
            name: 'image.jpg',
          } as any);

          const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySW5mb3JtYXRpb24iOnsiaWQiOiI1NTQ3MTEzOS1hOWUzLTQxZTgtYTVlZS0xMmFlZDdjODYzMWIiLCJlbWFpbCI6InJveW1pY2hhZWxzZG90Y29tQHBtLm1lIiwiZW1haWxfdmVyaWZpZWQiOnRydWUsInBpbl9wb2xpY3kiOnsicmVnaW9ucyI6W3siZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiRlJBMSJ9LHsiZGVzaXJlZFJlcGxpY2F0aW9uQ291bnQiOjEsImlkIjoiTllDMSJ9XSwidmVyc2lvbiI6MX0sIm1mYV9lbmFibGVkIjpmYWxzZSwic3RhdHVzIjoiQUNUSVZFIn0sImF1dGhlbnRpY2F0aW9uVHlwZSI6InNjb3BlZEtleSIsInNjb3BlZEtleUtleSI6IjdhZWY0ZDlkYjc0ZTY4YjJkYWE5Iiwic2NvcGVkS2V5U2VjcmV0IjoiZTE1YjgwNGQ1OTRlZmYyOTFkZjYxYjkzYWNkYzRhNjBiN2VlODMxODgzNTM5MjNmZTc3MWZkMTc0YThkNTAxNyIsImV4cCI6MTc3ODQ0MzI2NH0.vORfX1_OuoMyweixAVwEGdd969ji3vYzIzw1VtDsxU8`,
            },
            body: formData,
          });

          const result = await response.json();
          if (result.IpfsHash) {
            uploadedUrls.push(`https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`);
          }
        }
      }

      onImagesSelected(uploadedUrls);
      handleClose();
    } catch (error) {
      Alert.alert(i18n.t('error'), 'Failed to upload images');
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setSelectedImages([]);
    setCurrentImageIndex(0);
    setStep('select');
    onClose();
  };

  const panResponder = PanResponder.create({
    onMoveShouldSetPanResponder: () => true,
    onPanResponderMove: (_, gestureState) => {
      const newX = Math.max(0, Math.min(imageSize.width - cropArea.width, cropArea.x + gestureState.dx));
      const newY = Math.max(0, Math.min(imageSize.height - cropArea.height, cropArea.y + gestureState.dy));
      
      setCropArea(prev => ({
        ...prev,
        x: newX,
        y: newY,
      }));
    },
  });

  const renderSelectStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>{i18n.t('addImage')}</Text>
      <TouchableOpacity style={styles.selectButton} onPress={showImagePickerOptions}>
        <Camera size={48} color={COLORS.primary[500]} />
        <Text style={styles.selectButtonText}>{i18n.t('chooseFromLibrary')}</Text>
      </TouchableOpacity>
    </View>
  );

  const renderCropStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>
        {i18n.t('cropImage')} ({currentImageIndex + 1}/{selectedImages.length})
      </Text>
      
      <View style={styles.cropContainer}>
        <Image
          source={{ uri: selectedImages[currentImageIndex] }}
          style={[styles.cropImage, { width: CROP_SIZE, height: CROP_SIZE }]}
          resizeMode="contain"
        />
        
        <View
          style={[
            styles.cropOverlay,
            {
              left: (cropArea.x / imageSize.width) * CROP_SIZE,
              top: (cropArea.y / imageSize.height) * CROP_SIZE,
              width: (cropArea.width / imageSize.width) * CROP_SIZE,
              height: (cropArea.height / imageSize.height) * CROP_SIZE,
            },
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.cropHandle}>
            <Move size={16} color={COLORS.white} />
          </View>
        </View>
      </View>

      <View style={styles.cropActions}>
        <Button
          title={currentImageIndex < selectedImages.length - 1 ? 'Next' : 'Done'}
          onPress={handleCropNext}
          variant="primary"
        />
      </View>
    </View>
  );

  const renderPreviewStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Preview ({selectedImages.length} images)</Text>
      
      <View style={styles.previewContainer}>
        {selectedImages.map((uri, index) => (
          <Image
            key={index}
            source={{ uri }}
            style={styles.previewImage}
          />
        ))}
      </View>

      <View style={styles.previewActions}>
        <Button
          title={i18n.t('cancel')}
          onPress={() => setStep('select')}
          variant="outline"
          style={styles.actionButton}
        />
        <Button
          title="Upload"
          onPress={handleUploadImages}
          loading={uploading}
          variant="primary"
          style={styles.actionButton}
        />
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <X size={24} color={COLORS.neutral[600]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {step === 'select' && i18n.t('addImage')}
            {step === 'crop' && i18n.t('cropImage')}
            {step === 'preview' && 'Preview'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        {step === 'select' && renderSelectStep()}
        {step === 'crop' && renderCropStep()}
        {step === 'preview' && renderPreviewStep()}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
  },
  closeButton: {
    padding: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
  },
  headerSpacer: {
    width: 40,
  },
  stepContainer: {
    flex: 1,
    padding: SPACING.lg,
  },
  stepTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[900],
    textAlign: 'center',
    marginBottom: SPACING.xl,
  },
  selectButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    borderWidth: 2,
    borderColor: COLORS.primary[500],
    borderStyle: 'dashed',
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary[50],
  },
  selectButtonText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[600],
    marginTop: SPACING.md,
  },
  cropContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
    position: 'relative',
  },
  cropImage: {
    borderRadius: BORDER_RADIUS.md,
  },
  cropOverlay: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: COLORS.primary[500],
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: BORDER_RADIUS.sm,
  },
  cropHandle: {
    position: 'absolute',
    top: -12,
    right: -12,
    width: 24,
    height: 24,
    backgroundColor: COLORS.primary[500],
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cropActions: {
    alignItems: 'center',
  },
  previewContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  previewImage: {
    width: 100,
    height: 100,
    borderRadius: BORDER_RADIUS.md,
    margin: SPACING.sm,
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  actionButton: {
    flex: 1,
  },
});