import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Modal, 
  TouchableOpacity, 
  ScrollView, 
  TextInput,
  Alert,
  Platform,
  ActivityIndicator
} from 'react-native';
import { X, Camera, Upload } from 'lucide-react-native';
import Avatar from './Avatar';
import Button from './Button';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS, SHADOWS } from '@/utils/constants';
import { uploadImageToPinata, validateFileForPinata, compressImage } from '@/services/pinata';
import { gun } from '@/services/gun';
import { useGlobalState } from '@/hooks/useGlobalState';
import i18n from '@/i18n';

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (profileData: any) => Promise<void>;
  currentData: {
    fullName: string;
    bio: string;
    location: string;
    avatar?: string;
    interests: string[];
  };
}

export default function EditProfileModal({ 
  visible, 
  onClose, 
  onSave, 
  currentData 
}: EditProfileModalProps) {
  const isMounted = useRef(true);
  const { currentUser } = useGlobalState();
  const [formData, setFormData] = useState({
    fullName: currentData.fullName || '',
    bio: currentData.bio || '',
    location: currentData.location || '',
    avatar: currentData.avatar || '',
    interests: currentData.interests?.join(', ') || '',
  });
  const [loading, setLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handleInputChange = (field: string, value: string) => {
    if (!isMounted.current) return;
    
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleAvatarUpload = async () => {
    if (Platform.OS === 'web') {
      // Web implementation
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    } else {
      // Mobile implementation would use expo-image-picker
      Alert.alert(
        i18n.t('general.permissionRequired'),
        i18n.t('editProfileModal.cameraUnsupported')
      );
    }
  };

  const handleFileSelect = async (event: any) => {
    const file = event.target.files[0];
    if (!file || !isMounted.current) return;

    try {
      setUploadingAvatar(true);
      
      // Compress image before upload to reduce file size
      const compressedFile = await compressImage(file, 512, 0.8);
      
      // Validate file
      await validateFileForPinata(compressedFile);
      
      // Upload to Pinata
      const imageUrl = await uploadImageToPinata(compressedFile);
      
      if (imageUrl && isMounted.current) {
        setFormData(prev => ({ ...prev, avatar: imageUrl }));
        
        // Update avatar in Gun.js immediately for real-time updates
        if (currentUser) {
          gun.get('onx_users').get(currentUser.username).get('avatar').put(imageUrl);
        }
        
        Alert.alert(i18n.t('general.success'), i18n.t('editProfileModal.uploadSuccess'));
      } else {
        Alert.alert(i18n.t('general.error'), i18n.t('editProfileModal.uploadError'));
      }
    } catch (error: any) {
      console.error('Avatar upload error:', error);
      Alert.alert(i18n.t('general.error'), error.message || i18n.t('editProfileModal.uploadError'));
    } finally {
      if (isMounted.current) {
        setUploadingAvatar(false);
      }
      // Clear the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSave = async () => {
    if (!formData.fullName.trim() || !isMounted.current) {
      Alert.alert(i18n.t('general.error'), i18n.t('editProfileModal.fullNameRequired'));
      return;
    }

    setLoading(true);
    
    try {
      const profileData = {
        fullName: formData.fullName.trim(),
        bio: formData.bio.trim(),
        location: formData.location.trim(),
        avatar: formData.avatar,
        interests: formData.interests
          .split(',')
          .map(interest => interest.trim())
          .filter(interest => interest.length > 0),
      };

      await onSave(profileData);
      
      // Update global state with new avatar if it changed
      if (currentUser && formData.avatar !== currentData.avatar) {
        // This will be handled by the onSave function in the parent component
        console.log('Avatar updated in EditProfileModal');
      }
      
      if (isMounted.current) {
        onClose();
      }
    } catch (error) {
      console.error('Save profile error:', error);
      Alert.alert(
        i18n.t('general.error'),
        i18n.t('editProfileModal.saveFailed')
      );
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  };

  const handleClose = () => {
    if (!isMounted.current) return;
    
    // Reset form data to original values when closing
    setFormData({
      fullName: currentData.fullName || '',
      bio: currentData.bio || '',
      location: currentData.location || '',
      avatar: currentData.avatar || '',
      interests: currentData.interests?.join(', ') || '',
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <X size={24} color={COLORS.neutral[300]} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <Avatar
              source={formData.avatar}
              name={formData.fullName}
              size="xl"
            />
            <TouchableOpacity 
              style={[styles.avatarButton, uploadingAvatar && styles.avatarButtonDisabled]}
              onPress={handleAvatarUpload}
              disabled={uploadingAvatar}
            >
              {uploadingAvatar ? (
                <ActivityIndicator size="small" color={COLORS.primary[500]} />
              ) : (
                <Camera size={20} color={COLORS.primary[500]} />
              )}
              <Text style={styles.avatarButtonText}>
                {uploadingAvatar ? i18n.t('editProfileModal.uploading') : i18n.t('editProfileModal.changePhoto')}
              </Text>
            </TouchableOpacity>
            
            {/* Hidden file input for web */}
            {Platform.OS === 'web' && (
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleFileSelect}
              />
            )}
          </View>

          {/* Form Fields */}
          <View style={styles.formSection}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Full Name *</Text>
              <TextInput
                style={styles.input}
                value={formData.fullName}
                onChangeText={(value) => handleInputChange('fullName', value)}
                placeholder={i18n.t('editProfileModal.fullNamePlaceholder')}
                placeholderTextColor={COLORS.neutral[300]}
                maxLength={50}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Bio</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.bio}
                onChangeText={(value) => handleInputChange('bio', value)}
                placeholder={i18n.t('editProfileModal.bioPlaceholder')}
                placeholderTextColor={COLORS.neutral[300]}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                maxLength={500}
              />
              <Text style={styles.characterCount}>
                {formData.bio.length}/500
              </Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Location</Text>
              <TextInput
                style={styles.input}
                value={formData.location}
                onChangeText={(value) => handleInputChange('location', value)}
                placeholder={i18n.t('editProfileModal.locationPlaceholder')}
                placeholderTextColor={COLORS.neutral[300]}
                maxLength={100}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Interests</Text>
              <TextInput
                style={styles.input}
                value={formData.interests}
                onChangeText={(value) => handleInputChange('interests', value)}
                placeholder={i18n.t('editProfileModal.interestsPlaceholder')}
                placeholderTextColor={COLORS.neutral[300]}
                maxLength={200}
              />
              <Text style={styles.helperText}>
                {i18n.t('editProfileModal.interestsHelper')}
              </Text>
            </View>
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title={i18n.t('general.cancel')}
            onPress={handleClose}
            variant="outline"
            style={styles.cancelButton}
            disabled={loading || uploadingAvatar}
          />
          <Button
            title={i18n.t('editProfileModal.saveChanges')}
            onPress={handleSave}
            loading={loading}
            style={styles.saveButton}
            disabled={uploadingAvatar}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neutral[50],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    backgroundColor: COLORS.neutral[50],
  },
  closeButton: {
    padding: SPACING.sm,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: COLORS.neutral[600],
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.neutral[50],
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.neutral[200],
    marginBottom: SPACING.lg,
  },
  avatarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.primary[500] + '10',
    borderRadius: BORDER_RADIUS.full,
    minHeight: 40,
  },
  avatarButtonDisabled: {
    opacity: 0.6,
  },
  avatarButtonText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.primary[500],
    marginLeft: SPACING.xs,
  },
  formSection: {
    paddingBottom: SPACING.xl,
  },
  inputGroup: {
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Inter-Medium',
    fontWeight: '500',
    color: COLORS.neutral[600],
    marginBottom: SPACING.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.neutral[200],
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[600],
    backgroundColor: COLORS.white,
    minHeight: 44,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  helperText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginTop: SPACING.xs,
  },
  characterCount: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Inter-Regular',
    color: COLORS.neutral[300],
    marginTop: SPACING.xs,
    textAlign: 'right',
  },
  footer: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.neutral[200],
    gap: SPACING.sm,
    backgroundColor: COLORS.neutral[50],
  },
  cancelButton: {
    flex: 1,
    borderColor: COLORS.neutral[300],
  },
  saveButton: {
    flex: 1,
    backgroundColor: COLORS.primary[500],
  },
});