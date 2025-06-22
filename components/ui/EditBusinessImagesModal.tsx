import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Platform,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { X, Camera } from 'lucide-react-native';
import i18n from '@/i18n';
import Button from './Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '@/utils/constants';
import {
  uploadImageToPinata,
  validateFileForPinata,
  compressImage,
} from '@/services/pinata';
import { BusinessService } from '@/services/business/BusinessService';

interface EditBusinessImagesModalProps {
  visible: boolean;
  onClose: () => void;
  businessId: string;
  currentLogo?: string;
  currentBanner?: string;
  onSaved?: () => void;
}

export default function EditBusinessImagesModal({
  visible,
  onClose,
  businessId,
  currentLogo,
  currentBanner,
  onSaved,
}: EditBusinessImagesModalProps) {
  const isMounted = useRef(true);
  const [logo, setLogo] = useState(currentLogo || '');
  const [banner, setBanner] = useState(currentBanner || '');
  const [loading, setLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (visible) {
      setLogo(currentLogo || '');
      setBanner(currentBanner || '');
    }
  }, [visible, currentLogo, currentBanner]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handleSelectLogo = async () => {
    if (Platform.OS === 'web') {
      logoInputRef.current?.click();
    } else {
      const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (lib.status !== 'granted') {
        Alert.alert(
          i18n.t('createPostModal.permission'),
          i18n.t('editBusinessImagesModal.photosAccess')
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
      });
      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        const blob = await fetch(asset.uri).then((res) => res.blob());
        const file = new File([blob], asset.fileName || 'logo', {
          type: blob.type,
        });
        try {
          setUploadingLogo(true);
          const compressed = await compressImage(file, 1024, 0.8);
          await validateFileForPinata(compressed);
          const url = await uploadImageToPinata(compressed);
          if (url && isMounted.current) {
            setLogo(url);
          }
        } catch (err) {
          console.error('Logo upload error:', err);
        } finally {
          if (isMounted.current) setUploadingLogo(false);
        }
      }
    }
  };

  const handleSelectBanner = async () => {
    if (Platform.OS === 'web') {
      bannerInputRef.current?.click();
    } else {
      const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (lib.status !== 'granted') {
        Alert.alert(
          i18n.t('general.permissionRequired'),
          i18n.t('editBusinessImagesModal.photosAccess'),
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
      });
      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        const blob = await fetch(asset.uri).then((res) => res.blob());
        const file = new File([blob], asset.fileName || 'banner', {
          type: blob.type,
        });
        try {
          setUploadingBanner(true);
          const compressed = await compressImage(file, 1024, 0.8);
          await validateFileForPinata(compressed);
          const url = await uploadImageToPinata(compressed);
          if (url && isMounted.current) {
            setBanner(url);
          }
        } catch (err) {
          console.error('Banner upload error:', err);
        } finally {
          if (isMounted.current) setUploadingBanner(false);
        }
      }
    }
  };

  const handleLogoFile = async (event: any) => {
    const file = event.target.files[0];
    if (!file) return;

    const uploadLogo = async (file: File) => {
      try {
        setUploadingLogo(true);
        const compressed = await compressImage(file, 1024, 0.8);
        await validateFileForPinata(compressed);
        const url = await uploadImageToPinata(compressed);
        if (url && isMounted.current) {
          setLogo(url);
          Alert.alert(
            i18n.t('general.success'),
            i18n.t('editBusinessImagesModal.logoUploaded')
          );
        }
      } catch (err: any) {
        console.error('Logo upload error:', err);
        Alert.alert(
          i18n.t('general.error'),
          err.message || i18n.t('editBusinessImagesModal.logoUploadFailed')
        );
      } finally {
        if (isMounted.current) setUploadingLogo(false);
      }
    };

    const handleSelectLogo = async () => {
      if (Platform.OS === 'web') {
        logoInputRef.current?.click();
      } else {
        const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (lib.status !== 'granted') {
          Alert.alert(
            i18n.t('createPostModal.permission'),
            i18n.t('createPostModal.libraryAccess')
          );
          return;
        }
        try {
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 1,
          });
          if (!result.canceled && result.assets.length > 0) {
            const asset = result.assets[0];
            const blob = await fetch(asset.uri).then((res) => res.blob());
            const file = new File([blob], asset.fileName || 'logo', {
              type: blob.type,
            });
            await uploadLogo(file);
          }
        } catch (err: any) {
          console.error('Logo picker error:', err);
          Alert.alert(
            i18n.t('general.error'),
            err.message || i18n.t('editBusinessImagesModal.logoPickFailed')
          );
        }
      }
    };

    const uploadBanner = async (file: File) => {
      try {
        setUploadingBanner(true);
        const compressed = await compressImage(file, 1024, 0.8);
        await validateFileForPinata(compressed);
        const url = await uploadImageToPinata(compressed);
        if (url && isMounted.current) {
          setBanner(url);
          Alert.alert(
            i18n.t('general.success'),
            i18n.t('editBusinessImagesModal.bannerUploaded')
          );
        }
      } catch (err: any) {
        console.error('Banner upload error:', err);
        Alert.alert(
          i18n.t('general.error'),
          err.message || i18n.t('editBusinessImagesModal.bannerUploadFailed')
        );
      } finally {
        if (isMounted.current) setUploadingBanner(false);
      }
    };

    const handleSelectBanner = async () => {
      if (Platform.OS === 'web') {
        bannerInputRef.current?.click();
      } else {
        const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (lib.status !== 'granted') {
          Alert.alert(
            i18n.t('createPostModal.permission'),
            i18n.t('createPostModal.libraryAccess')
          );
          return;
        }
        try {
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 1,
          });
          if (!result.canceled && result.assets.length > 0) {
            const asset = result.assets[0];
            const blob = await fetch(asset.uri).then((res) => res.blob());
            const file = new File([blob], asset.fileName || 'banner', {
              type: blob.type,
            });
            await uploadBanner(file);
          }
        } catch (err: any) {
          console.error('Banner picker error:', err);
          Alert.alert(
            i18n.t('general.error'),
            err.message || i18n.t('editBusinessImagesModal.bannerPickFailed')
          );
        }
      }
    };

    const handleLogoFile = async (event: any) => {
      const file = event.target.files[0];
      if (!file) return;

      await uploadLogo(file);

      if (logoInputRef.current) logoInputRef.current.value = '';
    };

    const handleBannerFile = async (event: any) => {
      const file = event.target.files[0];
      if (!file) return;

      await uploadBanner(file);

      if (bannerInputRef.current) bannerInputRef.current.value = '';
    };

    const handleRemoveLogo = async () => {
      try {
        await BusinessService.updateBusiness(businessId, { logo: '' });
        if (isMounted.current) {
          setLogo('');
          Alert.alert(
            i18n.t('general.success'),
            i18n.t('editBusinessImagesModal.logoRemoved')
          );
        }
      } catch (err) {
        console.error('Remove logo error:', err);
        Alert.alert(
          i18n.t('general.error'),
          i18n.t('editBusinessImagesModal.logoRemoveFailed')
        );
      }
    };

    const handleRemoveBanner = async () => {
      try {
        await BusinessService.updateBusiness(businessId, { banner: '' });
        if (isMounted.current) {
          setBanner('');
          Alert.alert(
            i18n.t('general.success'),
            i18n.t('editBusinessImagesModal.bannerRemoved')
          );
        }
      } catch (err) {
        console.error('Remove banner error:', err);
        Alert.alert(
          i18n.t('general.error'),
          i18n.t('editBusinessImagesModal.bannerRemoveFailed')
        );
      }
    };

    const handleSave = async () => {
      setLoading(true);
      try {
        await BusinessService.updateBusiness(businessId, { logo, banner });
        onSaved?.();
        onClose();
        Alert.alert(
          i18n.t('general.success'),
          i18n.t('editBusinessImagesModal.imagesSaved')
        );
      } catch (err) {
        console.error('Save business images error:', err);
        Alert.alert(
          i18n.t('general.error'),
          i18n.t('editBusinessImagesModal.imagesSaveFailed')
        );
      } finally {
        if (isMounted.current) setLoading(false);
      }
    };

    const handleClose = () => {
      if (isMounted.current) {
        setLogo(currentLogo || '');
        setBanner(currentBanner || '');
      }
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
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <X size={24} color={COLORS.neutral[600]} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Images</Text>
            <View style={styles.headerSpacer} />
          </View>
          <View style={styles.content}>
            <View style={styles.section}>
              {logo ? (
                <Image source={{ uri: logo }} style={styles.logo} />
              ) : (
                <View style={styles.logoPlaceholder} />
              )}
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={handleSelectLogo}
                disabled={uploadingLogo}
              >
                {uploadingLogo ? (
                  <ActivityIndicator size="small" color={COLORS.primary[500]} />
                ) : (
                  <Camera size={20} color={COLORS.primary[500]} />
                )}
                <Text style={styles.uploadButtonText}>
                  {i18n.t('editBusinessImagesModal.changeLogo')}
                </Text>
              </TouchableOpacity>
              <Button
                title={i18n.t('editBusinessImagesModal.removeLogo')}
                onPress={handleRemoveLogo}
                variant="outline"
                size="sm"
                style={styles.removeBannerButton}
                disabled={uploadingLogo}
              />
              {Platform.OS === 'web' && (
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleLogoFile}
                />
              )}
            </View>

            <View style={styles.section}>
              {banner ? (
                <Image source={{ uri: banner }} style={styles.banner} />
              ) : (
                <View style={styles.bannerPlaceholder} />
              )}
              <TouchableOpacity
                style={styles.uploadButton}
                onPress={handleSelectBanner}
                disabled={uploadingBanner}
              >
                {uploadingBanner ? (
                  <ActivityIndicator size="small" color={COLORS.primary[500]} />
                ) : (
                  <Camera size={20} color={COLORS.primary[500]} />
                )}
                <Text style={styles.uploadButtonText}>
                  {i18n.t('editBusinessImagesModal.changeBanner')}
                </Text>
              </TouchableOpacity>
              <Button
                title={i18n.t('editBusinessImagesModal.removeBanner')}
                onPress={handleRemoveBanner}
                variant="outline"
                size="sm"
                style={styles.removeBannerButton}
                disabled={uploadingBanner}
              />
              {Platform.OS === 'web' && (
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleBannerFile}
                />
              )}
              <Text style={styles.helperText}>
                Upload new images or remove your banner using the button above.
              </Text>
            </View>
          </View>
          <View style={styles.footer}>
            <Button
              title={i18n.t('editBusinessImagesModal.cancel')}
              onPress={handleClose}
              variant="outline"
              style={styles.cancelButton}
              disabled={loading || uploadingLogo || uploadingBanner}
            />
            <Button
              title={i18n.t('editBusinessImagesModal.save')}
              onPress={handleSave}
              loading={loading}
              style={styles.saveButton}
              disabled={uploadingLogo || uploadingBanner}
            />
          </View>
        </View>
      </Modal>
    );
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: COLORS.neutral[50] },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.neutral[200],
    },
    closeButton: { padding: SPACING.sm },
    headerTitle: {
      fontSize: FONT_SIZES.lg,
      fontFamily: 'Inter-Bold',
      color: COLORS.neutral[600],
    },
    headerSpacer: { width: 40 },
    content: { flex: 1, padding: SPACING.lg },
    section: { alignItems: 'center', marginBottom: SPACING.xl },
    logo: {
      width: 120,
      height: 120,
      borderRadius: BORDER_RADIUS.full,
      marginBottom: SPACING.md,
    },
    logoPlaceholder: {
      width: 120,
      height: 120,
      borderRadius: BORDER_RADIUS.full,
      backgroundColor: COLORS.neutral[200],
      marginBottom: SPACING.md,
    },
    banner: {
      width: '100%',
      height: 150,
      borderRadius: BORDER_RADIUS.md,
      marginBottom: SPACING.md,
    },
    bannerPlaceholder: {
      width: '100%',
      height: 150,
      borderRadius: BORDER_RADIUS.md,
      backgroundColor: COLORS.neutral[200],
      marginBottom: SPACING.md,
    },
    uploadButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: SPACING.md,
      paddingVertical: SPACING.sm,
      backgroundColor: COLORS.primary[500] + '10',
      borderRadius: BORDER_RADIUS.full,
    },
    uploadButtonText: {
      marginLeft: SPACING.xs,
      color: COLORS.primary[500],
      fontSize: FONT_SIZES.sm,
      fontFamily: 'Inter-Medium',
    },
    removeBannerButton: { marginTop: SPACING.sm },
    helperText: {
      fontSize: FONT_SIZES.xs,
      fontFamily: 'Inter-Regular',
      color: COLORS.neutral[300],
      marginTop: SPACING.xs,
      textAlign: 'center',
    },
    footer: {
      flexDirection: 'row',
      paddingHorizontal: SPACING.lg,
      paddingVertical: SPACING.md,
      borderTopWidth: 1,
      borderTopColor: COLORS.neutral[200],
      gap: SPACING.sm,
    },
    cancelButton: { flex: 1 },
    saveButton: { flex: 1 },
  });
}
